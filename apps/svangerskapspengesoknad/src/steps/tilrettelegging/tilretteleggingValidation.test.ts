import { IntlShape } from 'react-intl';
import { TilOgMedDatoType, Tilretteleggingstype } from 'types/Tilrettelegging';
import { describe, expect, it } from 'vitest';

import {
    validateBehovForTilretteleggingFom,
    validateRisikofaktorer,
    validateSammePeriodeFremTilTerminFom,
    validateSammePeriodeFremTilTerminTilbakeIJobbDato,
    validateStillingsprosentEnDelvisPeriode,
    validateTilretteleggingstiltak,
    validerTilretteleggingTomType,
} from './tilretteleggingValidation';

const intl = { formatMessage: ({ id }: { id: string }) => id } as unknown as IntlShape;

describe('validateStillingsprosentEnDelvisPeriode', () => {
    const stillinger = [{ fom: '2026-01-01', stillingsprosent: 50 }];

    it.each(['-', '.', ','])('avviser %j som ikke er et tall', (value) => {
        expect(validateStillingsprosentEnDelvisPeriode(intl, undefined, [])(value)).toBe(
            'valideringsfeil.stillingsprosent.måVæreEtTall',
        );
    });

    it.each([
        { value: '-1', stillinger: [], feil: 'valideringsfeil.stillingsprosent.måVæreStørreEnn0' },
        { value: '0', stillinger: [], feil: 'valideringsfeil.stillingsprosent.måVæreStørreEnn0' },
        { value: '99', stillinger: [], feil: null },
        { value: '100', stillinger: [], feil: 'valideringsfeil.stillingsprosent.måVæreMindreEnn100Prosent' },
        { value: '49', stillinger, feil: null },
        {
            value: '50',
            stillinger,
            feil: 'valideringsfeil.stillingsprosent.måVæreMindreEnnOpprinneligStillingsprosent',
        },
        {
            value: '51',
            stillinger,
            feil: 'valideringsfeil.stillingsprosent.måVæreMindreEnnOpprinneligStillingsprosent',
        },
    ])('validerer $value mot opprinnelig stillingsprosent', ({ value, stillinger: stillingsliste, feil }) => {
        expect(validateStillingsprosentEnDelvisPeriode(intl, '2026-06-01', stillingsliste)(value)).toBe(feil);
    });
});

describe('validateBehovForTilretteleggingFom', () => {
    const valider = (fom: string, sisteDag: string, startdato = '2026-01-01', sluttdato?: string) =>
        validateBehovForTilretteleggingFom(
            intl,
            sisteDag,
            '2026-10-01',
            'Arbeidsgiver',
            startdato,
            sluttdato,
            true,
            false,
        )(fom);

    it.each([
        { fom: '2025-11-30', feil: 'valideringsfeil.tilrettelagtArbeidFom.tiMndSidenTermin' },
        { fom: '2025-12-01', feil: null },
    ])('kontrollerer grensen på ti måneder før termin: $fom', ({ fom, feil }) => {
        expect(valider(fom, '2026-09-10', '2025-12-01')).toBe(feil);
    });

    it.each([
        {
            fom: '2026-05-11',
            feil: 'valideringsfeil.tilrettelagtArbeidFom.måVæreMerEnnTreUkerFørTermin',
        },
        { fom: '2026-05-10', feil: null },
    ])('kontrollerer grensen tre uker før termin: $fom', ({ fom, feil }) => {
        expect(valider(fom, '2026-05-10')).toBe(feil);
    });

    it.each([
        { fom: '2026-05-11', sisteDag: '2026-05-10', feil: 'valideringsfeil.tilrettelagtArbeidFom.måVæreFørFødsel' },
        { fom: '2026-05-10', sisteDag: '2026-05-10', feil: null },
    ])('kontrollerer grensen før fødsel: $fom', ({ fom, sisteDag, feil }) => {
        const validerFørFødsel = validateBehovForTilretteleggingFom(
            intl,
            sisteDag,
            '2026-10-01',
            'Arbeidsgiver',
            '2025-12-01',
            undefined,
            false,
            false,
        );
        expect(validerFørFødsel(fom)).toBe(feil);
    });

    it.each([
        { fom: '2026-01-31', feil: 'valideringsfeil.tilrettelagtArbeidFom.førStartDatoArbeid' },
        { fom: '2026-02-01', feil: null },
    ])('kontrollerer startdato i arbeidsforholdet: $fom', ({ fom, feil }) => {
        expect(valider(fom, '2026-09-10', '2026-02-01')).toBe(feil);
    });

    it.each([
        { fom: '2026-03-02', feil: 'valideringsfeil.tilrettelagtArbeidFom.etterSluttDatoArbeid' },
        { fom: '2026-03-01', feil: null },
    ])('kontrollerer sluttdato i arbeidsforholdet: $fom', ({ fom, feil }) => {
        expect(valider(fom, '2026-09-10', '2026-01-01', '2026-03-01')).toBe(feil);
    });
});

describe('validateSammePeriodeFremTilTerminFom', () => {
    const valider = (fom: string, sluttdato?: string) =>
        validateSammePeriodeFremTilTerminFom(
            intl,
            '2026-03-01',
            '2026-05-10',
            'delvis',
            'Arbeidsgiver',
            sluttdato,
            true,
        )(fom);

    it.each([
        {
            fom: '2026-02-28',
            feil: 'valideringsfeil.sammePeriodeFremTilTerminFom.førBehovForTilretteleggingFom.delvis',
        },
        { fom: '2026-03-01', feil: null },
    ])('kontrollerer startdato for behov: $fom', ({ fom, feil }) => {
        expect(valider(fom)).toBe(feil);
    });

    it.each([
        {
            fom: '2026-05-11',
            feil: 'valideringsfeil.sammePeriodeFremTilTerminFom.etterTreUkerFørTermin.delvis',
        },
        { fom: '2026-05-10', feil: null },
    ])('kontrollerer siste dag med svangerskapspenger: $fom', ({ fom, feil }) => {
        expect(valider(fom)).toBe(feil);
    });

    it.each([
        { fom: '2026-03-21', feil: 'valideringsfeil.sammePeriodeFremTilTerminFom.etterSluttDatoArbeid.delvis' },
        { fom: '2026-03-20', feil: null },
    ])('kontrollerer sluttdato i arbeidsforholdet: $fom', ({ fom, feil }) => {
        expect(valider(fom, '2026-03-20')).toBe(feil);
    });
});

describe('validateSammePeriodeFremTilTerminTilbakeIJobbDato', () => {
    const valider = (dato: string, fom?: string, sluttdato?: string) =>
        validateSammePeriodeFremTilTerminTilbakeIJobbDato(
            intl,
            '2026-03-01',
            '2026-05-10',
            fom,
            'delvis',
            'Arbeidsgiver',
            sluttdato,
            true,
        )(dato);

    it.each([
        { dato: '2026-02-28', feil: 'valideringsfeil.sammePeriodeFremTilTerminTom.førBehovForTilretteleggingFom' },
        { dato: '2026-03-01', feil: null },
    ])('kontrollerer startdato for behov: $dato', ({ dato, feil }) => {
        expect(valider(dato)).toBe(feil);
    });

    it.each([
        { dato: '2026-03-09', feil: 'valideringsfeil.sammePeriodeFremTilTerminTom.førFomDato.delvis' },
        { dato: '2026-03-10', feil: 'valideringsfeil.sammePeriodeFremTilTerminTom.sammeSomFomDato.delvis' },
        { dato: '2026-03-11', feil: null },
    ])('kontrollerer datoen for første periode: $dato', ({ dato, feil }) => {
        expect(valider(dato, '2026-03-10')).toBe(feil);
    });

    it.each([
        {
            dato: '2026-05-11',
            feil: 'valideringsfeil.sammePeriodeFremTilTerminTom.etterTreUkerFørTermin.delvis',
        },
        { dato: '2026-05-10', feil: null },
    ])('kontrollerer siste dag med svangerskapspenger: $dato', ({ dato, feil }) => {
        expect(valider(dato)).toBe(feil);
    });

    it.each([
        { dato: '2026-03-21', feil: 'valideringsfeil.sammePeriodeFremTilTerminTom.etterSluttDatoArbeid' },
        { dato: '2026-03-20', feil: null },
    ])('kontrollerer sluttdato i arbeidsforholdet: $dato', ({ dato, feil }) => {
        expect(valider(dato, undefined, '2026-03-20')).toBe(feil);
    });
});

describe('validerTilretteleggingTomType', () => {
    const cases: Array<{
        type: Tilretteleggingstype;
        kanHaSvpFremTilTermin: boolean;
        verdi?: TilOgMedDatoType;
        feil: string | null;
    }> = [
        { type: 'delvis', kanHaSvpFremTilTermin: true, feil: 'valideringsfeil.tomType.påkrevd.delvis.tilTermin' },
        { type: 'delvis', kanHaSvpFremTilTermin: true, verdi: TilOgMedDatoType.SISTE_DAG_MED_SVP, feil: null },
    ];

    it.each(cases)('validerer om til-og-med-type er oppgitt', ({ type, kanHaSvpFremTilTermin, verdi, feil }) => {
        expect(validerTilretteleggingTomType(intl, type, kanHaSvpFremTilTermin)(verdi)).toBe(feil);
    });
});

describe('validateRisikofaktorer', () => {
    it.each([
        { verdi: '', feil: 'valideringsfeil.risikofaktorer.frilanser.påkrevd' },
        { verdi: 'kort', feil: 'valideringsfeil.risikofaktorer.frilanser.forKort' },
        { verdi: 'a'.repeat(10), feil: null },
        { verdi: 'a'.repeat(1001), feil: 'valideringsfeil.risikofaktorer.frilanser.forLang' },
    ])('validerer risikofaktorer med lengde $verdi.length', ({ verdi, feil }) => {
        expect(validateRisikofaktorer(intl, 'frilanser')(verdi)).toBe(feil);
    });
});

describe('validateTilretteleggingstiltak', () => {
    it.each([
        { verdi: '', feil: 'valideringsfeil.tilretteleggingstiltak.påkrevd' },
        { verdi: 'kort', feil: 'valideringsfeil.tilretteleggingstiltak.forKort' },
        { verdi: 'a'.repeat(10), feil: null },
        { verdi: 'a'.repeat(1001), feil: 'valideringsfeil.tilretteleggingstiltak.forLang' },
    ])('validerer tiltakstekst med lengde $verdi.length', ({ verdi, feil }) => {
        expect(validateTilretteleggingstiltak(intl)(verdi)).toBe(feil);
    });
});
