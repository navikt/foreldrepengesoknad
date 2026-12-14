import dayjs from 'dayjs';

import { KontoType, UttakPeriodeDto } from '@navikt/fp-types';

import { harSøktOmForeldrepengerForSøknadsfristen } from './OppsummeringUtils';

const DAGENS_DATO = dayjs('2026-12-14');

const innvilget = { innvilget: true, trekkerDager: true, trekkerMinsterett: false, årsak: 'ANNET' } as const;

const mor = (fom: string, tom: string, kontoType: KontoType = 'FELLESPERIODE'): UttakPeriodeDto => ({
    fom,
    tom,
    søker: { forelder: 'MOR', kontoType, flerbarnsdager: false },
});

const vedtatt = (periode: UttakPeriodeDto): UttakPeriodeDto => ({
    ...periode,
    søker: { ...periode.søker!, resultat: innvilget },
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
