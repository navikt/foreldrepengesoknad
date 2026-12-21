import { describe, expect, it, vi } from 'vitest';

import { UttakDto, UttakPeriodeDto } from '@navikt/fp-types';

import { UttakPeriodeBuilder } from './UttakPeriodeBuilder';

const captureExceptionMock = vi.hoisted(() => vi.fn());
vi.mock('@navikt/fp-observability', () => ({
    captureException: captureExceptionMock,
}));

const getContext = () => captureExceptionMock.mock.calls[0]?.[1]?.context;

// Søker (mor) sine periodar er eksisterande, annen part (far/medmor) sine er nye, slik at dei kan skiljast.
const lagPeriode = (fom: string, tom: string, uttak: Partial<UttakDto> = {}): UttakPeriodeDto => ({
    fom,
    tom,
    søker: { forelder: 'MOR', flerbarnsdager: false, ...uttak },
});
const lagNyPeriode = (fom: string, tom: string, uttak: Partial<UttakDto> = {}): UttakPeriodeDto => ({
    fom,
    tom,
    annenPart: { forelder: 'FAR_MEDMOR', flerbarnsdager: false, ...uttak },
});

const lagSamtidigUttakPeriode = (fom: string, tom: string): UttakPeriodeDto => ({
    fom,
    tom,
    søker: { forelder: 'MOR', flerbarnsdager: false, samtidigUttak: 50 },
    annenPart: { forelder: 'FAR_MEDMOR', flerbarnsdager: false, samtidigUttak: 50 },
});

const lagEøsPeriode = (fom: string, tom: string): UttakPeriodeDto => ({
    fom,
    tom,
    annenPartEøs: { kontoType: 'FORELDREPENGER', trekkdager: 5 },
});

const SKAL_FORSKYVE = true;

describe('UttakPeriodeBuilder.leggTilUttakPerioder (Ikke forskyv)', () => {
    it('skal legge til ny periode som ikke overlapper eksisterende', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-01', '2024-01-05')]);

        builder.leggTilUttakPerioder([lagNyPeriode('2024-01-10', '2024-01-12')], false);

        expect(builder.getUttakPerioder()).toEqual([
            lagPeriode('2024-01-01', '2024-01-05'),
            lagNyPeriode('2024-01-10', '2024-01-12'),
        ]);
    });

    it('skal erstatte eksisterende periode når ny overlapper den fullstendig', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-05', '2024-01-10')]);

        builder.leggTilUttakPerioder([lagNyPeriode('2024-01-01', '2024-01-31')], false);

        expect(builder.getUttakPerioder()).toEqual([lagNyPeriode('2024-01-01', '2024-01-31')]);
    });

    it('skal erstatte eksisterende periode som ny periode eksakt overlapper', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-05', '2024-01-10')]);

        builder.leggTilUttakPerioder([lagNyPeriode('2024-01-05', '2024-01-10')], false);

        expect(builder.getUttakPerioder()).toEqual([lagNyPeriode('2024-01-05', '2024-01-10')]);
    });

    it('skal splitte eksisterende periode i to slik at en får tre perioder', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-01', '2024-01-10')]);

        builder.leggTilUttakPerioder([lagNyPeriode('2024-01-04', '2024-01-05')], false);

        expect(builder.getUttakPerioder()).toEqual([
            lagPeriode('2024-01-01', '2024-01-03'),
            lagNyPeriode('2024-01-04', '2024-01-05'),
            lagPeriode('2024-01-08', '2024-01-10'),
        ]);
    });

    it('skal håndtere flere overlappende perioder', () => {
        const builder = new UttakPeriodeBuilder([
            lagPeriode('2024-01-01', '2024-01-05'),
            lagPeriode('2024-01-10', '2024-01-19'),
        ]);

        builder.leggTilUttakPerioder([lagNyPeriode('2024-01-04', '2024-01-12')], false);

        expect(builder.getUttakPerioder()).toEqual([
            lagPeriode('2024-01-01', '2024-01-03'),
            lagNyPeriode('2024-01-04', '2024-01-12'),
            lagPeriode('2024-01-15', '2024-01-19'),
        ]);
    });

    it('skal håndtere flere overlappende nye perioder', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-01', '2024-01-19')]);

        builder.leggTilUttakPerioder(
            [lagNyPeriode('2024-01-05', '2024-01-05'), lagNyPeriode('2024-01-10', '2024-01-11')],
            false,
        );

        expect(builder.getUttakPerioder()).toEqual([
            lagPeriode('2024-01-01', '2024-01-04'),
            lagNyPeriode('2024-01-05', '2024-01-05'),
            lagPeriode('2024-01-08', '2024-01-09'),
            lagNyPeriode('2024-01-10', '2024-01-11'),
            lagPeriode('2024-01-12', '2024-01-19'),
        ]);
    });

    it('skal håndtere å legge til samtidig uttak i same tidsrom', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-01', '2024-01-19')]);

        builder.leggTilUttakPerioder([lagSamtidigUttakPeriode('2024-01-05', '2024-01-08')], false);

        expect(builder.getUttakPerioder()).toEqual([
            lagPeriode('2024-01-01', '2024-01-04'),
            lagSamtidigUttakPeriode('2024-01-05', '2024-01-08'),
            lagPeriode('2024-01-09', '2024-01-19'),
        ]);
    });

    it('skal håndtere å fjerne to perioder som er like', () => {
        const builder = new UttakPeriodeBuilder([
            lagPeriode('2024-01-01', '2024-01-19'),
            lagPeriode('2024-01-01', '2024-01-19'),
        ]);

        builder.leggTilUttakPerioder([lagNyPeriode('2024-01-05', '2024-01-08')], false);

        expect(builder.getUttakPerioder()).toEqual([
            lagPeriode('2024-01-01', '2024-01-04'),
            lagPeriode('2024-01-01', '2024-01-04'),
            lagNyPeriode('2024-01-05', '2024-01-08'),
            lagPeriode('2024-01-09', '2024-01-19'),
            lagPeriode('2024-01-09', '2024-01-19'),
        ]);
    });

    it('Skal ta hensyn til helgedager når en legger til lagPeriode', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-01', '2024-01-31')]);

        builder.leggTilUttakPerioder([lagNyPeriode('2024-01-08', '2024-01-12')], false);

        expect(builder.getUttakPerioder()).toEqual([
            lagPeriode('2024-01-01', '2024-01-05'),
            lagNyPeriode('2024-01-08', '2024-01-12'),
            lagPeriode('2024-01-15', '2024-01-31'),
        ]);
    });

    it('skal forkorte/splitte annen parts EØS-periode når søker legger til eget uttak i samme tidsrom', () => {
        // EØS-periodar for annen part skal handterast likt som andre overlappande periodar her,
        // sidan kalenderen berre kan vise éin periode per dag. Sjølve overlappet er greitt
        // (jf. erGyldigSamtidigUttak), men brukaren si nye periode skal framleis "vinne" for
        // dei dagane den dekker.
        const builder = new UttakPeriodeBuilder([lagEøsPeriode('2024-01-01', '2024-01-10')]);

        builder.leggTilUttakPerioder([lagNyPeriode('2024-01-04', '2024-01-05')], false);

        expect(builder.getUttakPerioder()).toEqual([
            lagEøsPeriode('2024-01-01', '2024-01-03'),
            lagNyPeriode('2024-01-04', '2024-01-05'),
            lagEøsPeriode('2024-01-08', '2024-01-10'),
        ]);
    });
});

describe('UttakPeriodeBuilder.leggTilUttakPerioder (Forskyv)', () => {
    it('skal dytte eksisterende perioder frem', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-10', '2024-01-15')]);

        builder.leggTilUttakPerioder([lagNyPeriode('2024-01-01', '2024-01-05')], SKAL_FORSKYVE);

        expect(builder.getUttakPerioder()).toEqual([
            lagNyPeriode('2024-01-01', '2024-01-05'),
            lagPeriode('2024-01-17', '2024-01-22'),
        ]);
    });

    it('skal dytte annen parts EØS-periode frem når søker legger til eget uttak i samme tidsrom', () => {
        const builder = new UttakPeriodeBuilder([lagEøsPeriode('2024-01-10', '2024-01-15')]);

        builder.leggTilUttakPerioder([lagNyPeriode('2024-01-01', '2024-01-05')], SKAL_FORSKYVE);

        expect(builder.getUttakPerioder()).toEqual([
            lagNyPeriode('2024-01-01', '2024-01-05'),
            lagEøsPeriode('2024-01-17', '2024-01-22'),
        ]);
    });

    it('skal dytte overlappende perioder frem', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-03', '2024-01-10')]);

        builder.leggTilUttakPerioder([lagNyPeriode('2024-01-01', '2024-01-05')], SKAL_FORSKYVE);

        expect(builder.getUttakPerioder()).toEqual([
            lagNyPeriode('2024-01-01', '2024-01-05'),
            lagPeriode('2024-01-10', '2024-01-17'),
        ]);
    });

    it('skal dytte eksisterende perioder frem når det er flere nye perioder', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-10', '2024-01-10')]);

        builder.leggTilUttakPerioder(
            [lagNyPeriode('2024-01-01', '2024-01-02'), lagNyPeriode('2024-01-03', '2024-01-05')],
            SKAL_FORSKYVE,
        );

        expect(builder.getUttakPerioder()).toEqual([
            lagNyPeriode('2024-01-01', '2024-01-05'),
            lagPeriode('2024-01-17', '2024-01-17'),
        ]);
    });

    it('Skal ta hensyn til helgedager når en legger til lagPeriode', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-01', '2024-01-31')]);

        builder.leggTilUttakPerioder([lagNyPeriode('2024-01-08', '2024-01-12')], SKAL_FORSKYVE);

        expect(builder.getUttakPerioder()).toEqual([
            lagPeriode('2024-01-01', '2024-01-05'),
            lagNyPeriode('2024-01-08', '2024-01-12'),
            lagPeriode('2024-01-15', '2024-02-07'),
        ]);
    });

    it('Skal velge samme periode som før pluss en dag og så forskyve', () => {
        const builder = new UttakPeriodeBuilder([
            lagPeriode('2025-05-09', '2025-05-21'),
            lagPeriode('2025-05-22', '2025-06-11'),
        ]);

        builder.leggTilUttakPerioder([lagNyPeriode('2025-05-09', '2025-05-22')], SKAL_FORSKYVE);

        expect(builder.getUttakPerioder()).toEqual([
            lagNyPeriode('2025-05-09', '2025-05-22'), // ny periode
            lagPeriode('2025-05-23', '2025-06-25'), // Eksisterende periode 1 og 2 slått sammen og forskyvd
        ]);
    });
    it('Skal forskyve eksisterende periode som ligg heilt inni ny periode utan å produsere overlapp', () => {
        // Sett opp nærmare produksjonscaset: ein FELLESPERIODE som startar samstundes som den nye,
        // og ein FERIE heilt inni den nye. Ulik kontoType/utsettelseÅrsak hindrar
        // at periodane vert slått saman, slik at eit eventuelt overlapp ville vere synleg.
        const fellesperiode = lagPeriode('2024-01-01', '2024-01-05', { kontoType: 'FELLESPERIODE' });
        const feriePeriode = lagPeriode('2024-01-08', '2024-01-09', { utsettelseÅrsak: 'FERIE' });

        const builder = new UttakPeriodeBuilder([fellesperiode, feriePeriode]);

        // Ny periode er 10 verkedagar (2024-01-01 → 2024-01-12)
        builder.leggTilUttakPerioder([{ ...lagNyPeriode('2024-01-01', '2024-01-12') }], SKAL_FORSKYVE);

        expect(builder.getUttakPerioder()).toEqual([
            { ...lagNyPeriode('2024-01-01', '2024-01-12') },
            // FELLESPERIODE: nFom == eFom, nTom > eTom → shift +10 verkedagar
            { ...fellesperiode, fom: '2024-01-15', tom: '2024-01-19' },
            // FERIE: heilt inni → shift +10 verkedagar (ikkje hamne på same fom som over)
            { ...feriePeriode, fom: '2024-01-22', tom: '2024-01-23' },
        ]);
    });

    it('Skal forskyve korrekt når en legger til samtidig uttak', () => {
        const builder = new UttakPeriodeBuilder([
            lagPeriode('2024-07-01', '2024-07-02'),
            lagPeriode('2024-07-03', '2024-07-15'),
        ]);

        builder.leggTilUttakPerioder([lagSamtidigUttakPeriode('2024-07-03', '2024-07-04')], SKAL_FORSKYVE);

        expect(builder.getUttakPerioder()).toEqual([
            lagPeriode('2024-07-01', '2024-07-02'),
            lagSamtidigUttakPeriode('2024-07-03', '2024-07-04'),
            lagPeriode('2024-07-05', '2024-07-17'),
        ]);
    });
});

describe('UttakPeriodeBuilder – sortering og mutasjon', () => {
    it('skal returnere sorterte perioder', () => {
        const builder = new UttakPeriodeBuilder([
            lagPeriode('2024-01-10', '2024-01-12'),
            lagPeriode('2024-01-01', '2024-01-05'),
        ]);

        expect(builder.getUttakPerioder()).toEqual([
            lagPeriode('2024-01-01', '2024-01-05'),
            lagPeriode('2024-01-10', '2024-01-12'),
        ]);
    });

    it('skal ikke eksponere intern mutasjon', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-01', '2024-01-05')]);

        const result = builder.getUttakPerioder();
        result.push(lagPeriode('2099-01-01', '2099-01-02'));

        expect(builder.getUttakPerioder()).toHaveLength(1);
    });
});

describe('UttakPeriodeBuilder.fjernUttakPerioder (Ikke forskyv)', () => {
    it('skal fjerne en periode som overlapper en del midt inni en eksisterende periode', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-01', '2024-01-10')]);

        builder.fjernUttakPerioder([{ fom: '2024-01-05', tom: '2024-01-08' }], false);

        expect(builder.getUttakPerioder()).toEqual([
            lagPeriode('2024-01-01', '2024-01-04'),
            lagPeriode('2024-01-09', '2024-01-10'),
        ]);
    });

    it('skal fjerne en periode som overlapper starten av en eksisterende periode', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-05', '2024-01-10')]);

        builder.fjernUttakPerioder([{ fom: '2024-01-01', tom: '2024-01-08' }], false);

        expect(builder.getUttakPerioder()).toEqual([lagPeriode('2024-01-09', '2024-01-10')]);
    });

    it('skal fjerne en periode som overlapper slutten av en eksisterende periode', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-05', '2024-01-10')]);

        builder.fjernUttakPerioder([{ fom: '2024-01-08', tom: '2024-01-15' }], false);

        expect(builder.getUttakPerioder()).toEqual([lagPeriode('2024-01-05', '2024-01-05')]);
    });

    it('skal fjerne en periode som overlapper helt med en eksisterende periode', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-05', '2024-01-10')]);

        builder.fjernUttakPerioder([{ fom: '2024-01-01', tom: '2024-01-15' }], false);

        expect(builder.getUttakPerioder()).toEqual([]);
    });

    it('skal beholde mellomrom etter fjerning', () => {
        const builder = new UttakPeriodeBuilder([
            lagPeriode('2024-01-01', '2024-01-04'),
            lagPeriode('2024-01-05', '2024-01-10'),
        ]);

        builder.fjernUttakPerioder([{ fom: '2024-01-04', tom: '2024-01-05' }], false);

        expect(builder.getUttakPerioder()).toEqual([
            lagPeriode('2024-01-01', '2024-01-03'),
            lagPeriode('2024-01-08', '2024-01-10'),
        ]);
    });

    it('skal ikke fjerne periode som ikke overlapper med noe', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-05', '2024-01-10')]);

        builder.fjernUttakPerioder([{ fom: '2024-01-11', tom: '2024-01-12' }], false);

        expect(builder.getUttakPerioder()).toEqual([lagPeriode('2024-01-05', '2024-01-10')]);
    });

    it('skal fjerne en periode som overlapper eksakt eksisterende', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-01', '2024-01-10')]);

        builder.fjernUttakPerioder([{ fom: '2024-01-01', tom: '2024-01-10' }], false);

        expect(builder.getUttakPerioder()).toEqual([]);
    });

    it('skal ta hensyn til helgedager når en fjerner lagPeriode', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-01', '2024-01-31')]);

        builder.fjernUttakPerioder([lagPeriode('2024-01-08', '2024-01-12')], false);

        expect(builder.getUttakPerioder()).toEqual([
            lagPeriode('2024-01-01', '2024-01-05'),
            lagPeriode('2024-01-15', '2024-01-31'),
        ]);
    });
});

describe('UttakPeriodeBuilder.fjernUttakPerioder (Behold annen part)', () => {
    const annenPart = { forelder: 'FAR_MEDMOR', flerbarnsdager: false, samtidigUttak: 50 } as const;

    it('skal beholde annen parts samtidig uttak-prosent når søker sletter sin del', () => {
        const builder = new UttakPeriodeBuilder([lagSamtidigUttakPeriode('2024-01-01', '2024-01-12')]);

        builder.fjernUttakPerioder([{ fom: '2024-01-01', tom: '2024-01-12' }], false, true);

        expect(builder.getUttakPerioder()).toEqual([{ fom: '2024-01-01', tom: '2024-01-12', annenPart }]);
    });

    it('skal beholde samtidig uttak utenfor tidsrommet som slettes', () => {
        const builder = new UttakPeriodeBuilder([lagSamtidigUttakPeriode('2024-01-01', '2024-01-31')]);

        builder.fjernUttakPerioder([{ fom: '2024-01-06', tom: '2024-01-14' }], false, true);

        expect(builder.getUttakPerioder()).toEqual([
            lagSamtidigUttakPeriode('2024-01-01', '2024-01-05'),
            { fom: '2024-01-08', tom: '2024-01-12', annenPart },
            lagSamtidigUttakPeriode('2024-01-15', '2024-01-31'),
        ]);
    });

    it('skal beholde annen part i EØS', () => {
        const eøsPeriode: UttakPeriodeDto = {
            ...lagPeriode('2024-01-01', '2024-01-12'),
            annenPartEøs: { kontoType: 'FELLESPERIODE', trekkdager: 10 },
        };
        const builder = new UttakPeriodeBuilder([eøsPeriode]);

        builder.fjernUttakPerioder([{ fom: '2024-01-01', tom: '2024-01-12' }], false, true);

        expect(builder.getUttakPerioder()).toEqual([
            { fom: '2024-01-01', tom: '2024-01-12', annenPartEøs: eøsPeriode.annenPartEøs },
        ]);
    });

    it('skal fjerne hele perioden når den bare har søker', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-01', '2024-01-12')]);

        builder.fjernUttakPerioder([{ fom: '2024-01-01', tom: '2024-01-12' }], false, true);

        expect(builder.getUttakPerioder()).toEqual([]);
    });

    it('skal fjerne samtidig uttak for begge når annen part ikke er låst', () => {
        const builder = new UttakPeriodeBuilder([lagSamtidigUttakPeriode('2024-01-01', '2024-01-12')]);

        builder.fjernUttakPerioder([{ fom: '2024-01-01', tom: '2024-01-12' }], false, false);

        expect(builder.getUttakPerioder()).toEqual([]);
    });

    it('skal fjerne for begge foreldre når det ikke er oppgitt om annen part skal beholdes', () => {
        const builder = new UttakPeriodeBuilder([lagSamtidigUttakPeriode('2024-01-01', '2024-01-12')]);

        builder.fjernUttakPerioder([{ fom: '2024-01-01', tom: '2024-01-12' }], false);

        expect(builder.getUttakPerioder()).toEqual([]);
    });
});

describe('UttakPeriodeBuilder.fjernUttakPerioder (Forskyv)', () => {
    it('skal fjerne en periode som overlapper en del midt inni en eksisterende periode', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-01', '2024-01-10')]);

        builder.fjernUttakPerioder([{ fom: '2024-01-05', tom: '2024-01-08' }], SKAL_FORSKYVE);

        expect(builder.getUttakPerioder()).toEqual([lagPeriode('2024-01-01', '2024-01-08')]);
    });

    it('skal fjerne en periode som overlapper starten av en eksisterende periode', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-05', '2024-01-10')]);

        builder.fjernUttakPerioder([{ fom: '2024-01-01', tom: '2024-01-08' }], SKAL_FORSKYVE);

        expect(builder.getUttakPerioder()).toEqual([lagPeriode('2024-01-01', '2024-01-02')]);
    });

    it('skal fjerne en periode som overlapper slutten av en eksisterende periode', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-05', '2024-01-10')]);

        builder.fjernUttakPerioder([{ fom: '2024-01-08', tom: '2024-01-15' }], SKAL_FORSKYVE);

        expect(builder.getUttakPerioder()).toEqual([lagPeriode('2024-01-05', '2024-01-05')]);
    });

    it('skal fjerne en periode som overlapper helt med en eksisterende periode', () => {
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-05', '2024-01-10')]);

        builder.fjernUttakPerioder([{ fom: '2024-01-01', tom: '2024-01-15' }], SKAL_FORSKYVE);

        expect(builder.getUttakPerioder()).toEqual([]);
    });

    it('skal forskyve siste periode bakover og slå sammen', () => {
        const builder = new UttakPeriodeBuilder([
            lagPeriode('2024-01-01', '2024-01-04'),
            lagPeriode('2024-01-05', '2024-01-10'),
        ]);

        builder.fjernUttakPerioder([lagNyPeriode('2024-01-04', '2024-01-05')], SKAL_FORSKYVE);

        expect(builder.getUttakPerioder()).toEqual([lagPeriode('2024-01-01', '2024-01-08')]);
    });
});

// Perioder fra saken kan starte eller slutte i en helg (2027-01-02 er lørdag, 2027-01-03 er søndag).
describe('UttakPeriodeBuilder – eksisterende periode med fom/tom i helg', () => {
    const lagFerie = (fom: string, tom: string) => lagPeriode(fom, tom, { utsettelseÅrsak: 'FERIE' });

    it('skal ikke lage periode med tom før fom når ny periode dekker alle uttaksdager på slutten av eksisterende periode', () => {
        const builder = new UttakPeriodeBuilder([lagFerie('2026-12-21', '2027-01-02')]);

        builder.leggTilUttakPerioder([lagNyPeriode('2026-12-28', '2027-01-01')], false);

        expect(builder.getUttakPerioder()).toEqual([
            lagFerie('2026-12-21', '2026-12-25'),
            lagNyPeriode('2026-12-28', '2027-01-01'),
        ]);
    });

    it('skal ikke lage periode med tom før fom når ny periode dekker alle uttaksdager i starten av eksisterende periode', () => {
        const builder = new UttakPeriodeBuilder([lagFerie('2027-01-03', '2027-01-15')]);

        builder.leggTilUttakPerioder([lagNyPeriode('2027-01-04', '2027-01-08')], false);

        expect(builder.getUttakPerioder()).toEqual([
            lagNyPeriode('2027-01-04', '2027-01-08'),
            lagFerie('2027-01-11', '2027-01-15'),
        ]);
    });

    it('skal ikke lage periode med tom før fom når en fjerner alle uttaksdager på slutten av eksisterende periode', () => {
        const builder = new UttakPeriodeBuilder([lagFerie('2026-12-21', '2027-01-02')]);

        builder.fjernUttakPerioder([{ fom: '2026-12-28', tom: '2027-01-01' }], false);

        expect(builder.getUttakPerioder()).toEqual([lagFerie('2026-12-21', '2026-12-25')]);
    });

    it('skal forskyve eksisterende periode som slutter i en helg', () => {
        const builder = new UttakPeriodeBuilder([lagFerie('2026-12-21', '2027-01-02')]);

        builder.leggTilUttakPerioder([lagNyPeriode('2026-12-28', '2027-01-01')], SKAL_FORSKYVE);

        expect(builder.getUttakPerioder()).toEqual([
            lagFerie('2026-12-21', '2026-12-25'),
            lagNyPeriode('2026-12-28', '2027-01-01'),
            lagFerie('2027-01-04', '2027-01-08'),
        ]);
    });

    it('skal forskyve bakover når en fjerner periode og eksisterende periode slutter i en helg', () => {
        const builder = new UttakPeriodeBuilder([
            lagFerie('2026-12-21', '2027-01-02'),
            lagPeriode('2027-01-04', '2027-01-08'),
        ]);

        builder.fjernUttakPerioder([{ fom: '2026-12-28', tom: '2027-01-01' }], SKAL_FORSKYVE);

        expect(builder.getUttakPerioder()).toEqual([
            lagFerie('2026-12-21', '2026-12-25'),
            lagPeriode('2026-12-28', '2027-01-01'),
        ]);
    });
});

describe('UttakPeriodeBuilder.getUttakPerioder - validering av ugyldig overlapp', () => {
    it('loggar ikkje når planen er gyldig', () => {
        captureExceptionMock.mockClear();
        const builder = new UttakPeriodeBuilder([lagPeriode('2024-01-01', '2024-01-05')]);
        builder.leggTilUttakPerioder([lagNyPeriode('2024-01-10', '2024-01-12')], false);

        builder.getUttakPerioder();

        expect(captureExceptionMock).not.toHaveBeenCalled();
    });

    it('loggar ikkje for gyldig samtidig uttak (ulik forelder, samtidigUttak satt)', () => {
        captureExceptionMock.mockClear();
        const builder = new UttakPeriodeBuilder([
            {
                ...lagPeriode('2024-01-01', '2024-01-05', { kontoType: 'MØDREKVOTE', samtidigUttak: 100 }),
                annenPart: {
                    forelder: 'FAR_MEDMOR',
                    kontoType: 'FEDREKVOTE',
                    samtidigUttak: 100,
                    flerbarnsdager: false,
                },
            },
        ]);

        builder.getUttakPerioder();

        expect(captureExceptionMock).not.toHaveBeenCalled();
    });

    it('loggar ikkje for samtidig uttak rundt fødsel (ulik forelder, utan samtidigUttak satt)', () => {
        captureExceptionMock.mockClear();
        // Mor sin mødrekvote og far/medmor sin fedrekvote går parallelt rundt fødsel. Desse periodane
        // ber ikkje `samtidigUttak`-flagget, men er likevel ein gyldig overlappande tilstand.
        const builder = new UttakPeriodeBuilder(
            [
                {
                    ...lagPeriode('2026-05-04', '2026-05-15', { kontoType: 'MØDREKVOTE' }),
                    annenPart: { forelder: 'FAR_MEDMOR', kontoType: 'FEDREKVOTE', flerbarnsdager: false },
                },
            ],
            'kalender',
        );

        builder.leggTilUttakPerioder([lagNyPeriode('2026-12-07', '2026-12-18', { kontoType: 'FEDREKVOTE' })], false);

        builder.getUttakPerioder();

        expect(captureExceptionMock).not.toHaveBeenCalled();
    });

    it('loggar når planen inneheld ein FERIE og ein FELLES på same dag, med full diagnostikk', () => {
        captureExceptionMock.mockClear();

        const opprinnelig = [
            lagPeriode('2026-12-30', '2026-12-30', { kontoType: 'FELLESPERIODE' }),
            lagPeriode('2026-12-30', '2026-12-30', { utsettelseÅrsak: 'FERIE' }),
        ];
        const builder = new UttakPeriodeBuilder(opprinnelig, 'liste');
        const nyPeriode = lagNyPeriode('2026-12-31', '2026-12-31', { kontoType: 'FELLESPERIODE' });
        builder.leggTilUttakPerioder([nyPeriode], false);

        builder.getUttakPerioder();

        expect(captureExceptionMock).toHaveBeenCalledTimes(1);
        expect(captureExceptionMock).toHaveBeenCalledWith(
            expect.objectContaining({ message: 'UttakPeriodeBuilder produserte ugyldig overlappende perioder' }),
            expect.objectContaining({ context: expect.any(Object) }),
        );

        const context = getContext();
        expect(context.feiltype).toBe('uttaksplan-builder-overlapp');
        expect(context.builderKilde).toBe('liste');
        expect(context.antallUgyldigeOverlapp).toBe(1);

        const par = context.ugyldigeOverlappPar;
        expect(par).toHaveLength(1);
        expect(par[0]).toMatchObject({
            a: { fom: '2026-12-30', tom: '2026-12-30' },
            b: { fom: '2026-12-30', tom: '2026-12-30' },
        });

        const opp = context.opprinneligPerioder;
        expect(opp).toHaveLength(2);
        expect(opp[0]).toMatchObject({ fom: '2026-12-30', tom: '2026-12-30', søker: { kontoType: 'FELLESPERIODE' } });
        expect(opp[1]).toMatchObject({ fom: '2026-12-30', tom: '2026-12-30', søker: { utsettelseÅrsak: 'FERIE' } });

        const resultat = context.resultatPerioder;
        expect(resultat.length).toBeGreaterThanOrEqual(2);

        const operasjonsLogg = context.operasjonsLogg;
        expect(operasjonsLogg).toHaveLength(1);
        expect(operasjonsLogg[0]).toMatchObject({
            operasjon: 'leggTilUttakPerioder',
            forskyvPerioder: false,
        });
        expect(operasjonsLogg[0].nyePerioder).toHaveLength(1);
        expect(operasjonsLogg[0].nyePerioder[0]).toMatchObject({ fom: '2026-12-31', tom: '2026-12-31' });
    });
});
