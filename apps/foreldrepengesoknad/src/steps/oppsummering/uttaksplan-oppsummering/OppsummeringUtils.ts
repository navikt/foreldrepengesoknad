import dayjs from 'dayjs';
import { IntlShape } from 'react-intl';
import { getEndringstidspunktNy } from 'utils/dateUtils';

import { ISO_DATE_FORMAT } from '@navikt/fp-constants';
import { Aktivitet_fpoversikt, EksternArbeidsforholdDto_fpoversikt, UttakPeriodeDto } from '@navikt/fp-types';

const finnOrgnummer = (
    aktivitet: Aktivitet_fpoversikt,
    arbeidsgiverId: string | undefined,
    valgtArbeidsgiver: EksternArbeidsforholdDto_fpoversikt | undefined,
): string | undefined => {
    if (!arbeidsgiverId) {
        return undefined;
    }
    const erPrivatArbeidsgiver =
        aktivitet.arbeidsgiver?.type === 'PRIVAT' ||
        (valgtArbeidsgiver !== undefined && valgtArbeidsgiver.arbeidsgiverIdType !== 'orgnr');
    if (erPrivatArbeidsgiver) {
        return undefined;
    }
    const erKjentOrgnr =
        aktivitet.arbeidsgiver?.type === 'ORGANISASJON' || valgtArbeidsgiver?.arbeidsgiverIdType === 'orgnr';
    if (erKjentOrgnr || /^\d{9}$/.test(arbeidsgiverId)) {
        return arbeidsgiverId;
    }
    return undefined;
};

const getArbeidstakerTekst = (
    intl: IntlShape,
    aktivitet: Aktivitet_fpoversikt,
    arbeidsforhold?: EksternArbeidsforholdDto_fpoversikt[],
) => {
    const råArbeidsgiverId = aktivitet.arbeidsgiver?.id?.trim();
    const arbeidsgiverId = råArbeidsgiverId && råArbeidsgiverId !== 'ORDINÆRT_ARBEID' ? råArbeidsgiverId : undefined;
    const valgtArbeidsgiver = arbeidsgiverId
        ? arbeidsforhold?.find((a) => a.arbeidsgiverId === arbeidsgiverId)
        : undefined;
    const arbeidsgiverNavn = valgtArbeidsgiver?.arbeidsgiverNavn.trim() || aktivitet.arbeidsgiverNavn?.trim() || '';
    const orgnummer = finnOrgnummer(aktivitet, arbeidsgiverId, valgtArbeidsgiver);

    if (arbeidsgiverNavn && orgnummer) {
        return intl.formatMessage({ id: 'oppsummering.uttak.arbeidstaker' }, { orgnr: orgnummer, arbeidsgiverNavn });
    }
    if (arbeidsgiverNavn) {
        return intl.formatMessage({ id: 'oppsummering.uttak.arbeidstaker.utenOrgnr' }, { arbeidsgiverNavn });
    }
    if (orgnummer) {
        return intl.formatMessage({ id: 'oppsummering.uttak.arbeidstaker.utenNavn' }, { orgnr: orgnummer });
    }
    return intl.formatMessage({ id: 'oppsummering.uttak.arbeidstaker.utenArbeidsgiver' });
};

export const getAktivitetTekst = (
    intl: IntlShape,
    aktivitet: Aktivitet_fpoversikt,
    arbeidsforhold?: EksternArbeidsforholdDto_fpoversikt[],
) => {
    const type = aktivitet.type;
    switch (type) {
        case 'ORDINÆRT_ARBEID': {
            return getArbeidstakerTekst(intl, aktivitet, arbeidsforhold);
        }
        case 'SELVSTENDIG_NÆRINGSDRIVENDE': {
            return intl.formatMessage({ id: 'oppsummering.uttak.selvstendig_næringsdrivende' });
        }
        case 'FRILANS': {
            return intl.formatMessage({ id: 'oppsummering.uttak.frilans' });
        }
        // No default
    }

    throw new Error(`Ikke håndtert aktivitetstype: ${type}`);
};

export const uttaksperiodeKanJusteresVedFødsel = (
    ønskerJustertUttakVedFødsel: boolean | undefined,
    termindato: string | undefined,
    uttaksperiodeFom: string,
): boolean => {
    return !!ønskerJustertUttakVedFødsel && termindato !== undefined && dayjs(uttaksperiodeFom).isSame(termindato, 'd');
};

// Gjenbruker sammenligningen av søkerens uttak, slik at en periode som bare er delt opp, ikke regnes som endret.
const annenPartsUttakSomSøkersUttak = (perioder: UttakPeriodeDto[]): UttakPeriodeDto[] =>
    perioder.filter((periode) => periode.annenPart).map(({ fom, tom, annenPart }) => ({ fom, tom, søker: annenPart }));

// Når søkeren har slettet eller kortet inn de siste periodene sine, sendes bare endringsdatoen inn, og fp-soknad
// legger inn fri utsettelse fra den. Planen viser da ingen perioder etter datoen, så brukeren trenger en forklaring.
export const finnDatoUttaketOpphører = (
    opprinneligPlan: UttakPeriodeDto[],
    nyPlan: UttakPeriodeDto[],
): string | undefined => {
    const endringsdato = getEndringstidspunktNy(opprinneligPlan, nyPlan);
    if (endringsdato === undefined) {
        return undefined;
    }
    const harEgnePerioderFraEndringsdato = nyPlan.some(
        ({ søker, tom }) => søker !== undefined && søker.resultat?.innvilget !== false && tom >= endringsdato,
    );
    return harEgnePerioderFraEndringsdato ? undefined : endringsdato;
};

// Ftrl. § 22-13 tredje ledd: foreldrepenger gis som hovedregel for inntil tre kalendermåneder før måneden søknaden
// kommer inn. Perioder med resultat er allerede søkt om, og i en endringssøknad sendes bare uttak fra endringsdatoen.
export const harSøktOmForeldrepengerForSøknadsfristen = (
    opprinneligPlan: UttakPeriodeDto[],
    nyPlan: UttakPeriodeDto[],
    erEndringssøknad: boolean,
    dagensDato: dayjs.Dayjs = dayjs(),
): boolean => {
    const endringsdato = erEndringssøknad ? getEndringstidspunktNy(opprinneligPlan, nyPlan) : undefined;
    if (erEndringssøknad && endringsdato === undefined) {
        return false;
    }
    const førsteDagInnenforFristen = dagensDato.subtract(3, 'month').startOf('month').format(ISO_DATE_FORMAT);

    return nyPlan.some(({ fom, tom, søker }) => {
        if (søker?.kontoType === undefined || søker.utsettelseÅrsak !== undefined || søker.resultat !== undefined) {
            return false;
        }
        const førsteSøkteDag = endringsdato !== undefined && endringsdato > fom ? endringsdato : fom;
        return førsteSøkteDag <= tom && førsteSøkteDag < førsteDagInnenforFristen;
    });
};

export const harEndretAnnenPartsUttak = (opprinneligPlan: UttakPeriodeDto[], nyPlan: UttakPeriodeDto[]): boolean =>
    getEndringstidspunktNy(annenPartsUttakSomSøkersUttak(opprinneligPlan), annenPartsUttakSomSøkersUttak(nyPlan)) !==
    undefined;
