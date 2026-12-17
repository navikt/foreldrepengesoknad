import { ExclamationmarkTriangleFillIcon, HeartFillIcon, TeddyBearFillIcon } from '@navikt/aksel-icons';
import dayjs from 'dayjs';
import { ReactElement } from 'react';
import { IntlShape, useIntl } from 'react-intl';

import {
    Barn,
    BrukerRolleSak_fpoversikt,
    EøsUttakDto,
    NavnPåForeldre,
    RettighetType_fpoversikt,
    UttakDto,
    UttakPeriodeDto,
    isAdoptertBarn,
    isFødtBarn,
} from '@navikt/fp-types';
import { CalendarPeriod, CalendarPeriodColor } from '@navikt/fp-ui';
import { Tidsperioden, Uttaksdagen, formaterDatoUtenDag, getFamiliehendelsedato } from '@navikt/fp-utils';
import { assertUnreachable } from '@navikt/fp-validation';

import { useUttaksplanData } from '../../context/UttaksplanDataContext';
import { UttaksplanperiodeMedKunTapteDager, erPeriodeDto, erTapteDagerHull } from '../../types/UttaksplanPeriode';
import { useAlleUttakPerioderInklTapteDager } from '../../utils/lagHullPerioder';
import {
    erAvslåttPeriode,
    erSamtidigUttakMedSøker,
    erUttaksperiode,
    finnUttakForForelder,
    harPeriodeDerMorsAktivitetIkkeErValgt,
    harPeriodeMedUkjentGraderingsaktivitet,
} from '../../utils/periodeUtils';

// Éin merga periode kan ha inntil tre partar (søker/annenPart/annenPartEøs) samtidig – t.d. ved
// samtidig uttak (begge partar har eit uttak) eller opphald (kun annenPart har eit uttak). Denne
// hjelparen vel ut kva EIN part som skal styra tekst/farge når vi ikkje treng begge samtidig,
// med prioritet søker > annenPart > annenPartEøs (matchar tidlegare deduplisering som alltid
// beheldt søkjar sin flate rad når to rader fanst for same intervall).
type VisningsUttak = { type: 'UTTAK'; uttak: UttakDto } | { type: 'EØS'; uttak: EøsUttakDto };

const finnVisningsUttak = (periode: UttaksplanperiodeMedKunTapteDager): VisningsUttak | undefined => {
    if (!erPeriodeDto(periode)) {
        return undefined;
    }
    if (periode.søker) {
        return { type: 'UTTAK', uttak: periode.søker };
    }
    if (periode.annenPart) {
        return { type: 'UTTAK', uttak: periode.annenPart };
    }
    if (periode.annenPartEøs) {
        return { type: 'EØS', uttak: periode.annenPartEøs };
    }
    return undefined;
};

export const usePerioderForKalendervisning = (
    endredePerioder: Array<{ fom: string; tom: string }>,
    barnehagestartdato?: string,
): CalendarPeriod[] => {
    const intl = useIntl();

    const {
        barn,
        foreldreInfo: { søker, navnPåForeldre, rettighetType, erIkkeSøkerSpesifisert, erFarOgFar },
        familiehendelsedato,
        perioder,
        kanVelgeArbeidsgiver,
    } = useUttaksplanData();

    const saksperioderInkludertTapteDager = useAlleUttakPerioderInklTapteDager();

    const erFarEllerMedmor = søker === 'FAR_MEDMOR';

    const kalenderPerioder = saksperioderInkludertTapteDager.reduce<CalendarPeriod[]>((acc, periode) => {
        const color = getKalenderFargeForPeriode(periode, erFarEllerMedmor);
        const isUpdated = endredePerioder.some((p) => p.fom === periode.fom && p.tom === periode.tom);

        const varsel = finnVarselVedManglendeObligatoriskeValg(
            rettighetType,
            periode,
            perioder,
            kanVelgeArbeidsgiver,
            søker,
            erIkkeSøkerSpesifisert ?? false,
            erFarOgFar,
        );

        const perioderMedBarnehageOgFamiliehendelse = lagBarnehageOgfamiliehendelsePeriode(
            intl,
            barn,
            color,
            familiehendelsedato,
            barnehagestartdato,
            periode,
            varsel,
        );

        if (dayjs(familiehendelsedato).isBetween(periode.fom, periode.tom, 'day', '[]')) {
            return [
                ...acc,
                ...perioderMedBarnehageOgFamiliehendelse,
                ...splittPeriodeITo(
                    periode,
                    familiehendelsedato,
                    color,
                    navnPåForeldre,
                    søker,
                    intl,
                    isUpdated,
                    varsel,
                ),
            ];
        }

        if (
            barnehagestartdato !== undefined &&
            dayjs(barnehagestartdato).isBetween(periode.fom, periode.tom, 'day', '[]')
        ) {
            return [
                ...acc,
                ...perioderMedBarnehageOgFamiliehendelse,
                ...splittPeriodeITo(
                    periode,
                    barnehagestartdato,
                    color,
                    navnPåForeldre,
                    søker,
                    intl,
                    isUpdated,
                    varsel,
                ),
            ];
        }

        return [
            ...acc,
            ...perioderMedBarnehageOgFamiliehendelse,
            {
                fom: periode.fom,
                tom: periode.tom,
                color,
                srText: leggTilVarseltekst(
                    getKalenderSkjermlesertekstForPeriode(periode, navnPåForeldre, søker, intl),
                    varsel,
                    intl,
                ),
                isUpdated,
                ...lagVarselikonProps(varsel),
            } satisfies CalendarPeriod,
        ];
    }, []);

    if (!saksperioderInkludertTapteDager.some((p) => Tidsperioden.forPeriode(p).inneholderDato(familiehendelsedato))) {
        kalenderPerioder.push(lagFamiliehendelseDato(familiehendelsedato, 'NONE', barn, intl));
    }
    if (
        barnehagestartdato &&
        !saksperioderInkludertTapteDager.some((p) => Tidsperioden.forPeriode(p).inneholderDato(barnehagestartdato))
    ) {
        kalenderPerioder.push(lagBarnehagedatoPeriode(barnehagestartdato, 'NONE', intl));
    }

    kalenderPerioder.sort((a, b) => dayjs(a.fom).diff(dayjs(b.fom)));

    return kalenderPerioder;
};

const lagBarnehageOgfamiliehendelsePeriode = (
    intl: IntlShape,
    barn: Barn,
    color: CalendarPeriodColor,
    familiehendelsedato: string,
    barnehagedato?: string,
    periode?: UttaksplanperiodeMedKunTapteDager,
    varsel?: Varsel,
): CalendarPeriod[] => {
    const perioder: CalendarPeriod[] = [];
    if (barnehagedato !== undefined && (!periode || Tidsperioden.forPeriode(periode).inneholderDato(barnehagedato))) {
        perioder.push(lagBarnehagedatoPeriode(barnehagedato, color, intl, varsel));
    }

    if (!periode || Tidsperioden.forPeriode(periode).inneholderDato(familiehendelsedato)) {
        perioder.push(lagFamiliehendelseDato(familiehendelsedato, color, barn, intl, varsel));
    }

    return perioder;
};

export const getKalenderFargeForPeriode = (
    periode: UttaksplanperiodeMedKunTapteDager,
    erFarEllerMedmor: boolean,
): CalendarPeriodColor => {
    if (erTapteDagerHull(periode)) {
        return 'BLACK';
    }

    if (!erPeriodeDto(periode)) {
        return 'NONE';
    }

    if (erAvslåttPeriode(periode)) {
        const avslåttUttak = periode.søker ?? periode.annenPart;
        if (avslåttUttak?.resultat?.årsak === 'AVSLAG_FRATREKK_PLEIEPENGER') {
            return 'DARKGRAY';
        }
        return 'BLACKOUTLINE';
    }

    // Samtidig uttak kjem no ferdig utfylt på begge partar frå backend, ingen kryss-oppslag mot
    // andre rader trengst lenger (jf. Uttaksperioden.erSamtidigUttak).
    if (erUttaksperiode(periode) && erSamtidigUttakMedSøker(periode)) {
        return erFarEllerMedmor ? 'LIGHTBLUEGREEN' : 'LIGHTGREENBLUE';
    }

    if (periode.annenPartEøs) {
        return erFarEllerMedmor ? 'BLUE_WITH_BLACK_OUTLINE' : 'GREEN_WITH_BLACK_OUTLINE';
    }

    // Opphald (kun annenPart har uttak, søkjar har «pause») treng ingen eigen fargelogikk her –
    // annenPart sin eigen farge (under) blir brukt akkurat som om det var søkjar sin periode.
    const uttak = periode.søker ?? periode.annenPart;
    if (!uttak) {
        return 'NONE';
    }

    if (uttak.utsettelseÅrsak) {
        if (uttak.utsettelseÅrsak === 'FERIE') {
            return 'BLUEOUTLINE';
        }
        return 'BEIGEOUTLINE';
    }

    if (uttak.forelder === 'MOR') {
        if (uttak.gradering && uttak.gradering.arbeidstidprosent > 0) {
            return 'BLUESTRIPED';
        }

        return 'BLUE';
    }

    if (uttak.forelder === 'FAR_MEDMOR') {
        if (uttak.gradering && uttak.gradering.arbeidstidprosent > 0) {
            return 'GREENSTRIPED';
        }
        if (uttak.kontoType === 'FORELDREPENGER' && uttak.morsAktivitet === 'IKKE_OPPGITT') {
            return 'GREENOUTLINE';
        }

        return 'GREEN';
    }

    return 'NONE';
};

const getFamiliehendelseKalendarLabelForSkjermleser = (barn: Barn, intl: IntlShape): string => {
    if (!isAdoptertBarn(barn)) {
        return isFødtBarn(barn)
            ? intl.formatMessage({ id: 'kalender.fødsel' })
            : intl.formatMessage({ id: 'kalender.termin' });
    }
    return intl.formatMessage({ id: 'kalender.adopsjon' });
};

const getSkjermlesertekstForFamiliehendelse = (barn: Barn, intl: IntlShape): string => {
    const familiehendelsesdato = getFamiliehendelsedato(barn);
    const familiehendelsenavn = getFamiliehendelseKalendarLabelForSkjermleser(barn, intl);
    return intl.formatMessage(
        { id: 'kalender.skjermleser.familiehendelse' },
        { familiehendelsenavn, dato: formaterDatoUtenDag(familiehendelsesdato) },
    );
};

const getKalenderSkjermlesertekstForPeriode = (
    periode: UttaksplanperiodeMedKunTapteDager,
    navnPåForeldre: NavnPåForeldre,
    søker: BrukerRolleSak_fpoversikt,
    intl: IntlShape,
): string => {
    const periodeNavn = getKalenderSkjermleserPeriodetekst(periode, navnPåForeldre, søker, intl);
    return intl.formatMessage(
        { id: 'kalender.skjermleser.periode' },
        {
            periodeNavn,
            fraDato: formaterDatoUtenDag(periode.fom),
            tilDato: formaterDatoUtenDag(periode.tom),
        },
    );
};

const getKalenderSkjermleserPeriodetekst = (
    periode: UttaksplanperiodeMedKunTapteDager,
    navnPåForeldre: NavnPåForeldre,
    søker: BrukerRolleSak_fpoversikt,
    intl: IntlShape,
): string => {
    if (erTapteDagerHull(periode)) {
        return intl.formatMessage(
            { id: 'kalender.srText.TapteDager' },
            { navn: getNavnForRolle(periode.forelder, navnPåForeldre) },
        );
    }

    const visning = finnVisningsUttak(periode);
    // EØS-perioden gjelder alltid annen part, som tegnforklaringen (getLegendLabelFromPeriode).
    const forelder = visning?.type === 'EØS' ? getAnnenPartsRolle(søker) : visning?.uttak.forelder;
    const navn = getNavnForRolle(forelder ?? 'MOR', navnPåForeldre);

    const medEier = (periodetype: string) =>
        visning?.type === 'EØS'
            ? intl.formatMessage({ id: 'kalender.srText.EøsPeriodenTil' }, { navn, periodetype })
            : intl.formatMessage({ id: 'kalender.srText.PeriodenTil' }, { navn, periodetype });

    if (erAvslåttPeriode(periode)) {
        const avslåttUttak = visning?.type === 'UTTAK' ? visning.uttak : undefined;
        if (avslåttUttak?.resultat?.årsak === 'AVSLAG_FRATREKK_PLEIEPENGER') {
            return medEier(intl.formatMessage({ id: 'kalender.avslagFratrekkPleiepenger' }));
        }
        return medEier(intl.formatMessage({ id: 'kalender.srText.AvslåttPeriode' }));
    }

    if (erPeriodeDto(periode) && erSamtidigUttakMedSøker(periode)) {
        return intl.formatMessage({ id: 'kalender.srText.SamtidigUttaksperiode' });
    }

    if (visning?.uttak.kontoType) {
        return medEier(leggTilGradering(getKvotetekst(visning, visning.uttak.kontoType, intl), visning, intl));
    }

    // Ferie vises uten forelder, fordi ferie lagres på mor uansett hvem som legger den inn.
    if (erPeriodeDto(periode) && (periode.søker ?? periode.annenPart)?.utsettelseÅrsak === 'FERIE') {
        return intl.formatMessage({ id: 'kalender.srText.LovbestemtFerie' });
    }

    return medEier(intl.formatMessage({ id: 'kalender.srText.Utsettelse' }));
};

const getKvotetekst = (
    visning: VisningsUttak,
    kontoType: NonNullable<VisningsUttak['uttak']['kontoType']>,
    intl: IntlShape,
): string => {
    switch (kontoType) {
        case 'FORELDREPENGER_FØR_FØDSEL':
            return intl.formatMessage({ id: 'kalender.srText.ForeldrepengerFørFødsel' });
        case 'MØDREKVOTE':
            return intl.formatMessage({ id: 'kalender.srText.Mødrekvote' });
        case 'FEDREKVOTE':
            return intl.formatMessage({ id: 'kalender.srText.Fedrekvote' });
        case 'FELLESPERIODE':
            return intl.formatMessage({ id: 'kalender.srText.Fellesperiode' });
        case 'FORELDREPENGER':
            return visning.type === 'UTTAK' && visning.uttak.morsAktivitet === 'IKKE_OPPGITT'
                ? intl.formatMessage({ id: 'kalender.srText.ForeldrepengerUtenAktivitetskrav' })
                : intl.formatMessage({ id: 'kalender.srText.Foreldrepenger' });
        default:
            return assertUnreachable('Error: ukjent kontoType i getKvotetekst');
    }
};

// Samme vilkår som stripet farge i getKalenderFargeForPeriode. Ugraderte perioder får ingen tilleggstekst.
const leggTilGradering = (kvotetekst: string, visning: VisningsUttak, intl: IntlShape): string => {
    const arbeidstidprosent = visning.type === 'UTTAK' ? visning.uttak.gradering?.arbeidstidprosent : undefined;
    if (!arbeidstidprosent || arbeidstidprosent <= 0) {
        return kvotetekst;
    }
    return intl.formatMessage({ id: 'kalender.srText.Gradert' }, { periodetype: kvotetekst, arbeidstidprosent });
};

const splittPeriodeITo = (
    periode: UttaksplanperiodeMedKunTapteDager,
    dato: string,
    color: CalendarPeriodColor,
    navnPåForeldre: NavnPåForeldre,
    søker: BrukerRolleSak_fpoversikt,
    intl: IntlShape,
    isUpdated: boolean,
    varsel: Varsel,
): CalendarPeriod[] => {
    const forrige = Uttaksdagen.forrige(dato).getDato();
    const neste = Uttaksdagen.neste(dato).getDato();

    const lagPeriode = (fom: string, tom: string): CalendarPeriod => ({
        fom,
        tom,
        color,
        srText: leggTilVarseltekst(
            getKalenderSkjermlesertekstForPeriode({ ...periode, fom, tom }, navnPåForeldre, søker, intl),
            varsel,
            intl,
        ),
        isUpdated,
        ...lagVarselikonProps(varsel),
    });

    if (dato === periode.fom) {
        return [lagPeriode(neste, periode.tom)];
    }

    if (dato === periode.tom) {
        return [lagPeriode(periode.fom, forrige)];
    }

    return [lagPeriode(periode.fom, forrige), lagPeriode(neste, periode.tom)];
};

type Varsel = {
    manglerMorsAktivitet: boolean;
    manglerGraderingsaktivitet: boolean;
};

const finnVarselVedManglendeObligatoriskeValg = (
    rettighetType: RettighetType_fpoversikt,
    periode: UttaksplanperiodeMedKunTapteDager,
    allePerioder: UttakPeriodeDto[],
    kanVelgeArbeidsgiver: boolean,
    søker: BrukerRolleSak_fpoversikt,
    erIkkeSøkerSpesifisert: boolean,
    erFarOgFar?: boolean,
): Varsel => {
    // Byggjer syntetiske periodar med KUN mors part, slik at den delte sjekk-funksjonen ikkje
    // ved eit uhell finn far/medmor sine data frå ei anna, urelatert (t.d. samtidig uttak-)rad.
    const morsPerioder: UttakPeriodeDto[] = allePerioder.flatMap((p) => {
        const morsUttak = finnUttakForForelder(p, 'MOR');
        return morsUttak ? [{ fom: p.fom, tom: p.tom, søker: morsUttak }] : [];
    });

    return {
        manglerMorsAktivitet: harPeriodeDerMorsAktivitetIkkeErValgt(
            rettighetType,
            søker,
            erIkkeSøkerSpesifisert,
            [periode, ...morsPerioder],
            erFarOgFar,
        ),
        manglerGraderingsaktivitet: kanVelgeArbeidsgiver && harPeriodeMedUkjentGraderingsaktivitet([periode], søker),
    };
};

const harVarsel = (varsel?: Varsel): boolean =>
    !!varsel && (varsel.manglerMorsAktivitet || varsel.manglerGraderingsaktivitet);

const lagVarselikon = (varsel?: Varsel): ReactElement | undefined =>
    harVarsel(varsel) ? <ExclamationmarkTriangleFillIcon aria-hidden color="var(--ax-warning-600)" /> : undefined;

const lagVarselikonProps = (varsel: Varsel) => {
    const icon = lagVarselikon(varsel);
    return icon ? { icon, iconFull: false } : {};
};

// Varselikonet er aria-hidden. Uten grunnen i teksten finner ikke skjermleserbrukere
// «de markerte periodene» som alertene over kalenderen viser til.
const leggTilVarseltekst = (srText: string, varsel: Varsel | undefined, intl: IntlShape): string => {
    const varseltekster = [];
    if (varsel?.manglerMorsAktivitet) {
        varseltekster.push(intl.formatMessage({ id: 'kalender.srText.varsel.morsAktivitet' }));
    }
    if (varsel?.manglerGraderingsaktivitet) {
        varseltekster.push(intl.formatMessage({ id: 'kalender.srText.varsel.graderingsaktivitet' }));
    }
    return [srText, ...varseltekster].join('. ');
};

const getAnnenPartsRolle = (søker: BrukerRolleSak_fpoversikt): BrukerRolleSak_fpoversikt =>
    søker === 'FAR_MEDMOR' ? 'MOR' : 'FAR_MEDMOR';

const getNavnForRolle = (forelder: BrukerRolleSak_fpoversikt, navnPåForeldre: NavnPåForeldre): string =>
    forelder === 'FAR_MEDMOR' ? navnPåForeldre.farMedmor : navnPåForeldre.mor;

const lagFamiliehendelseDato = (
    familiehendelsedato: string,
    color: CalendarPeriodColor,
    barn: Barn,
    intl: IntlShape,
    varsel?: Varsel,
): CalendarPeriod => {
    return {
        fom: familiehendelsedato,
        tom: familiehendelsedato,
        color,
        srText: leggTilVarseltekst(getSkjermlesertekstForFamiliehendelse(barn, intl), varsel, intl),
        icon: <HeartFillIcon aria-hidden color="var(--ax-bg-brand-magenta-strong)" width={25} height={25} />,
        iconFull: true,
        cornerIcon: lagVarselikon(varsel),
    };
};

const lagBarnehagedatoPeriode = (
    barnehagedato: string,
    color: CalendarPeriodColor,
    intl: IntlShape,
    varsel?: Varsel,
): CalendarPeriod => {
    return {
        fom: barnehagedato,
        tom: barnehagedato,
        color,
        srText: leggTilVarseltekst(intl.formatMessage({ id: 'kalender.barnehageplass' }), varsel, intl),
        icon: <TeddyBearFillIcon aria-hidden color="var(--ax-brand-beige-800)" width={25} height={25} />,
        iconFull: true,
        cornerIcon: lagVarselikon(varsel),
    };
};
