import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import { KontoDto, KontoTypeUttak, Situasjon, UttakPeriodeDto } from '@navikt/fp-types';

import { deltUttak } from './deltUttak';
import { ikkeDeltUttak } from './ikkeDeltUttak';

dayjs.extend(utc);

const START = dayjs.utc('2024-01-01');

const tilDato = (dag: number) => START.add(dag, 'day').format('YYYY-MM-DD');

const erVirkedag = (dato: string) => {
    const ukedag = dayjs.utc(dato).day();
    return ukedag !== 0 && ukedag !== 6;
};

const virkedagIndeks = (dato: string) => {
    const d = dayjs.utc(dato).diff(START, 'day');
    return Math.floor(d / 7) * 5 + Math.min(d % 7, 5);
};

const virkedagFraIndeks = (indeks: number) =>
    START.add(Math.floor(indeks / 5), 'week')
        .add(indeks % 5, 'day')
        .format('YYYY-MM-DD');

const denneEllerNesteVirkedag = (dato: string) => virkedagFraIndeks(virkedagIndeks(dato));

const antallVirkedager = (p: { fom: string; tom: string }) => virkedagIndeks(p.tom) - virkedagIndeks(p.fom) + 1;

const dagerPåKonto = (plan: UttakPeriodeDto[], konto: KontoTypeUttak) =>
    plan.filter((p) => p.søker?.kontoType === konto).reduce((sum, p) => sum + antallVirkedager(p), 0);

const forventGyldigSammenhengendePlan = (plan: UttakPeriodeDto[]) => {
    for (const p of plan) {
        expect(erVirkedag(p.fom), `fom ${p.fom} er ikke en virkedag`).toBe(true);
        expect(erVirkedag(p.tom), `tom ${p.tom} er ikke en virkedag`).toBe(true);
        expect(p.fom <= p.tom, `fom ${p.fom} er etter tom ${p.tom}`).toBe(true);
        expect(p.søker).toBeDefined();
        expect(p.annenPart).toBeUndefined();
    }
    for (let i = 1; i < plan.length; i++) {
        expect(virkedagIndeks(plan[i]!.fom), `hull eller overlapp før ${plan[i]!.fom}`).toBe(
            virkedagIndeks(plan[i - 1]!.tom) + 1,
        );
    }
};

const konto = (type: KontoTypeUttak, dager: number): KontoDto => ({ konto: type, dager });

const famDatoArb = fc.integer({ min: 120, max: 600 }).map(tilDato);

type DeltScenario = {
    famDato: string;
    harFff: boolean;
    mødrekvote: number;
    fedrekvote: number;
    fellesperiode: number | undefined;
    startdato: string | undefined;
    starterForelder: 'MOR' | 'FAR_MEDMOR' | undefined;
    fellesperiodeDagerFørsteForelder: number;
};

const virkedagerFørFødsel = (famDato: string, startdato: string) =>
    virkedagIndeks(denneEllerNesteVirkedag(famDato)) - virkedagIndeks(startdato);

const effektivStartdato = (s: Pick<DeltScenario, 'famDato' | 'harFff' | 'startdato'>) => {
    const famIndeks = virkedagIndeks(denneEllerNesteVirkedag(s.famDato));
    return s.startdato ?? virkedagFraIndeks(s.harFff ? famIndeks - 15 : famIndeks);
};

const deltScenarioArb: fc.Arbitrary<DeltScenario> = fc
    .record({
        famDato: famDatoArb,
        harFff: fc.boolean(),
        mødrekvote: fc.integer({ min: 15, max: 95 }),
        fedrekvote: fc.integer({ min: 15, max: 95 }),
        fellesperiode: fc.option(fc.integer({ min: 45, max: 165 }), { nil: undefined }),
        startOffset: fc.option(fc.integer({ min: -60, max: 30 }), { nil: undefined }),
        starterForelder: fc.constantFrom<'MOR' | 'FAR_MEDMOR' | undefined>('MOR', 'FAR_MEDMOR', undefined),
        fellesAndel: fc.double({ min: 0, max: 1, noNaN: true }),
    })
    .map(({ startOffset, fellesAndel, ...s }) => {
        const famIndeks = virkedagIndeks(denneEllerNesteVirkedag(s.famDato));
        const minOffset = s.harFff ? (s.fellesperiode === undefined ? -15 : -60) : 0;
        const startdato =
            startOffset === undefined ? undefined : virkedagFraIndeks(famIndeks + Math.max(minOffset, startOffset));
        const førFødsel = Math.max(0, virkedagerFørFødsel(s.famDato, effektivStartdato({ ...s, startdato })) - 15);
        const ledigFelles = Math.max(0, (s.fellesperiode ?? 0) - førFødsel);
        return {
            ...s,
            startdato,
            fellesperiodeDagerFørsteForelder: Math.floor(fellesAndel * ledigFelles),
        };
    });

const lagDeltUttak = (s: DeltScenario) =>
    deltUttak({
        famDato: s.famDato,
        tilgjengeligeStønadskvoter: [
            ...(s.harFff ? [konto('FORELDREPENGER_FØR_FØDSEL', 15)] : []),
            konto('MØDREKVOTE', s.mødrekvote),
            konto('FEDREKVOTE', s.fedrekvote),
            ...(s.fellesperiode === undefined ? [] : [konto('FELLESPERIODE', s.fellesperiode)]),
        ],
        fellesperiodeDagerFørsteForelder: s.fellesperiodeDagerFørsteForelder,
        starterForelder: s.starterForelder,
        startdato: s.startdato,
    });

const KVOTE_EIER: Partial<Record<KontoTypeUttak, 'MOR' | 'FAR_MEDMOR'>> = {
    MØDREKVOTE: 'MOR',
    FORELDREPENGER_FØR_FØDSEL: 'MOR',
    FEDREKVOTE: 'FAR_MEDMOR',
};

describe('deltUttak – egenskaper', () => {
    it('gir en sammenhengende plan på virkedager fra startdato, uten hull eller overlapp', () => {
        fc.assert(
            fc.property(deltScenarioArb, (s) => {
                const plan = lagDeltUttak(s);

                forventGyldigSammenhengendePlan(plan);
                expect(plan[0]!.fom).toBe(effektivStartdato(s));
            }),
        );
    });

    it('bruker nøyaktig kvotene, og foreldrepenger før fødsel slutter dagen før fødsel', () => {
        fc.assert(
            fc.property(deltScenarioArb, (s) => {
                const plan = lagDeltUttak(s);
                const førFødsel = virkedagerFørFødsel(s.famDato, effektivStartdato(s));

                expect(dagerPåKonto(plan, 'MØDREKVOTE')).toBe(s.mødrekvote);
                expect(dagerPåKonto(plan, 'FEDREKVOTE')).toBe(s.fedrekvote);
                expect(dagerPåKonto(plan, 'FELLESPERIODE')).toBe(s.fellesperiode ?? 0);
                expect(dagerPåKonto(plan, 'FORELDREPENGER_FØR_FØDSEL')).toBe(
                    s.harFff ? Math.min(15, Math.max(0, førFødsel)) : 0,
                );
                for (const p of plan.filter((periode) => periode.søker?.kontoType === 'FORELDREPENGER_FØR_FØDSEL')) {
                    expect(virkedagIndeks(p.tom)).toBe(virkedagIndeks(denneEllerNesteVirkedag(s.famDato)) - 1);
                }
            }),
        );
    });

    it('legger kvotene på riktig forelder, og første forelder starter etter fødsel med sin kvote og sin del av fellesperioden', () => {
        fc.assert(
            fc.property(deltScenarioArb, (s) => {
                const plan = lagDeltUttak(s);
                const første = s.starterForelder ?? 'MOR';
                const famIndeks = virkedagIndeks(denneEllerNesteVirkedag(s.famDato));
                const førsteEtterFødsel = plan.find(
                    (p) => virkedagIndeks(p.fom) >= Math.max(famIndeks, virkedagIndeks(effektivStartdato(s))),
                );
                const fellesFørFødsel = plan
                    .filter((p) => p.søker?.kontoType === 'FELLESPERIODE' && virkedagIndeks(p.tom) < famIndeks)
                    .reduce((sum, p) => sum + antallVirkedager(p), 0);
                const fellesFørsteForelder = plan
                    .filter((p) => p.søker?.kontoType === 'FELLESPERIODE' && p.søker.forelder === første)
                    .reduce((sum, p) => sum + antallVirkedager(p), 0);

                expect(
                    plan.filter((p) => {
                        const eier = KVOTE_EIER[p.søker!.kontoType!];
                        return eier !== undefined && eier !== p.søker!.forelder;
                    }),
                ).toEqual([]);
                expect(førsteEtterFødsel?.søker).toEqual({
                    forelder: første,
                    kontoType: første === 'MOR' ? 'MØDREKVOTE' : 'FEDREKVOTE',
                    flerbarnsdager: false,
                });
                expect(fellesFørsteForelder - (første === 'MOR' ? fellesFørFødsel : 0)).toBe(
                    s.fellesperiodeDagerFørsteForelder,
                );
            }),
        );
    });

    it('gir ingen perioder når fordelingen av fellesperioden ikke er valgt', () => {
        fc.assert(
            fc.property(deltScenarioArb, (s) => {
                expect(
                    deltUttak({
                        famDato: s.famDato,
                        tilgjengeligeStønadskvoter: [konto('MØDREKVOTE', s.mødrekvote)],
                        fellesperiodeDagerFørsteForelder: undefined,
                        startdato: s.startdato,
                    }),
                ).toEqual([]);
            }),
        );
    });
});

type IkkeDeltScenario = {
    situasjon: Situasjon;
    famDato: string;
    erFarEllerMedmor: boolean;
    foreldrepenger: number;
    foreldrepengerFørFødsel: number | undefined;
    aktivitetsfriKvote: number | undefined;
    erMorUfør: boolean;
    bareFarMedmorHarRett: boolean;
    erAleneOmOmsorg: boolean;
    farOgFar: boolean;
    startdato: string | undefined;
};

const ikkeDeltScenarioArb: fc.Arbitrary<IkkeDeltScenario> = fc
    .record({
        situasjon: fc.constantFrom<Situasjon>('fødsel', 'adopsjon'),
        famDato: famDatoArb,
        erFarEllerMedmor: fc.boolean(),
        foreldrepenger: fc.integer({ min: 200, max: 280 }),
        harFff: fc.boolean(),
        aktivitetsfriKvote: fc.option(fc.integer({ min: 10, max: 75 }), { nil: undefined }),
        erMorUfør: fc.boolean(),
        bareFarMedmorHarRett: fc.boolean(),
        erAleneOmOmsorg: fc.boolean(),
        farOgFar: fc.boolean(),
        startOffset: fc.option(fc.integer({ min: -60, max: 40 }), { nil: undefined }),
    })
    .map(({ harFff, startOffset, ...s }) => {
        const famIndeks = virkedagIndeks(denneEllerNesteVirkedag(s.famDato));
        const erFødsel = s.situasjon === 'fødsel';
        const farOgFar = s.erFarEllerMedmor && s.farOgFar;
        const minOffset = s.erFarEllerMedmor ? -10 : -60;
        return {
            ...s,
            farOgFar,
            bareFarMedmorHarRett: s.erFarEllerMedmor && s.bareFarMedmorHarRett,
            erMorUfør: s.erFarEllerMedmor && s.erMorUfør,
            foreldrepengerFørFødsel: erFødsel && (!s.erFarEllerMedmor || harFff) ? 15 : undefined,
            aktivitetsfriKvote:
                farOgFar || s.aktivitetsfriKvote !== undefined
                    ? Math.min(s.aktivitetsfriKvote ?? 50, s.foreldrepenger)
                    : undefined,
            startdato:
                startOffset === undefined || !erFødsel
                    ? undefined
                    : virkedagFraIndeks(famIndeks + Math.max(minOffset, startOffset)),
        };
    });

const forventetStart = (s: IkkeDeltScenario) => {
    if (s.situasjon === 'adopsjon') {
        return denneEllerNesteVirkedag(s.famDato);
    }
    if (s.erFarEllerMedmor) {
        return denneEllerNesteVirkedag(s.startdato ?? s.famDato);
    }
    return s.startdato ?? virkedagFraIndeks(virkedagIndeks(denneEllerNesteVirkedag(s.famDato)) - 15);
};

const lagIkkeDeltUttak = (s: IkkeDeltScenario) =>
    ikkeDeltUttak({
        situasjon: s.situasjon,
        famDato: s.famDato,
        erFarEllerMedmor: s.erFarEllerMedmor,
        tilgjengeligeStønadskvoter: [
            konto('FORELDREPENGER', s.foreldrepenger),
            ...(s.foreldrepengerFørFødsel === undefined
                ? []
                : [konto('FORELDREPENGER_FØR_FØDSEL', s.foreldrepengerFørFødsel)]),
            ...(s.aktivitetsfriKvote === undefined ? [] : [konto('AKTIVITETSFRI_KVOTE', s.aktivitetsfriKvote)]),
        ],
        erMorUfør: s.erMorUfør,
        bareFarMedmorHarRett: s.bareFarMedmorHarRett,
        erAleneOmOmsorg: s.erAleneOmOmsorg,
        farOgFar: s.farOgFar,
        startdato: s.startdato,
    });

describe('ikkeDeltUttak – egenskaper', () => {
    it('gir en sammenhengende plan på virkedager for søker, uten hull eller overlapp', () => {
        fc.assert(
            fc.property(ikkeDeltScenarioArb, (s) => {
                const plan = lagIkkeDeltUttak(s);
                const søker = s.erFarEllerMedmor ? 'FAR_MEDMOR' : 'MOR';

                expect(plan.length).toBeGreaterThan(0);
                forventGyldigSammenhengendePlan(plan);
                expect(plan.every((p) => p.søker?.forelder === søker)).toBe(true);
                expect(plan[0]!.fom).toBe(forventetStart(s));
            }),
        );
    });

    it('bruker aldri mer enn foreldrepengekvoten eller den aktivitetsfrie kvoten', () => {
        fc.assert(
            fc.property(ikkeDeltScenarioArb, (s) => {
                const plan = lagIkkeDeltUttak(s);
                const aktivitetsfrieDager = plan
                    .filter((p) => p.søker?.kontoType === 'FORELDREPENGER' && p.søker.morsAktivitet === 'IKKE_OPPGITT')
                    .reduce((sum, p) => sum + antallVirkedager(p), 0);

                expect(dagerPåKonto(plan, 'FORELDREPENGER')).toBeLessThanOrEqual(s.foreldrepenger);
                expect(aktivitetsfrieDager).toBeLessThanOrEqual(s.aktivitetsfriKvote ?? 0);
            }),
        );
    });

    it('bruker aldri mer enn kvoten for foreldrepenger før fødsel', () => {
        fc.assert(
            fc.property(ikkeDeltScenarioArb, (s) => {
                const plan = lagIkkeDeltUttak(s);

                expect(dagerPåKonto(plan, 'FORELDREPENGER_FØR_FØDSEL')).toBeLessThanOrEqual(
                    s.foreldrepengerFørFødsel ?? 0,
                );
            }),
        );
    });

    it('mor som starter før fødsel får foreldrepenger før fødsel de siste 15 dagene, og resten av kvoten fra fødsel', () => {
        fc.assert(
            fc.property(
                ikkeDeltScenarioArb.filter((s) => s.situasjon === 'fødsel' && !s.erFarEllerMedmor),
                (s) => {
                    const plan = lagIkkeDeltUttak(s);
                    const fødsel = denneEllerNesteVirkedag(s.famDato);
                    const start = forventetStart(s);
                    const foreldrepenger = plan.find(
                        (p) =>
                            p.søker?.kontoType === 'FORELDREPENGER' && virkedagIndeks(p.tom) >= virkedagIndeks(fødsel),
                    );
                    const dagerFørFødsel = Math.max(0, virkedagIndeks(fødsel) - virkedagIndeks(start));

                    expect(plan[0]!.fom).toBe(start);
                    expect(foreldrepenger?.fom).toBe(start < fødsel ? fødsel : start);
                    expect(dagerPåKonto(plan, 'FORELDREPENGER')).toBe(s.foreldrepenger);
                    expect(dagerPåKonto(plan, 'FORELDREPENGER_FØR_FØDSEL')).toBe(Math.min(15, dagerFørFødsel));
                },
            ),
        );
    });
});

describe('ikkeDeltUttak – grensetilfeller for mor ved fødsel', () => {
    type Grensetilfelle = {
        famDato: string;
        foreldrepenger: number;
        foreldrepengerFørFødsel: number;
        startOffset: number;
    };

    const grensetilfelleArb: fc.Arbitrary<Grensetilfelle> = fc.record({
        famDato: famDatoArb,
        foreldrepenger: fc.integer({ min: 1, max: 60 }),
        foreldrepengerFørFødsel: fc.integer({ min: 0, max: 15 }),
        startOffset: fc.integer({ min: -90, max: 0 }),
    });

    const lagPlan = (s: Grensetilfelle) =>
        ikkeDeltUttak({
            situasjon: 'fødsel',
            famDato: s.famDato,
            erFarEllerMedmor: false,
            tilgjengeligeStønadskvoter: [
                konto('FORELDREPENGER', s.foreldrepenger),
                konto('FORELDREPENGER_FØR_FØDSEL', s.foreldrepengerFørFødsel),
            ],
            erMorUfør: false,
            bareFarMedmorHarRett: false,
            erAleneOmOmsorg: false,
            farOgFar: false,
            startdato: dayjs.utc(s.famDato).add(s.startOffset, 'day').format('YYYY-MM-DD'),
        });

    it('lager bare gyldige perioder uten overlapp, og bruker hele foreldrepengekvoten', () => {
        fc.assert(
            fc.property(grensetilfelleArb, (s) => {
                const plan = lagPlan(s);

                for (const p of plan) {
                    expect(erVirkedag(p.fom), `fom ${p.fom} er ikke en virkedag`).toBe(true);
                    expect(erVirkedag(p.tom), `tom ${p.tom} er ikke en virkedag`).toBe(true);
                    expect(p.fom <= p.tom, `fom ${p.fom} er etter tom ${p.tom}`).toBe(true);
                }
                for (let i = 1; i < plan.length; i++) {
                    expect(plan[i]!.fom > plan[i - 1]!.tom, `overlapp før ${plan[i]!.fom}`).toBe(true);
                }
                expect(dagerPåKonto(plan, 'FORELDREPENGER')).toBe(s.foreldrepenger);
                expect(dagerPåKonto(plan, 'FORELDREPENGER_FØR_FØDSEL')).toBeLessThanOrEqual(s.foreldrepengerFørFødsel);
            }),
        );
    });
});
