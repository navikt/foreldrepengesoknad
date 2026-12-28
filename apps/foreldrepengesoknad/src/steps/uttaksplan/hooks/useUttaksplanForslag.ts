import { ContextDataType, useContextGetData } from 'appData/FpDataContext';
import { AnnenForelder, isAnnenForelderOppgitt } from 'types/AnnenForelder';
import { getDatoForAleneomsorg, getErAleneOmOmsorg, getErMorUfør } from 'utils/annenForelderUtils';
import { isFarEllerMedmor } from 'utils/isFarEllerMedmor';
import { getStandardOppstartsdato } from 'utils/oppstartUtils';
import { getErFarOgFar } from 'utils/personUtils';

import {
    Barn,
    KontoBeregningDto,
    KontoDto,
    Rolle,
    Søkerrolle,
    Tidsperiode,
    UttakPeriodeDto,
    isAdoptertAnnetBarn,
    isFødtBarn,
} from '@navikt/fp-types';
import { Uttaksdagen, getFamiliehendelsedato } from '@navikt/fp-utils';
import { deltUttak, ikkeDeltUttak } from '@navikt/fp-uttaksplan';
import { notEmpty } from '@navikt/fp-validation';

import { FellesperiodeFordelingValg, Fordeling, OppstartValg } from '../../../types/Fordeling';
import { erFødtForMerEnnTreMånederSiden, getTermindato } from '../../../utils/barnUtils';
import { tilpassForslagForFørstegangssøknad } from './lagForslagFørFødsel';

const getFellesperioderDagerFordeling = (fordeling: Fordeling, fellesperiodeDagerTilgjengelig: number) => {
    if (fordeling.fordelingValg === FellesperiodeFordelingValg.ALT) {
        return { fellesperiodeDagerMor: fellesperiodeDagerTilgjengelig, fellesperiodeDagerFarMedmor: 0 };
    }
    if (fordeling.fordelingValg === FellesperiodeFordelingValg.VIL_VELGE) {
        const antallDager = fordeling.antallDagerFellesperiodeTilSøker
            ? Number(fordeling.antallDagerFellesperiodeTilSøker)
            : 0;
        const antallUker = fordeling.antallUkerFellesperiodeTilSøker
            ? Number(fordeling.antallUkerFellesperiodeTilSøker)
            : 0;
        const fellesperiodeDagerMor = antallUker * 5 + antallDager;
        return {
            fellesperiodeDagerMor,
            fellesperiodeDagerFarMedmor: fellesperiodeDagerTilgjengelig - fellesperiodeDagerMor,
        };
    }
    return { fellesperiodeDagerMor: 0, fellesperiodeDagerFarMedmor: 0 };
};

const lagDeltUttakForFarMedmor = (
    helgejustertFamDato: string,
    stønadskvoter: KontoDto[],
    startdato: string,
    ønskerUttakEtterMor: boolean,
    perioderFørFødsel?: UttakPeriodeDto[],
): UttakPeriodeDto[] => {
    const farStartdato = Uttaksdagen.denneEllerNeste(startdato).getDato();
    const harFødselspermisjon = !ønskerUttakEtterMor && helgejustertFamDato === farStartdato;
    const forslag: UttakPeriodeDto[] = [];

    const foreldrepengerFørFødsel = stønadskvoter.find((k) => k.konto === 'FORELDREPENGER_FØR_FØDSEL');
    const mødrekvote = stønadskvoter.find((k) => k.konto === 'MØDREKVOTE');
    const fedrekvote = stønadskvoter.find((k) => k.konto === 'FEDREKVOTE');
    const fellesperiode = stønadskvoter.find((k) => k.konto === 'FELLESPERIODE');

    // Søker er far/medmor, så mors perioder legges på annenPart. Uttaket hennes etter fødsel
    // starter på helgejustertFamDato, mens periodene før fødsel kan være tilpasset termindato.
    let tidsperiode = getTidsperiodeString(
        Uttaksdagen.denne(helgejustertFamDato).getDatoAntallUttaksdagerTidligere(15),
        foreldrepengerFørFødsel ? foreldrepengerFørFødsel.dager : 15,
    );

    forslag.push(
        ...(perioderFørFødsel ?? [
            {
                fom: tidsperiode.fom,
                tom: tidsperiode.tom,
                annenPart: {
                    forelder: 'MOR',
                    kontoType: 'FORELDREPENGER_FØR_FØDSEL',
                    flerbarnsdager: false,
                },
            },
        ]),
    );

    if (harFødselspermisjon) {
        tidsperiode = getTidsperiodeString(helgejustertFamDato, 10);

        // Samtidig uttak: mor og far/medmor har uttak i same tidsrom rundt fødselen, uttrykt
        // som éin periode med begge sider sett.
        forslag.push({
            fom: tidsperiode.fom,
            tom: tidsperiode.tom,
            søker: {
                forelder: 'FAR_MEDMOR',
                kontoType: 'FEDREKVOTE',
                flerbarnsdager: false,
                samtidigUttak: 100,
            },
            annenPart: {
                forelder: 'MOR',
                kontoType: 'MØDREKVOTE',
                flerbarnsdager: false,
                samtidigUttak: 100,
            },
        });

        let currentFomDate = Uttaksdagen.neste(tidsperiode.tom).getDato();

        tidsperiode = getTidsperiodeString(currentFomDate, mødrekvote ? mødrekvote.dager - 10 : 0);

        forslag.push({
            fom: tidsperiode.fom,
            tom: tidsperiode.tom,
            annenPart: {
                forelder: 'MOR',
                kontoType: 'MØDREKVOTE',
                flerbarnsdager: false,
            },
        });

        currentFomDate = Uttaksdagen.neste(tidsperiode.tom).getDato();

        if (fellesperiode && fellesperiode.dager > 0) {
            tidsperiode = getTidsperiodeString(currentFomDate, fellesperiode.dager);
            forslag.push({
                fom: tidsperiode.fom,
                tom: tidsperiode.tom,
                annenPart: {
                    forelder: 'MOR',
                    kontoType: 'FELLESPERIODE',
                    flerbarnsdager: false,
                },
            });
            currentFomDate = Uttaksdagen.neste(tidsperiode.tom).getDato();
        }

        const resterendeFedrekvote = (fedrekvote?.dager ?? 0) - 10;
        if (resterendeFedrekvote > 0) {
            tidsperiode = getTidsperiodeString(currentFomDate, resterendeFedrekvote);
            forslag.push({
                fom: tidsperiode.fom,
                tom: tidsperiode.tom,
                søker: { forelder: 'FAR_MEDMOR', kontoType: 'FEDREKVOTE', flerbarnsdager: false },
            });
        }
    } else {
        // Far starter etter familiehendelsesdato: generer mors perioder fra helgejustertFamDato,
        // og fars FEDREKVOTE fra fars valgte startdato.
        let currentMorFomDate = helgejustertFamDato;

        tidsperiode = getTidsperiodeString(currentMorFomDate, mødrekvote ? mødrekvote.dager : 0);

        forslag.push({
            fom: tidsperiode.fom,
            tom: tidsperiode.tom,
            annenPart: {
                forelder: 'MOR',
                kontoType: 'MØDREKVOTE',
                flerbarnsdager: false,
            },
        });

        currentMorFomDate = Uttaksdagen.neste(tidsperiode.tom).getDato();

        if (fellesperiode && fellesperiode.dager > 0) {
            tidsperiode = getTidsperiodeString(currentMorFomDate, fellesperiode.dager);
            forslag.push({
                fom: tidsperiode.fom,
                tom: tidsperiode.tom,
                annenPart: {
                    forelder: 'MOR',
                    kontoType: 'FELLESPERIODE',
                    flerbarnsdager: false,
                },
            });
            currentMorFomDate = Uttaksdagen.neste(tidsperiode.tom).getDato();
        }

        tidsperiode = getTidsperiodeString(
            ønskerUttakEtterMor ? currentMorFomDate : farStartdato,
            fedrekvote ? fedrekvote.dager : 0,
        );

        forslag.push({
            fom: tidsperiode.fom,
            tom: tidsperiode.tom,
            søker: {
                forelder: 'FAR_MEDMOR',
                kontoType: 'FEDREKVOTE',
                flerbarnsdager: false,
            },
        });
    }

    return forslag;
};

/**
 * deltUttak() frå @navikt/fp-uttaksplan kjenner ikkje søker-/annenPart-fordelinga for saka –
 * han legg alle genererte periodar (for BÅDE mor og far/medmor) på .søker, skilt kun ved
 * periode.søker.forelder. Denne funksjonen flytter periodane som eigentleg gjeld den andre
 * forelderen over til .annenPart, slik at forslaget kan brukast som ein vanleg
 * UttakPeriodeDto[] der .søker faktisk betyr «den innlogga søkjaren».
 */
const fordelPerioderEtterSøkerrolle = (perioder: UttakPeriodeDto[], søkersRolle: Rolle): UttakPeriodeDto[] =>
    perioder.map((periode) => {
        if (periode.søker && periode.søker.forelder !== søkersRolle) {
            const { søker, ...periodeUtenSøker } = periode;
            return { ...periodeUtenSøker, annenPart: søker };
        }
        return periode;
    });

const beholdSøkersPerioder = (perioder: UttakPeriodeDto[]): UttakPeriodeDto[] =>
    perioder.filter((periode) => periode.søker !== undefined).map(({ annenPart: _annenPart, ...periode }) => periode);

const getBareFarMedmorHarRett = (rolle: Søkerrolle, annenForelder: AnnenForelder): boolean =>
    rolle !== 'mor' &&
    isAnnenForelderOppgitt(annenForelder) &&
    (annenForelder.erAleneOmOmsorg ||
        (!annenForelder.harRettPåForeldrepengerINorge && !annenForelder.harRettPåForeldrepengerIEØS));

const lagDeltUttakForMor = ({
    familiehendelsedato,
    stønadskvoter,
    stønadskvoterForForslag,
    oppstartsdato,
    fordeling,
    førFødsel,
}: {
    familiehendelsedato: string;
    stønadskvoter: KontoDto[];
    stønadskvoterForForslag: KontoDto[];
    oppstartsdato: string;
    fordeling: Fordeling;
    førFødsel: ReturnType<typeof tilpassForslagForFørstegangssøknad> | undefined;
}): UttakPeriodeDto[] => {
    const helgejustertFamDato = Uttaksdagen.denneEllerNeste(familiehendelsedato).getDato();
    const dagerMellomFamDatoOgStartdato =
        Uttaksdagen.denne(oppstartsdato).getUttaksdagerFremTilDato(helgejustertFamDato);
    const dagerMedFellesperiodeFørFødsel =
        !førFødsel && dagerMellomFamDatoOgStartdato > 15 ? dagerMellomFamDatoOgStartdato - 15 : 0;
    const fellesperiodeKonto = stønadskvoter.find((k) => k.konto === 'FELLESPERIODE');
    const fellesperiodeDagerTilgjengelig = fellesperiodeKonto
        ? fellesperiodeKonto.dager - dagerMedFellesperiodeFørFødsel
        : 0;
    const { fellesperiodeDagerMor } = getFellesperioderDagerFordeling(fordeling, fellesperiodeDagerTilgjengelig);

    // deltUttak() kjenner ikke søker-/annenPart-fordelingen for denne saken – alle genererte
    // perioder (for BÅDE mor og far/medmor) legges på .søker, skilt kun ved periode.søker.forelder.
    // Søkjar her er MOR, så periodane som eigentleg gjeld far/medmor må flyttast til .annenPart
    // før forslaget blir brukt som (utgangspunkt for) søkjar sin eigen uttaksplan.
    return fordelPerioderEtterSøkerrolle(
        [
            ...(førFødsel?.perioder ?? []),
            ...deltUttak({
                famDato: familiehendelsedato,
                tilgjengeligeStønadskvoter: stønadskvoterForForslag,
                fellesperiodeDagerFørsteForelder: førFødsel
                    ? Math.min(fellesperiodeDagerMor, fellesperiodeDagerTilgjengelig)
                    : fellesperiodeDagerMor,
                startdato: førFødsel?.startdatoEtterFødsel ?? oppstartsdato,
            }),
        ],
        'MOR',
    );
};

/**
 * Om annen part allerede har uttaksperioder (t.d. eit vedtak), klarer ikkje
 * useUttaksplanForslag å lage eit fornuftig forslag – uansett kva startdato
 * brukaren ville ha valgt. Denne funksjonen let ein sjekke dette på førehand,
 * slik at ein kan unngå å spørje brukaren om ein startdato som uansett ikkje
 * vil bli brukt.
 */
export const kanGenerereUttaksplanForslag = (tidligerePerioder?: UttakPeriodeDto[]): boolean =>
    tidligerePerioder === undefined || tidligerePerioder.length === 0;

export const useUttaksplanForslag = (
    valgtStønadskvote?: KontoBeregningDto,
    tidligerePerioder?: UttakPeriodeDto[],
    tidligerePerioderLaster = false,
    erEndringssøknad = false,
): UttakPeriodeDto[] => {
    const søkersituasjon = notEmpty(useContextGetData(ContextDataType.SØKERSITUASJON));
    const barn = notEmpty(useContextGetData(ContextDataType.OM_BARNET));
    const annenForelder = notEmpty(useContextGetData(ContextDataType.ANNEN_FORELDER));
    const fordeling = useContextGetData(ContextDataType.FORDELING);
    const erDeltUttak =
        isAnnenForelderOppgitt(annenForelder) &&
        (annenForelder.harRettPåForeldrepengerINorge === true || annenForelder.harRettPåForeldrepengerIEØS === true);
    const erSøkerFarEllerMedmor = isFarEllerMedmor(søkersituasjon.rolle);
    if (
        tidligerePerioderLaster ||
        !valgtStønadskvote ||
        !fordeling ||
        !kanGenerereUttaksplanForslag(tidligerePerioder) ||
        (erSøkerFarEllerMedmor &&
            erDeltUttak &&
            søkersituasjon.situasjon === 'fødsel' &&
            !getErAleneOmOmsorg(annenForelder) &&
            erFødtForMerEnnTreMånederSiden(barn))
    ) {
        return [];
    }

    const familiehendelsedato = getFamiliehendelsedato(barn);

    // TODO (Andreas) - Må finne ut av hvordan man skal gjøre ting når annen part har perioder
    // const annenPartsSistePeriode = annenPartsPerioder?.at(-1);
    // const annenPartsSisteDag = annenPartsSistePeriode
    //     ? Uttaksdagen.denneEllerForrige(annenPartsSistePeriode.tom).getDato()
    //     : undefined;

    const erMorUfør = getErMorUfør(annenForelder, erSøkerFarEllerMedmor);

    const oppgittAnnenForelder = isAnnenForelderOppgitt(annenForelder) ? annenForelder : undefined;
    const erAleneOmOmsorg = oppgittAnnenForelder ? oppgittAnnenForelder.erAleneOmOmsorg : true;

    const tilpassTilTermin =
        !erEndringssøknad &&
        isFødtBarn(barn) &&
        barn.termindato !== undefined &&
        barn.termindato !== familiehendelsedato &&
        (!erSøkerFarEllerMedmor || erDeltUttak);
    const oppstartsdato = getOppstartsdatoFromFordelingValg(
        fordeling,
        barn,
        getDatoForAleneomsorg(annenForelder),
        undefined, // TODO (Andreas) - Må finne ut av hvordan man skal gjøre ting når annen part har perioder
        tilpassTilTermin,
    );
    const getStartdatoFørFødsel = () =>
        erSøkerFarEllerMedmor ? getFørsteUttaksdagForeldrepengerFørFødsel(getTermindato(barn)) : oppstartsdato;
    const førFødsel = tilpassTilTermin
        ? tilpassForslagForFørstegangssøknad(
              familiehendelsedato,
              notEmpty(getTermindato(barn)),
              getStartdatoFørFødsel(),
              valgtStønadskvote.kontoer,
          )
        : undefined;
    const stønadskvoter = førFødsel?.kontoer ?? valgtStønadskvote.kontoer;

    if (erDeltUttak) {
        const stønadskvoterForForslag =
            fordeling.fordelingValg === FellesperiodeFordelingValg.HOPP_OVER_FORDELING
                ? stønadskvoter.filter((konto) => konto.konto !== 'FELLESPERIODE')
                : stønadskvoter;
        if (erSøkerFarEllerMedmor) {
            const ønskerUttakEtterMor = fordeling.oppstartAvForeldrepengerValg === OppstartValg.IKKE_VED_FØDSEL;
            const helgejustertFamDato = Uttaksdagen.denneEllerNeste(familiehendelsedato).getDato();
            const forslag = lagDeltUttakForFarMedmor(
                helgejustertFamDato,
                stønadskvoterForForslag,
                oppstartsdato,
                ønskerUttakEtterMor,
                førFødsel ? fordelPerioderEtterSøkerrolle(førFødsel.perioder, 'FAR_MEDMOR') : undefined,
            );
            if (erEndringssøknad) {
                return forslag;
            }
            const erUttakVedFødsel =
                søkersituasjon.situasjon === 'fødsel' && !ønskerUttakEtterMor && oppstartsdato === helgejustertFamDato;
            return erUttakVedFødsel
                ? forslag.filter((periode) => periode.søker !== undefined)
                : beholdSøkersPerioder(forslag);
        }

        const forslag = lagDeltUttakForMor({
            familiehendelsedato,
            stønadskvoter,
            stønadskvoterForForslag,
            oppstartsdato,
            fordeling,
            førFødsel,
        });
        return erEndringssøknad ? forslag : beholdSøkersPerioder(forslag);
    }

    const erFarOgFar = getErFarOgFar(søkersituasjon.rolle, annenForelder);
    const bareFarMedmorHarRett = getBareFarMedmorHarRett(søkersituasjon.rolle, annenForelder);

    return [
        ...(førFødsel?.perioder ?? []),
        ...ikkeDeltUttak({
            situasjon: søkersituasjon.situasjon,
            famDato: familiehendelsedato,
            erFarEllerMedmor: erSøkerFarEllerMedmor,
            tilgjengeligeStønadskvoter: stønadskvoter,
            erMorUfør,
            bareFarMedmorHarRett,
            erAleneOmOmsorg,
            farOgFar: erFarOgFar,
            startdato: førFødsel?.startdatoEtterFødsel ?? oppstartsdato,
        }),
    ];
};

const getFørsteUttaksdagPåEllerEtterFødsel = (familiehendelsesdato: string) => {
    return Uttaksdagen.denneEllerNeste(familiehendelsesdato).getDato();
};

const getNesteUttaksdagEtterAnnenForelder = (sisteDagAnnenForelder: string | undefined) => {
    if (!sisteDagAnnenForelder) {
        throw new Error('Mangler informasjon om annen forelders siste dag.');
    }
    const sisteUttaksdagAnnenForelder = Uttaksdagen.denneEllerForrige(sisteDagAnnenForelder).getDato();
    return Uttaksdagen.neste(sisteUttaksdagAnnenForelder).getDato();
};

function getFørsteUttaksdagForeldrepengerFørFødsel(familiehendelsesdato: string | undefined): string {
    if (!familiehendelsesdato) {
        throw new Error('Mangler informasjon om familiehendelsesdato.');
    }
    return Uttaksdagen.denne(
        getFørsteUttaksdagPåEllerEtterFødsel(familiehendelsesdato),
    ).getDatoAntallUttaksdagerTidligere(15);
}

function getFørsteUttaksdagAnkomstdatoNorge(anksomstdatoNorge: string | undefined): string {
    if (!anksomstdatoNorge) {
        throw new Error('Mangler informasjon om ankomstdato til Norge.');
    }
    return Uttaksdagen.denneEllerNeste(anksomstdatoNorge).getDato();
}

function getFørsteUttaksdagDatoForAleneomsorg(datoForAleneomsorg: string | undefined): string {
    if (!datoForAleneomsorg) {
        throw new Error('Mangler informasjon om dato for aleneomsorg.');
    }
    return Uttaksdagen.denneEllerNeste(datoForAleneomsorg).getDato();
}

const getOppstartsdatoFromFordelingValg = (
    fordeling: Fordeling,
    barn: Barn,
    datoForAleneomsorg: string | undefined,
    sisteDagAnnenForelder: string | undefined,
    tilpassTilTermin = false,
): string => {
    const oppstartValg = fordeling.oppstartAvForeldrepengerValg;
    const oppstartDato = fordeling.oppstartDato;
    if (oppstartDato && (!oppstartValg || oppstartValg === OppstartValg.ANNEN_DATO)) {
        return Uttaksdagen.denneEllerNeste(oppstartDato).getDato();
    }
    const familiehendelsesdato = getFamiliehendelsedato(barn);
    switch (oppstartValg) {
        case OppstartValg.TRE_UKER_FØR_TERMIN:
        case OppstartValg.TRE_UKER_FØR_FØDSEL: {
            return getStandardOppstartsdato(barn, oppstartValg, tilpassTilTermin);
        }
        case OppstartValg.FAMILIEHENDELSESDATO: {
            return Uttaksdagen.denneEllerNeste(familiehendelsesdato).getDato();
        }
        case OppstartValg.IKKE_VED_FØDSEL: {
            return Uttaksdagen.denneEllerNeste(familiehendelsesdato).getDato();
        }
        case OppstartValg.ANKOMSTDATO_NORGE: {
            return getFørsteUttaksdagAnkomstdatoNorge(
                isAdoptertAnnetBarn(barn) && barn.adoptertIUtlandet ? barn.ankomstdato : undefined,
            );
        }
        case OppstartValg.DAGEN_ETTER_ANNEN_FORELDER: {
            return getNesteUttaksdagEtterAnnenForelder(sisteDagAnnenForelder ?? familiehendelsesdato); // TODO (Andreas) - Default verdi for øyeblikket
        }
        case OppstartValg.DATO_FOR_ALENEOMSORG: {
            return getFørsteUttaksdagDatoForAleneomsorg(datoForAleneomsorg);
        }
        default: {
            throw new Error('Ukjent verdi på oppstartValg.');
        }
    }
};

const getTidsperiodeString = (fom: string, uttaksdager: number): Tidsperiode => {
    return {
        fom,
        tom: Uttaksdagen.denne(fom).getDatoAntallUttaksdagerSenere(uttaksdager - 1),
    };
};
