import dayjs from 'dayjs';
import utc from 'dayjs/plugin/utc';
import fc from 'fast-check';
import { describe, expect, it } from 'vitest';

import {
    BrukerRolleSak_fpoversikt,
    Familiesituasjon,
    KontoBeregningDto,
    KontoDto,
    KontoTypeUttak,
    UttakDto,
    UttakPeriodeDto,
} from '@navikt/fp-types';

import {
    finnAntallDagerDerKunEnHarForeldrepenger,
    finnDinPlanKvoteRader,
    summerDagerForForelder,
    summerDagerIPerioder,
    tellDagerIUttaksPeriodene,
} from './kvoteBeregning';

dayjs.extend(utc);

const START = dayjs.utc('2024-01-01');
const FAMILIEHENDELSEDATO = '2024-03-04';

const tilDato = (virkedag: number) =>
    START.add(Math.floor(virkedag / 5), 'week')
        .add(virkedag % 5, 'day')
        .format('YYYY-MM-DD');

const virkedagIndeks = (dato: string) => {
    const d = dayjs.utc(dato).diff(START, 'day');
    return Math.floor(d / 7) * 5 + Math.min(d % 7, 5);
};

const antallVirkedager = (periode: UttakPeriodeDto) => virkedagIndeks(periode.tom) - virkedagIndeks(periode.fom) + 1;

type Situasjon = {
    familiesituasjon: Familiesituasjon;
    søkerRolle: BrukerRolleSak_fpoversikt;
    kontoer: KontoDto[];
    erDeltUttak: boolean;
};

const MINSTERETTER = { minsteretter: { farRundtFødsel: 0, toTette: 0 }, tillegg: { flerbarn: 0, prematur: 0 } };

const situasjonArb: fc.Arbitrary<Situasjon> = fc
    .record({
        familiesituasjon: fc.constantFrom<Familiesituasjon>('fødsel', 'termin', 'adopsjon'),
        søkerRolle: fc.constantFrom<BrukerRolleSak_fpoversikt>('MOR', 'FAR_MEDMOR'),
        erDeltUttak: fc.boolean(),
        kvoteMor: fc.integer({ min: 0, max: 100 }),
        kvoteFar: fc.integer({ min: 0, max: 100 }),
        fellesEllerForeldrepenger: fc.integer({ min: 0, max: 230 }),
        aktivitetsfri: fc.integer({ min: 0, max: 75 }),
    })
    .map(
        ({
            familiesituasjon,
            søkerRolle,
            erDeltUttak,
            kvoteMor,
            kvoteFar,
            fellesEllerForeldrepenger,
            aktivitetsfri,
        }) => {
            const førFødsel: KontoDto[] =
                familiesituasjon === 'adopsjon' ? [] : [{ konto: 'FORELDREPENGER_FØR_FØDSEL', dager: 15 }];
            const kontoer: KontoDto[] = erDeltUttak
                ? [
                      { konto: 'MØDREKVOTE', dager: kvoteMor },
                      { konto: 'FEDREKVOTE', dager: kvoteFar },
                      { konto: 'FELLESPERIODE', dager: fellesEllerForeldrepenger },
                      ...førFødsel,
                  ]
                : [
                      { konto: 'FORELDREPENGER', dager: fellesEllerForeldrepenger },
                      { konto: 'AKTIVITETSFRI_KVOTE', dager: aktivitetsfri },
                      ...(søkerRolle === 'MOR' ? førFødsel : []),
                  ];
            return { familiesituasjon, søkerRolle, erDeltUttak, kontoer };
        },
    );

const kontoTyperForForelder = (
    situasjon: Situasjon,
    forelder: BrukerRolleSak_fpoversikt,
): Array<NonNullable<UttakDto['kontoType']>> => {
    if (!situasjon.erDeltUttak) {
        return forelder === 'MOR' ? ['FORELDREPENGER', 'FORELDREPENGER_FØR_FØDSEL'] : ['FORELDREPENGER'];
    }
    return forelder === 'MOR'
        ? ['MØDREKVOTE', 'FELLESPERIODE', 'FORELDREPENGER_FØR_FØDSEL']
        : ['FEDREKVOTE', 'FELLESPERIODE'];
};

const resultatArb: fc.Arbitrary<NonNullable<UttakDto['resultat']>> = fc.record({
    innvilget: fc.boolean(),
    trekkerDager: fc.boolean(),
    trekkerMinsterett: fc.boolean(),
    årsak: fc.constantFrom(
        'ANNET',
        'AVSLAG_HULL_MELLOM_FORELDRENES_PERIODER',
        'AVSLAG_FRATREKK_PLEIEPENGER',
        'AVSLAG_UTSETTELSE_TILBAKE_I_TID',
        'INNVILGET_UTTAK_AVSLÅTT_GRADERING_TILBAKE_I_TID' as const,
    ),
});

const uttakArb = (
    situasjon: Situasjon,
    forelder: BrukerRolleSak_fpoversikt,
    fulltUttak: boolean,
): fc.Arbitrary<UttakDto> => {
    const kontoTyper = kontoTyperForForelder(situasjon, forelder).filter((k) =>
        situasjon.kontoer.some((konto) => konto.konto === k),
    );
    const morsAktivitet =
        !situasjon.erDeltUttak && forelder === 'FAR_MEDMOR'
            ? fc.constantFrom('ARBEID', 'UTDANNING', 'IKKE_OPPGITT' as const)
            : fc.constant(undefined);
    const grunnlag = fc.record({
        forelder: fc.constant(forelder),
        flerbarnsdager: fc.constant(false),
        kontoType: fc.constantFrom(...kontoTyper),
        morsAktivitet,
    });
    if (fulltUttak) {
        return grunnlag;
    }
    return fc
        .tuple(
            grunnlag,
            fc.oneof(
                fc.constant({}),
                fc.record({ gradering: fc.record({ arbeidstidprosent: fc.integer({ min: 10, max: 90 }) }) }),
                fc.record({ samtidigUttak: fc.integer({ min: 10, max: 100 }) }),
                fc.record({ utsettelseÅrsak: fc.constantFrom('FERIE', 'ARBEID' as const) }),
                fc.record({ resultat: resultatArb }),
                fc.record({ utsettelseÅrsak: fc.constantFrom('FERIE', 'ARBEID' as const), resultat: resultatArb }),
            ),
        )
        .map(([uttak, tillegg]) => ({ ...uttak, ...tillegg }));
};

const innholdArb = (situasjon: Situasjon, fulltUttak: boolean) => {
    const annenRolle = situasjon.søkerRolle === 'MOR' ? 'FAR_MEDMOR' : 'MOR';
    const søker = uttakArb(situasjon, situasjon.søkerRolle, fulltUttak);
    if (!situasjon.erDeltUttak) {
        return fc.record({ søker });
    }
    const annenPart = uttakArb(situasjon, annenRolle, fulltUttak);
    const alternativer: Array<fc.Arbitrary<Partial<UttakPeriodeDto>>> = [
        fc.record({ søker }),
        fc.record({ annenPart }),
    ];
    if (!fulltUttak) {
        alternativer.push(
            fc.record({ søker, annenPart }),
            fc.record({
                annenPartEøs: fc.record({
                    kontoType: fc.constantFrom('FELLESPERIODE', 'MØDREKVOTE', 'FEDREKVOTE' as const),
                    trekkdager: fc.integer({ min: 1, max: 300 }).map((tideler) => tideler / 10),
                }),
            }),
        );
    }
    return fc.oneof(...alternativer);
};

const planArb = (situasjon: Situasjon, fulltUttak = false): fc.Arbitrary<UttakPeriodeDto[]> =>
    fc
        .array(
            fc.record({
                mellomrom: fc.integer({ min: 0, max: 10 }),
                lengde: fc.integer({ min: 1, max: 40 }),
                innhold: innholdArb(situasjon, fulltUttak),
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

const stokketArb = <T>(liste: T[]) => fc.shuffledSubarray(liste, { minLength: liste.length });

const scenarioArb = (fulltUttak = false) =>
    situasjonArb.chain((situasjon) =>
        planArb(situasjon, fulltUttak).chain((plan) =>
            stokketArb(plan).map((stokket) => ({ situasjon, plan, stokket })),
        ),
    );

const tilKvote = (kontoer: KontoDto[]): KontoBeregningDto => ({ kontoer, ...MINSTERETTER });

const dagerPåKonto = (kontoer: KontoDto[], konto: KontoTypeUttak) => kontoer.find((k) => k.konto === konto)?.dager;

const effektivKontoType = (uttak: UttakDto): KontoTypeUttak | undefined =>
    uttak.kontoType === 'FORELDREPENGER' && uttak.morsAktivitet === 'IKKE_OPPGITT'
        ? 'AKTIVITETSFRI_KVOTE'
        : uttak.kontoType;

const FAMILIEHENDELSE_VIRKEDAG = virkedagIndeks(FAMILIEHENDELSEDATO);

// Mors graderte dager fra tre uker før til seks uker etter fødsel trekkes som hele dager.
const trekkTidelerModell = (periode: UttakPeriodeDto, uttak: UttakDto, familiesituasjon: Familiesituasjon) => {
    const dager = antallVirkedager(periode);
    const arbeidstidprosent = uttak.gradering?.arbeidstidprosent;
    if (arbeidstidprosent !== undefined) {
        const dagerIVindu =
            familiesituasjon === 'fødsel' && uttak.forelder === 'MOR'
                ? Math.max(
                      0,
                      Math.min(virkedagIndeks(periode.tom), FAMILIEHENDELSE_VIRKEDAG + 29) -
                          Math.max(virkedagIndeks(periode.fom), FAMILIEHENDELSE_VIRKEDAG - 15) +
                          1,
                  )
                : 0;
        return dagerIVindu * 10 + Math.floor(((dager - dagerIVindu) * (100 - arbeidstidprosent)) / 10);
    }
    if (uttak.samtidigUttak !== undefined) {
        return Math.floor((dager * uttak.samtidigUttak) / 10);
    }
    return dager * 10;
};

const trekkerDagerModell = (uttak: UttakDto) => {
    const erUtsettelseUtenPleiepenger =
        uttak.utsettelseÅrsak !== undefined && uttak.resultat?.årsak !== 'AVSLAG_FRATREKK_PLEIEPENGER';
    return !erUtsettelseUtenPleiepenger && uttak.resultat?.trekkerDager !== false;
};

const fulltUttakModell = (plan: UttakPeriodeDto[]) => {
    const alleUttak = plan.flatMap((p) =>
        [p.søker, p.annenPart]
            .filter((uttak): uttak is UttakDto => uttak !== undefined)
            .map((uttak) => ({
                kontoType: effektivKontoType(uttak),
                forelder: uttak.forelder,
                dager: antallVirkedager(p),
            })),
    );
    return (kontoTyper: KontoTypeUttak[], forelder?: BrukerRolleSak_fpoversikt) =>
        alleUttak
            .filter((u) => u.kontoType !== undefined && kontoTyper.includes(u.kontoType))
            .filter((u) => forelder === undefined || u.forelder === forelder)
            .reduce((sum, u) => sum + u.dager, 0);
};

describe('kvoteBeregning – egenskaper', () => {
    it('summerDagerIPerioder teller én dag per virkedag med fullt uttak, på riktig konto', () => {
        fc.assert(
            fc.property(scenarioArb(true), ({ situasjon, plan }) => {
                const { familiesituasjon, kontoer } = situasjon;
                const forventet = fulltUttakModell(plan);
                const alleKontoTyper = kontoer.map((k) => k.konto);

                for (const konto of kontoer) {
                    expect(summerDagerIPerioder(plan, [konto], familiesituasjon, FAMILIEHENDELSEDATO)).toBe(
                        forventet([konto.konto]),
                    );
                }
                expect(summerDagerIPerioder(plan, kontoer, familiesituasjon, FAMILIEHENDELSEDATO)).toBe(
                    forventet(alleKontoTyper),
                );
                for (const forelder of ['MOR', 'FAR_MEDMOR'] as const) {
                    expect(summerDagerForForelder(plan, forelder, kontoer, familiesituasjon, FAMILIEHENDELSEDATO)).toBe(
                        forventet(alleKontoTyper, forelder),
                    );
                }
            }),
        );
    });

    it('tellDagerIUttaksPeriodene teller brukte dager for mor, far og fellesperioden ved fullt uttak', () => {
        fc.assert(
            fc.property(
                scenarioArb(true).filter(({ situasjon }) => situasjon.erDeltUttak),
                ({ situasjon, plan }) => {
                    const { familiesituasjon, kontoer } = situasjon;
                    const forventet = fulltUttakModell(plan);
                    const t = tellDagerIUttaksPeriodene(plan, familiesituasjon, tilKvote(kontoer), FAMILIEHENDELSEDATO);

                    expect(t.dagerBruktAvMor).toBe(forventet(['FORELDREPENGER_FØR_FØDSEL', 'MØDREKVOTE']));
                    expect(t.dagerBruktAvFar).toBe(forventet(['FEDREKVOTE']));
                    expect(t.dagerFellesBrukt).toBe(forventet(['FELLESPERIODE']));
                },
            ),
        );
    });

    it('summerDagerIPerioder avrunder bare én gang: å dele en norsk plan i to gir høyst én dag mer i sum', () => {
        fc.assert(
            fc.property(scenarioArb(), fc.nat(), ({ situasjon, plan }, delpunkt) => {
                const norskPlan = plan.filter((p) => p.annenPartEøs === undefined);
                const summer = (perioder: UttakPeriodeDto[]) =>
                    summerDagerIPerioder(perioder, situasjon.kontoer, situasjon.familiesituasjon, FAMILIEHENDELSEDATO);
                const i = norskPlan.length === 0 ? 0 : delpunkt % norskPlan.length;
                const differanse = summer(norskPlan) - summer(norskPlan.slice(0, i)) - summer(norskPlan.slice(i));

                expect(differanse === 0 || differanse === 1).toBe(true);
            }),
        );
    });

    it('summerDagerIPerioder begrenser EØS-dager til antall dager på kontoen', () => {
        fc.assert(
            fc.property(
                fc.integer({ min: 0, max: 100 }),
                fc.array(fc.integer({ min: 1, max: 300 }), { maxLength: 6 }),
                (dager, trekkdagerITideler) => {
                    const perioder: UttakPeriodeDto[] = trekkdagerITideler.map((tideler, i) => ({
                        fom: tilDato(i),
                        tom: tilDato(i),
                        annenPartEøs: { kontoType: 'FELLESPERIODE', trekkdager: tideler / 10 },
                    }));
                    const sumTideler = trekkdagerITideler.reduce((a, b) => a + b, 0);

                    expect(
                        summerDagerIPerioder(
                            perioder,
                            [{ konto: 'FELLESPERIODE', dager }],
                            'fødsel',
                            FAMILIEHENDELSEDATO,
                        ),
                    ).toBe(Math.min(Math.floor(sumTideler / 10), dager));
                },
            ),
        );
    });

    it('rekkefølgen på periodene påvirker ikke resultatet', () => {
        fc.assert(
            fc.property(scenarioArb(), ({ situasjon, plan, stokket }) => {
                const { familiesituasjon, kontoer, søkerRolle } = situasjon;
                const kvote = tilKvote(kontoer);
                const beregn = (perioder: UttakPeriodeDto[]) => ({
                    summert: summerDagerIPerioder(perioder, kontoer, familiesituasjon, FAMILIEHENDELSEDATO),
                    forelder: summerDagerForForelder(
                        perioder,
                        søkerRolle,
                        kontoer,
                        familiesituasjon,
                        FAMILIEHENDELSEDATO,
                    ),
                    telling: tellDagerIUttaksPeriodene(perioder, familiesituasjon, kvote, FAMILIEHENDELSEDATO),
                    kunEn: finnAntallDagerDerKunEnHarForeldrepenger(
                        perioder,
                        familiesituasjon,
                        kvote,
                        FAMILIEHENDELSEDATO,
                    ),
                    rader: finnDinPlanKvoteRader(perioder, søkerRolle, kontoer, familiesituasjon, FAMILIEHENDELSEDATO),
                });

                expect(beregn(stokket)).toEqual(beregn(plan));
            }),
        );
    });

    it('rekkefølgen på kontoene påvirker ikke resultatet', () => {
        fc.assert(
            fc.property(
                scenarioArb().chain((scenario) =>
                    stokketArb(scenario.situasjon.kontoer).map((stokketKontoer) => ({ ...scenario, stokketKontoer })),
                ),
                ({ situasjon, plan, stokketKontoer }) => {
                    const { familiesituasjon, søkerRolle } = situasjon;
                    const beregn = (kontoer: KontoDto[]) => ({
                        summert: summerDagerIPerioder(plan, kontoer, familiesituasjon, FAMILIEHENDELSEDATO),
                        telling: tellDagerIUttaksPeriodene(
                            plan,
                            familiesituasjon,
                            tilKvote(kontoer),
                            FAMILIEHENDELSEDATO,
                        ),
                        kunEn: finnAntallDagerDerKunEnHarForeldrepenger(
                            plan,
                            familiesituasjon,
                            tilKvote(kontoer),
                            FAMILIEHENDELSEDATO,
                        ),
                        rader: finnDinPlanKvoteRader(plan, søkerRolle, kontoer, familiesituasjon, FAMILIEHENDELSEDATO),
                    });

                    expect(beregn(stokketKontoer)).toEqual(beregn(situasjon.kontoer));
                },
            ),
        );
    });

    it('tellDagerIUttaksPeriodene: brukte og ubrukte dager summerer til kvoten, og negative ubrukte dager er overtrekk', () => {
        fc.assert(
            fc.property(
                scenarioArb().filter(({ situasjon }) => situasjon.erDeltUttak),
                ({ situasjon, plan }) => {
                    const { familiesituasjon, kontoer } = situasjon;
                    const t = tellDagerIUttaksPeriodene(plan, familiesituasjon, tilKvote(kontoer), FAMILIEHENDELSEDATO);
                    const førFødsel = dagerPåKonto(kontoer, 'FORELDREPENGER_FØR_FØDSEL') ?? 0;
                    const morsFørFødselSomTellerMed =
                        familiesituasjon === 'fødsel'
                            ? summerDagerIPerioder(
                                  plan,
                                  kontoer.filter((k) => k.konto === 'FORELDREPENGER_FØR_FØDSEL'),
                                  familiesituasjon,
                                  FAMILIEHENDELSEDATO,
                              )
                            : førFødsel;

                    expect(t.dagerBruktAvFar + t.ubrukteDagerFar).toBe(dagerPåKonto(kontoer, 'FEDREKVOTE'));
                    expect(t.dagerFellesBrukt + t.ubrukteDagerFelles).toBe(dagerPåKonto(kontoer, 'FELLESPERIODE'));
                    expect(t.dagerBruktAvMor + t.ubrukteDagerMor).toBe(
                        (dagerPåKonto(kontoer, 'MØDREKVOTE') ?? 0) + morsFørFødselSomTellerMed,
                    );

                    const ubrukte = [t.ubrukteDagerMor, t.ubrukteDagerFar, t.ubrukteDagerFelles];
                    const overtrekk = -ubrukte.filter((d) => d < 0).reduce((a, b) => a + b, 0);
                    expect(t.antallOvertrukketDager).toBe(overtrekk);
                    expect(t.antallOvertrukketDager).toBeGreaterThanOrEqual(0);
                    expect(t.antallUbrukteDager).toBe(ubrukte.reduce((a, b) => a + b, 0));
                },
            ),
        );
    });

    it('finnAntallDagerDerKunEnHarForeldrepenger: brukte + ubrukte − overtrukne dager er lik kvotene', () => {
        fc.assert(
            fc.property(
                scenarioArb().filter(({ situasjon }) => !situasjon.erDeltUttak),
                ({ situasjon, plan }) => {
                    const { familiesituasjon, kontoer } = situasjon;
                    const resultat = finnAntallDagerDerKunEnHarForeldrepenger(
                        plan,
                        familiesituasjon,
                        tilKvote(kontoer),
                        FAMILIEHENDELSEDATO,
                    );
                    const førFødsel = kontoer.find((k) => k.konto === 'FORELDREPENGER_FØR_FØDSEL');
                    const ubrukteFørFødselTellerIkke = familiesituasjon === 'fødsel' && førFødsel !== undefined;
                    const bruktFørFødsel = summerDagerIPerioder(
                        plan,
                        førFødsel ? [førFødsel] : [],
                        familiesituasjon,
                        FAMILIEHENDELSEDATO,
                    );
                    const kvoter = kontoer
                        .filter((k) => !ubrukteFørFødselTellerIkke || k.konto !== 'FORELDREPENGER_FØR_FØDSEL')
                        .reduce((sum, k) => sum + k.dager, 0);
                    const forventet =
                        kvoter + (ubrukteFørFødselTellerIkke ? Math.min(bruktFørFødsel, førFødsel.dager) : 0);

                    expect(resultat.antallUbrukteDager).toBeGreaterThanOrEqual(0);
                    expect(resultat.antallOvertrukketDager).toBeGreaterThanOrEqual(0);
                    expect(
                        resultat.antallBrukteDager + resultat.antallUbrukteDager - resultat.antallOvertrukketDager,
                    ).toBe(forventet);
                    expect(resultat.antallBrukteDager).toBe(
                        kontoer.reduce(
                            (sum, k) => sum + summerDagerIPerioder(plan, [k], familiesituasjon, FAMILIEHENDELSEDATO),
                            0,
                        ),
                    );
                },
            ),
        );
    });

    it('finnDinPlanKvoteRader: én rad per brukt konto i fast rekkefølge, med søkers egne trekkdager', () => {
        const rekkefølge: KontoTypeUttak[] = [
            'FORELDREPENGER_FØR_FØDSEL',
            'MØDREKVOTE',
            'FEDREKVOTE',
            'AKTIVITETSFRI_KVOTE',
            'FORELDREPENGER',
            'FELLESPERIODE',
        ];
        fc.assert(
            fc.property(scenarioArb(), ({ situasjon, plan }) => {
                const { familiesituasjon, kontoer, søkerRolle } = situasjon;
                const rader = finnDinPlanKvoteRader(plan, søkerRolle, kontoer, familiesituasjon, FAMILIEHENDELSEDATO);
                const søkersTrekkdager = (konto: KontoDto) => {
                    const tideler = plan
                        .filter(
                            (p) =>
                                p.søker?.forelder === søkerRolle &&
                                effektivKontoType(p.søker) === konto.konto &&
                                trekkerDagerModell(p.søker),
                        )
                        .reduce((sum, p) => sum + trekkTidelerModell(p, p.søker!, familiesituasjon), 0);
                    return Math.floor(tideler / 10);
                };
                const forventet = rekkefølge
                    .map((kontoType) => kontoer.find((k) => k.konto === kontoType))
                    .filter((konto): konto is KontoDto => konto !== undefined && konto.dager > 0)
                    .map((konto) => ({
                        kontoType: konto.konto,
                        bruktDager: søkersTrekkdager(konto),
                        tilgjengeligDager: konto.dager,
                    }))
                    .filter((rad) => rad.bruktDager > 0);

                expect(rader).toEqual(forventet);
            }),
        );
    });
});
