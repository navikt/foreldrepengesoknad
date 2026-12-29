import dayjs from 'dayjs';
import { createIntl } from 'react-intl';

import {
    Aktivitet_fpoversikt,
    EksternArbeidsforholdDto_fpoversikt,
    KontoType,
    UttakPeriodeDto,
} from '@navikt/fp-types';

import nb from '../../../intl/nb_NO.json';
import { getAktivitetTekst, harSøktOmForeldrepengerForSøknadsfristen } from './OppsummeringUtils';

const DAGENS_DATO = dayjs('2026-12-14');
const messages: Record<string, string> = nb;
const intl = createIntl({ locale: 'nb', messages });

const innvilget = { innvilget: true, trekkerDager: true, trekkerMinsterett: false, årsak: 'ANNET' } as const;

const aktivitet = (overrides: Partial<Aktivitet_fpoversikt> = {}): Aktivitet_fpoversikt => ({
    type: 'ORDINÆRT_ARBEID',
    ...overrides,
});

const arbeidsforhold = (
    overrides: Partial<EksternArbeidsforholdDto_fpoversikt> = {},
): EksternArbeidsforholdDto_fpoversikt => ({
    arbeidsgiverId: '123456789',
    arbeidsgiverIdType: 'orgnr',
    arbeidsgiverNavn: 'Bedrift AS',
    fom: '2021-01-01',
    stillingsprosent: 100,
    ...overrides,
});

const mor = (fom: string, tom: string, kontoType: KontoType = 'FELLESPERIODE'): UttakPeriodeDto => ({
    fom,
    tom,
    søker: { forelder: 'MOR', kontoType, flerbarnsdager: false },
});

const vedtatt = (periode: UttakPeriodeDto): UttakPeriodeDto => ({
    ...periode,
    søker: { ...periode.søker!, resultat: innvilget },
});

describe('getAktivitetTekst', () => {
    it('viser arbeidsgivernavn og organisasjonsnummer fra arbeidsforhold', () => {
        expect(getAktivitetTekst(intl, aktivitet({ arbeidsgiver: { id: '123456789' } }), [arbeidsforhold()])).toBe(
            'Jeg skal jobbe for Bedrift AS med organisasjonsnummer 123456789',
        );
    });

    it.each<EksternArbeidsforholdDto_fpoversikt[] | undefined>([[], undefined])(
        'bruker aktivitetens arbeidsgivernavn når arbeidsforhold mangler',
        (forhold) => {
            expect(
                getAktivitetTekst(
                    intl,
                    aktivitet({
                        arbeidsgiver: { id: '123456789' },
                        arbeidsgiverNavn: 'Bedrift AS',
                    }),
                    forhold,
                ),
            ).toBe('Jeg skal jobbe for Bedrift AS med organisasjonsnummer 123456789');
        },
    );

    it('viser organisasjonsnummer når arbeidsgivernavn mangler', () => {
        expect(getAktivitetTekst(intl, aktivitet({ arbeidsgiver: { id: '123456789' } }), [])).toBe(
            'Jeg skal jobbe for arbeidsgiver med organisasjonsnummer 123456789',
        );
    });

    it('skjuler organisasjonsnummer for privat arbeidsgiver', () => {
        expect(
            getAktivitetTekst(
                intl,
                aktivitet({
                    arbeidsgiver: { id: '123456789', type: 'PRIVAT' },
                    arbeidsgiverNavn: 'Privat arbeidsgiver',
                }),
            ),
        ).toBe('Jeg skal jobbe for Privat arbeidsgiver');
    });

    it('viser standardtekst uten id for privat arbeidsgiver når navn mangler', () => {
        expect(
            getAktivitetTekst(
                intl,
                aktivitet({
                    arbeidsgiver: { id: '12345678901', type: 'PRIVAT' },
                }),
            ),
        ).toBe('Jeg skal jobbe som arbeidstaker');
    });

    it('viser ikke ukjent id som organisasjonsnummer når den ikke er 9 siffer', () => {
        expect(
            getAktivitetTekst(
                intl,
                aktivitet({
                    arbeidsgiver: { id: '12345678901' },
                }),
                [],
            ),
        ).toBe('Jeg skal jobbe som arbeidstaker');
    });

    it('skjuler organisasjonsnummer når arbeidsforholdets idtype ikke er orgnr', () => {
        expect(
            getAktivitetTekst(intl, aktivitet({ arbeidsgiver: { id: '123456789' } }), [
                arbeidsforhold({ arbeidsgiverIdType: 'aktørId' }),
            ]),
        ).toBe('Jeg skal jobbe for Bedrift AS');
    });

    it('viser standardtekst når arbeidsgiver mangler', () => {
        expect(getAktivitetTekst(intl, aktivitet())).toBe('Jeg skal jobbe som arbeidstaker');
    });

    it('viser standardtekst når arbeidsgiver-id er plassholderen', () => {
        expect(getAktivitetTekst(intl, aktivitet({ arbeidsgiver: { id: 'ORDINÆRT_ARBEID' } }))).toBe(
            'Jeg skal jobbe som arbeidstaker',
        );
    });
});

describe('harSøktOmForeldrepengerForSøknadsfristen', () => {
    it('regner fristen fra tre kalendermåneder før måneden søknaden sendes', () => {
        expect(
            harSøktOmForeldrepengerForSøknadsfristen([], [mor('2026-08-31', '2026-09-30')], false, DAGENS_DATO),
        ).toBe(true);
        expect(
            harSøktOmForeldrepengerForSøknadsfristen([], [mor('2026-09-01', '2026-09-30')], false, DAGENS_DATO),
        ).toBe(false);
    });

    it('teller ikke utsettelser', () => {
        const utsettelse: UttakPeriodeDto = {
            fom: '2026-06-01',
            tom: '2026-06-30',
            søker: { forelder: 'MOR', utsettelseÅrsak: 'SØKER_INNLAGT', flerbarnsdager: false },
        };

        expect(harSøktOmForeldrepengerForSøknadsfristen([], [utsettelse], false, DAGENS_DATO)).toBe(false);
    });

    it('teller overføringer, fordi søkeren da søker om dager med foreldrepenger', () => {
        const overføring: UttakPeriodeDto = {
            fom: '2026-08-03',
            tom: '2026-08-28',
            søker: {
                forelder: 'FAR_MEDMOR',
                kontoType: 'MØDREKVOTE',
                overføringÅrsak: 'SYKDOM_ANNEN_FORELDER',
                flerbarnsdager: false,
            },
        };

        expect(harSøktOmForeldrepengerForSøknadsfristen([], [overføring], false, DAGENS_DATO)).toBe(true);
    });

    describe('endringssøknad', () => {
        const opprinneligPlan = [vedtatt(mor('2026-06-01', '2026-06-30')), vedtatt(mor('2026-07-01', '2026-12-31'))];

        it('teller ikke vedtatte perioder før fristen når endringen er innenfor fristen', () => {
            const nyPlan = [opprinneligPlan[0]!, opprinneligPlan[1]!, mor('2027-01-01', '2027-01-29')];

            expect(harSøktOmForeldrepengerForSøknadsfristen(opprinneligPlan, nyPlan, true, DAGENS_DATO)).toBe(false);
        });

        it('teller bare dagene fra endringsdatoen når en endret periode starter før fristen', () => {
            const nyPlan = [opprinneligPlan[0]!, mor('2026-07-01', '2026-12-31', 'MØDREKVOTE')];

            expect(harSøktOmForeldrepengerForSøknadsfristen(opprinneligPlan, nyPlan, true, DAGENS_DATO)).toBe(true);
        });

        it('gir ikke varsel når søkeren bare har slettet perioder før fristen', () => {
            const nyPlan = [opprinneligPlan[1]!];

            expect(harSøktOmForeldrepengerForSøknadsfristen(opprinneligPlan, nyPlan, true, DAGENS_DATO)).toBe(false);
        });

        it('gir ikke varsel når søkeren ikke har endret noe', () => {
            expect(harSøktOmForeldrepengerForSøknadsfristen(opprinneligPlan, opprinneligPlan, true, DAGENS_DATO)).toBe(
                false,
            );
        });
    });
});
