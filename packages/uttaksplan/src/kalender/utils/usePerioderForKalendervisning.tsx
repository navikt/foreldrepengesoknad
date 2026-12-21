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
import { Tidsperioden, Uttaksdagen, formaterDatoUtenDag } from '@navikt/fp-utils';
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

        const srText = leggTilVarseltekst(
            getKalenderSkjermlesertekstForPeriode(periode, navnPåForeldre, søker, intl),
            varsel,
            intl,
        );

        const hendelsesdager = lagHendelsesdagerIPeriode(
            periode,
            barn,
            familiehendelsedato,
            barnehagestartdato,
            color,
            srText,
            varsel,
            intl,
        );

        // Hendelsesdagene får egne ikoner, så perioden deles rundt dem. Alle delene leser likevel
        // opp hele periodens fom/tom, fordi seende ser én sammenhengende periode.
        const delperioder = splittPeriodeRundtDatoer(
            periode,
            hendelsesdager.map((h) => h.fom),
        ).map(
            ({ fom, tom }) =>
                ({
                    fom,
                    tom,
                    color,
                    srText,
                    isUpdated,
                    ...lagVarselikonProps(varsel),
                }) satisfies CalendarPeriod,
        );

        return [...acc, ...hendelsesdager, ...delperioder];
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

const lagHendelsesdagerIPeriode = (
    periode: UttaksplanperiodeMedKunTapteDager,
    barn: Barn,
    familiehendelsedato: string,
    barnehagedato: string | undefined,
    color: CalendarPeriodColor,
    periodeSrText: string,
    varsel: Varsel,
    intl: IntlShape,
): CalendarPeriod[] => {
    const tidsperiode = Tidsperioden.forPeriode(periode);
    const hendelsesdager: CalendarPeriod[] = [];
    if (tidsperiode.inneholderDato(familiehendelsedato)) {
        hendelsesdager.push(lagFamiliehendelseDato(familiehendelsedato, color, barn, intl, periodeSrText, varsel));
    }
    if (
        barnehagedato !== undefined &&
        barnehagedato !== familiehendelsedato &&
        tidsperiode.inneholderDato(barnehagedato)
    ) {
        hendelsesdager.push(lagBarnehagedatoPeriode(barnehagedato, color, intl, periodeSrText, varsel));
    }
    return hendelsesdager.sort((a, b) => dayjs(a.fom).diff(dayjs(b.fom)));
};

const splittPeriodeRundtDatoer = (
    periode: UttaksplanperiodeMedKunTapteDager,
    sorterteDatoer: string[],
): Array<{ fom: string; tom: string }> => {
    const deler: Array<{ fom: string; tom: string }> = [];
    let fom = periode.fom;
    for (const dato of sorterteDatoer) {
        const tom = Uttaksdagen.forrige(dato).getDato();
        if (!dayjs(fom).isAfter(tom, 'day')) {
            deler.push({ fom, tom });
        }
        fom = Uttaksdagen.neste(dato).getDato();
    }
    if (!dayjs(fom).isAfter(periode.tom, 'day')) {
        deler.push({ fom, tom: periode.tom });
    }
    return deler;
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

    // Fargen viser EØS når annen part har EØS-uttak i samme periode som søker, så teksten må også ha det med.
    const eøsUttakSammeTid = visning?.type === 'UTTAK' && erPeriodeDto(periode) ? periode.annenPartEøs : undefined;
    const medEøsUttakSammeTid = (tekst: string) => {
        if (!eøsUttakSammeTid) {
            return tekst;
        }
        const eøsPeriode = { fom: periode.fom, tom: periode.tom, annenPartEøs: eøsUttakSammeTid };
        return `${tekst}. ${getKalenderSkjermleserPeriodetekst(eøsPeriode, navnPåForeldre, søker, intl)}`;
    };

    if (visning?.uttak.kontoType) {
        return medEøsUttakSammeTid(
            medEier(leggTilGradering(getKvotetekst(visning, visning.uttak.kontoType, intl), visning, intl)),
        );
    }

    // Ferie vises uten forelder, fordi ferie lagres på mor uansett hvem som legger den inn.
    if (erPeriodeDto(periode) && (periode.søker ?? periode.annenPart)?.utsettelseÅrsak === 'FERIE') {
        return medEøsUttakSammeTid(intl.formatMessage({ id: 'kalender.srText.LovbestemtFerie' }));
    }

    return medEøsUttakSammeTid(medEier(intl.formatMessage({ id: 'kalender.srText.Utsettelse' })));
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

// Hendelsesdagen leser opp hendelsen og deretter perioden den ligger i. Dag.tsx leser allerede datoen.
const medPeriodetekst = (hendelse: string, periodeSrText?: string): string =>
    [hendelse, periodeSrText].filter(Boolean).join('. ');

const lagFamiliehendelseDato = (
    familiehendelsedato: string,
    color: CalendarPeriodColor,
    barn: Barn,
    intl: IntlShape,
    periodeSrText?: string,
    varsel?: Varsel,
): CalendarPeriod => {
    return {
        fom: familiehendelsedato,
        tom: familiehendelsedato,
        color,
        srText: medPeriodetekst(getFamiliehendelseKalendarLabelForSkjermleser(barn, intl), periodeSrText),
        icon: <HeartFillIcon aria-hidden color="var(--ax-bg-brand-magenta-strong)" width={25} height={25} />,
        iconFull: true,
        cornerIcon: lagVarselikon(varsel),
    };
};

const lagBarnehagedatoPeriode = (
    barnehagedato: string,
    color: CalendarPeriodColor,
    intl: IntlShape,
    periodeSrText?: string,
    varsel?: Varsel,
): CalendarPeriod => {
    return {
        fom: barnehagedato,
        tom: barnehagedato,
        color,
        srText: medPeriodetekst(intl.formatMessage({ id: 'kalender.barnehageplass' }), periodeSrText),
        icon: <TeddyBearFillIcon aria-hidden color="var(--ax-brand-beige-800)" width={25} height={25} />,
        iconFull: true,
        cornerIcon: lagVarselikon(varsel),
    };
};
