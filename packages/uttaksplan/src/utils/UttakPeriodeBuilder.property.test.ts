import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { BrukerRolleSak_fpoversikt, UttakDto, UttakPeriodeDto } from '@navikt/fp-types';

import { UttakPeriodeBuilder, finnUgyldigeOverlapp } from './UttakPeriodeBuilder';

dayjs.extend(utc);

const START = dayjs.utc('2024-01-01');
const MAKS_VIRKEDAG = 300;

const tilDato = (virkedag: number) =>
    START.add(Math.floor(virkedag / 5), 'week')
        .add(virkedag % 5, 'day')
        .format('YYYY-MM-DD');

const tilVirkedag = (dato: string) => {
    const dager = dayjs.utc(dato).diff(START, 'day');
    return Math.floor(dager / 7) * 5 + Math.min(((dager % 7) + 7) % 7, 5);
};

const tilVirkedagTom = (dato: string) => tilVirkedag(dayjs.utc(dato).add(1, 'day').format('YYYY-MM-DD')) - 1;

const erHelg = (dato: string) => [0, 6].includes(dayjs.utc(dato).day());

const uttakArb = (forelder: BrukerRolleSak_fpoversikt): fc.Arbitrary<UttakDto> =>
    fc.record(
        {
            forelder: fc.constant(forelder),
            flerbarnsdager: fc.boolean(),
            kontoType: fc.constantFrom('MØDREKVOTE', 'FEDREKVOTE', 'FELLESPERIODE', 'FORELDREPENGER'),
            samtidigUttak: fc.integer({ min: 10, max: 100 }),
            gradering: fc.record({ arbeidstidprosent: fc.integer({ min: 10, max: 90 }) }),
        },
        { requiredKeys: ['forelder', 'flerbarnsdager', 'kontoType'] },
    );

type Innhold = Pick<UttakPeriodeDto, 'søker' | 'annenPart' | 'annenPartEøs'>;

const innholdArb = (søkerRolle: BrukerRolleSak_fpoversikt): fc.Arbitrary<Innhold> => {
    const annenPartRolle = søkerRolle === 'MOR' ? 'FAR_MEDMOR' : 'MOR';
    return fc.oneof(
        fc.record({ søker: uttakArb(søkerRolle) }),
        fc.record({ annenPart: uttakArb(annenPartRolle) }),
        fc.record({ søker: uttakArb(søkerRolle), annenPart: uttakArb(annenPartRolle) }),
        fc.record({
            annenPartEøs: fc.record({
                kontoType: fc.constantFrom('FELLESPERIODE', 'FEDREKVOTE', 'MØDREKVOTE'),
                trekkdager: fc.integer({ min: 1, max: 50 }),
            }),
        }),
    );
};

const periodeArb = (søkerRolle: BrukerRolleSak_fpoversikt): fc.Arbitrary<UttakPeriodeDto> =>
    fc
        .record({
            fom: fc.integer({ min: 0, max: MAKS_VIRKEDAG }),
            lengde: fc.integer({ min: 1, max: 40 }),
            innhold: innholdArb(søkerRolle),
        })
        .map(({ fom, lengde, innhold }) => ({ fom: tilDato(fom), tom: tilDato(fom + lengde - 1), ...innhold }));

// Ikke-overlappende perioder som bare starter og slutter på virkedager.
const planArb = (søkerRolle: BrukerRolleSak_fpoversikt): fc.Arbitrary<UttakPeriodeDto[]> =>
    fc
        .array(
            fc.record({
                mellomrom: fc.integer({ min: 0, max: 10 }),
                lengde: fc.integer({ min: 1, max: 30 }),
                innhold: innholdArb(søkerRolle),
            }),
            { maxLength: 8 },
        )
        .map((segmenter) => {
            let neste = 0;
            return segmenter.map(({ mellomrom, lengde, innhold }) => {
                const fom = neste + mellomrom;
                neste = fom + lengde;
                return { fom: tilDato(fom), tom: tilDato(fom + lengde - 1), ...innhold };
            });
        });

const scenarioArb = fc.constantFrom<BrukerRolleSak_fpoversikt>('MOR', 'FAR_MEDMOR').chain((søkerRolle) =>
    fc.record({
        plan: planArb(søkerRolle),
        nyePerioder: fc.array(periodeArb(søkerRolle), { minLength: 1, maxLength: 3 }),
    }),
);

const intervallArb = fc
    .record({ fom: fc.integer({ min: 0, max: MAKS_VIRKEDAG }), lengde: fc.integer({ min: 1, max: 40 }) })
    .map(({ fom, lengde }) => ({ fom: tilDato(fom), tom: tilDato(fom + lengde - 1) }));

type Dagkart = Map<number, string>;

const innholdNøkkel = (periode: UttakPeriodeDto) =>
    JSON.stringify({ søker: periode.søker, annenPart: periode.annenPart, annenPartEøs: periode.annenPartEøs });

// Hva som gjelder for hver virkedag i planen. Perioder skal ikke overlappe, så en dag har maks ett innhold.
const tilDagkart = (perioder: UttakPeriodeDto[]): Dagkart => {
    const kart: Dagkart = new Map();
    for (const periode of perioder) {
        for (let dag = tilVirkedag(periode.fom); dag <= tilVirkedagTom(periode.tom); dag++) {
            kart.set(dag, innholdNøkkel(periode));
        }
    }
    return kart;
};

const erstattIModell = (kart: Dagkart, periode: UttakPeriodeDto): Dagkart => {
    const nytt = new Map(kart);
    for (let dag = tilVirkedag(periode.fom); dag <= tilVirkedagTom(periode.tom); dag++) {
        nytt.set(dag, innholdNøkkel(periode));
    }
    return nytt;
};

const forskyvIModell = (kart: Dagkart, periode: UttakPeriodeDto): Dagkart => {
    const fom = tilVirkedag(periode.fom);
    const tom = tilVirkedagTom(periode.tom);
    const lengde = tom - fom + 1;
    const nytt: Dagkart = new Map();
    for (const [dag, innhold] of kart) {
        nytt.set(dag < fom ? dag : dag + lengde, innhold);
    }
    for (let dag = fom; dag <= tom; dag++) {
        nytt.set(dag, innholdNøkkel(periode));
    }
    return nytt;
};

const fjernIModell = (
    kart: Dagkart,
    intervall: { fom: string; tom: string },
    beholdAnnenPart: boolean,
    perioder: UttakPeriodeDto[],
): Dagkart => {
    const fom = tilVirkedag(intervall.fom);
    const tom = tilVirkedagTom(intervall.tom);
    const nytt = new Map(kart);
    for (let dag = fom; dag <= tom; dag++) {
        nytt.delete(dag);
    }
    if (beholdAnnenPart) {
        for (const periode of perioder.filter((p) => p.annenPart ?? p.annenPartEøs)) {
            const nøkkel = innholdNøkkel({ ...periode, søker: undefined });
            for (
                let dag = Math.max(fom, tilVirkedag(periode.fom));
                dag <= Math.min(tom, tilVirkedagTom(periode.tom));
                dag++
            ) {
                nytt.set(dag, nøkkel);
            }
        }
    }
    return nytt;
};

const fjernOgForskyvIModell = (kart: Dagkart, intervall: { fom: string; tom: string }): Dagkart => {
    const fom = tilVirkedag(intervall.fom);
    const tom = tilVirkedagTom(intervall.tom);
    const lengde = tom - fom + 1;
    const nytt: Dagkart = new Map();
    for (const [dag, innhold] of kart) {
        if (dag < fom) {
            nytt.set(dag, innhold);
        } else if (dag > tom) {
            nytt.set(dag - lengde, innhold);
        }
    }
    return nytt;
};

const forventGyldigPlan = (perioder: UttakPeriodeDto[], tillatHelg = false) => {
    expect(finnUgyldigeOverlapp(perioder)).toEqual([]);
    for (const periode of perioder) {
        if (!tillatHelg) {
            expect(erHelg(periode.fom) || erHelg(periode.tom)).toBe(false);
        }
        expect(periode.fom <= periode.tom).toBe(true);
    }
    expect(perioder.map((p) => p.fom)).toEqual(perioder.map((p) => p.fom).toSorted());
    for (let i = 1; i < perioder.length; i++) {
        const forrige = perioder[i - 1]!;
        const periode = perioder[i]!;
        const erTilstøtende = tilVirkedag(periode.fom) === tilVirkedagTom(forrige.tom) + 1;
        expect(
            erTilstøtende && innholdNøkkel(periode) === innholdNøkkel(forrige),
            `like perioder  og  er ikke slått sammen`,
        ).toBe(false);
    }
};

describe('UttakPeriodeBuilder – egenskaper', () => {
    it('leggTilUttakPerioder uten forskyving: nye perioder erstatter hele intervallet sitt, resten er uendret', () => {
        fc.assert(
            fc.property(scenarioArb, ({ plan, nyePerioder }) => {
                const resultat = new UttakPeriodeBuilder(plan)
                    .leggTilUttakPerioder(nyePerioder, false)
                    .getUttakPerioder();

                forventGyldigPlan(resultat);
                expect(tilDagkart(resultat)).toEqual(nyePerioder.reduce(erstattIModell, tilDagkart(plan)));
            }),
        );
    });

    it('leggTilUttakPerioder uten forskyving er idempotent', () => {
        fc.assert(
            fc.property(scenarioArb, ({ plan, nyePerioder }) => {
                const enGang = new UttakPeriodeBuilder(plan)
                    .leggTilUttakPerioder(nyePerioder, false)
                    .getUttakPerioder();
                const toGanger = new UttakPeriodeBuilder(enGang)
                    .leggTilUttakPerioder(nyePerioder, false)
                    .getUttakPerioder();

                expect(toGanger).toEqual(enGang);
            }),
        );
    });

    it('leggTilUttakPerioder med forskyving: dager fra og med ny periode flyttes like mange virkedager frem', () => {
        fc.assert(
            fc.property(scenarioArb, ({ plan, nyePerioder }) => {
                const resultat = new UttakPeriodeBuilder(plan)
                    .leggTilUttakPerioder(nyePerioder, true)
                    .getUttakPerioder();

                forventGyldigPlan(resultat);
                expect(tilDagkart(resultat)).toEqual(nyePerioder.reduce(forskyvIModell, tilDagkart(plan)));
            }),
        );
    });

    it('fjernUttakPerioder uten forskyving: bare dagene i intervallet fjernes', () => {
        fc.assert(
            fc.property(
                fc.constantFrom<BrukerRolleSak_fpoversikt>('MOR', 'FAR_MEDMOR').chain(planArb),
                intervallArb,
                fc.boolean(),
                (plan, intervall, beholdAnnenPart) => {
                    const resultat = new UttakPeriodeBuilder(plan)
                        .fjernUttakPerioder([intervall], false, beholdAnnenPart)
                        .getUttakPerioder();

                    forventGyldigPlan(resultat);
                    expect(tilDagkart(resultat)).toEqual(
                        fjernIModell(tilDagkart(plan), intervall, beholdAnnenPart, plan),
                    );
                },
            ),
        );
    });

    it('fjernUttakPerioder med forskyving: dager etter intervallet flyttes like mange virkedager tilbake', () => {
        fc.assert(
            fc.property(
                fc.constantFrom<BrukerRolleSak_fpoversikt>('MOR', 'FAR_MEDMOR').chain(planArb),
                intervallArb,
                (plan, intervall) => {
                    const resultat = new UttakPeriodeBuilder(plan)
                        .fjernUttakPerioder([intervall], true)
                        .getUttakPerioder();

                    forventGyldigPlan(resultat);
                    expect(tilDagkart(resultat)).toEqual(fjernOgForskyvIModell(tilDagkart(plan), intervall));
                },
            ),
        );
    });
});

const forskyvTilHelg = (dato: string, retning: -1 | 1, dager: number) => {
    const ukedag = dayjs.utc(dato).day();
    const kanFlyttes = (retning === -1 && ukedag === 1) || (retning === 1 && ukedag === 5);
    return kanFlyttes
        ? dayjs
              .utc(dato)
              .add(retning * dager, 'day')
              .format('YYYY-MM-DD')
        : dato;
};

const periodeMedHelgArb = (søkerRolle: BrukerRolleSak_fpoversikt): fc.Arbitrary<UttakPeriodeDto> =>
    fc
        .record({
            periode: periodeArb(søkerRolle),
            dagerFør: fc.integer({ min: 0, max: 2 }),
            dagerEtter: fc.integer({ min: 0, max: 2 }),
        })
        .map(({ periode, dagerFør, dagerEtter }) => ({
            ...periode,
            fom: forskyvTilHelg(periode.fom, -1, dagerFør),
            tom: forskyvTilHelg(periode.tom, 1, dagerEtter),
        }));

const scenarioMedHelgArb = fc.constantFrom<BrukerRolleSak_fpoversikt>('MOR', 'FAR_MEDMOR').chain((søkerRolle) =>
    fc.record({
        plan: planArb(søkerRolle),
        nyePerioder: fc.array(periodeMedHelgArb(søkerRolle), { minLength: 1, maxLength: 3 }),
    }),
);

const delIToArb = fc.constantFrom<BrukerRolleSak_fpoversikt>('MOR', 'FAR_MEDMOR').chain((søkerRolle) =>
    planArb(søkerRolle).chain((plan) =>
        fc.array(fc.nat(), { minLength: plan.length, maxLength: plan.length }).map((delpunkter) => ({
            plan,
            delt: plan.flatMap((periode, i) => {
                const fom = tilVirkedag(periode.fom);
                const lengde = tilVirkedagTom(periode.tom) - fom + 1;
                if (lengde < 2) {
                    return [periode];
                }
                const del = 1 + (delpunkter[i]! % (lengde - 1));
                return [
                    { ...periode, tom: tilDato(fom + del - 1) },
                    { ...periode, fom: tilDato(fom + del) },
                ];
            }),
        })),
    ),
);

describe('UttakPeriodeBuilder – helg og sammenslåing', () => {
    it('leggTilUttakPerioder med fom eller tom i helg gir de samme virkedagene som uten helg', () => {
        fc.assert(
            fc.property(scenarioMedHelgArb, fc.boolean(), ({ plan, nyePerioder }, forskyv) => {
                const resultat = new UttakPeriodeBuilder(plan)
                    .leggTilUttakPerioder(nyePerioder, forskyv)
                    .getUttakPerioder();
                const modell = forskyv ? forskyvIModell : erstattIModell;

                forventGyldigPlan(resultat, true);
                expect(tilDagkart(resultat)).toEqual(nyePerioder.reduce(modell, tilDagkart(plan)));
            }),
        );
    });

    it('tilstøtende perioder med likt innhold slås sammen', () => {
        fc.assert(
            fc.property(delIToArb, ({ plan, delt }) => {
                expect(new UttakPeriodeBuilder(delt).getUttakPerioder()).toEqual(
                    new UttakPeriodeBuilder(plan).getUttakPerioder(),
                );
            }),
        );
    });
});
