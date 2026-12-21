import { renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import { BarnType } from '@navikt/fp-constants';
import { KontoBeregningDto, UttakDto, UttakPeriodeDto } from '@navikt/fp-types';

import { UttaksplanDataProvider } from '../context/UttaksplanDataContext';
import { ForeldreInfo } from '../types/ForeldreInfo';
import {
    filtrerBortUtsettelserOgAvslåttePerioderMenBeholdPleiepenger,
    finnDinPlanKvoteRader,
    summerDagerIPerioder,
    tellDagerIUttaksPeriodene,
} from './kvoteBeregning';
import { useUbrukteDagerPerKontoKunEnHarRett } from './kvoteOppsummeringUtils';

const FAMILIEHENDELSESDATO = '2024-04-01'; // Mandag

const KONTOER: KontoBeregningDto = {
    kontoer: [
        { konto: 'MØDREKVOTE', dager: 75 },
        { konto: 'FEDREKVOTE', dager: 75 },
        { konto: 'FELLESPERIODE', dager: 80 },
        { konto: 'FORELDREPENGER_FØR_FØDSEL', dager: 15 },
    ],
    minsteretter: { farRundtFødsel: 0, toTette: 0 },
    tillegg: { flerbarn: 0, prematur: 0 },
};

const lagMorsMødrekvotePeriode = (fom: string, tom: string, arbeidstidprosent?: number): UttakPeriodeDto => ({
    fom,
    tom,
    søker: {
        forelder: 'MOR',
        kontoType: 'MØDREKVOTE',
        flerbarnsdager: false,
        gradering: arbeidstidprosent ? { arbeidstidprosent, aktivitet: { type: 'ORDINÆRT_ARBEID' } } : undefined,
    },
});

describe('summerDagerIPerioder – mors gradering i 3v før / 6v etter familiehendelse', () => {
    it('skal trekke 30 fulle dager (6 uker) når mor jobbar 50 % heile seksvekersperioden etter fødsel', () => {
        const seksUkerEtterFødsel = lagMorsMødrekvotePeriode('2024-04-01', '2024-05-10', 50);

        const dager = summerDagerIPerioder([seksUkerEtterFødsel], KONTOER.kontoer, 'fødsel', FAMILIEHENDELSESDATO);

        expect(dager).toBe(30);
    });

    it('skal trekke 15 fulle dager (3 uker) når mor jobbar 50 % heile treukersperioden før fødsel på FORELDREPENGER_FØR_FØDSEL', () => {
        const treUkerFørFødsel: UttakPeriodeDto = {
            fom: '2024-03-11',
            tom: '2024-03-29',
            søker: {
                forelder: 'MOR',
                kontoType: 'FORELDREPENGER_FØR_FØDSEL',
                flerbarnsdager: false,
                gradering: { arbeidstidprosent: 50, aktivitet: { type: 'ORDINÆRT_ARBEID' } },
            },
        };

        const dager = summerDagerIPerioder([treUkerFørFødsel], KONTOER.kontoer, 'fødsel', FAMILIEHENDELSESDATO);

        expect(dager).toBe(15);
    });

    it('skal trekke gradert (halvparten av dagane) når mor jobbar 50 % utanfor vinduet', () => {
        // 4 uker (20 uttaksdager) startar etter 6 vekers-vinduet sluttar
        const utanforVindu = lagMorsMødrekvotePeriode('2024-05-13', '2024-06-07', 50);

        const dager = summerDagerIPerioder([utanforVindu], KONTOER.kontoer, 'fødsel', FAMILIEHENDELSESDATO);

        expect(dager).toBe(10);
    });

    it('skal splitte korrekt når perioden delvis overlappar vinduet', () => {
        // Periode startar 5 uker etter fødsel, varer i 4 uker (20 uttaksdager).
        // 5 uttaksdager fell innanfor 6v-vindauget, 15 utanfor.
        // Forventa: 5 fulle + 15 * 0.5 = 5 + 7.5 = 12.5 → floor = 12
        const delvisOverlapp = lagMorsMødrekvotePeriode('2024-05-06', '2024-05-31', 50);

        const dager = summerDagerIPerioder([delvisOverlapp], KONTOER.kontoer, 'fødsel', FAMILIEHENDELSESDATO);

        expect(dager).toBe(12);
    });

    it('skal IKKJE bruka spesialregel for adopsjon', () => {
        const seksUker = lagMorsMødrekvotePeriode('2024-04-01', '2024-05-10', 50);

        const dager = summerDagerIPerioder([seksUker], KONTOER.kontoer, 'adopsjon', FAMILIEHENDELSESDATO);

        expect(dager).toBe(15);
    });

    it('skal IKKJE bruka spesialregel for far/medmor sin gradering', () => {
        const farsPeriode: UttakPeriodeDto = {
            fom: '2024-04-01',
            tom: '2024-05-10',
            søker: {
                forelder: 'FAR_MEDMOR',
                kontoType: 'MØDREKVOTE',
                flerbarnsdager: false,
                gradering: { arbeidstidprosent: 50, aktivitet: { type: 'ORDINÆRT_ARBEID' } },
            },
        };

        const dager = summerDagerIPerioder([farsPeriode], KONTOER.kontoer, 'fødsel', FAMILIEHENDELSESDATO);

        expect(dager).toBe(15);
    });
});

describe('summerDagerIPerioder – summering av graderte dagar (ingen flyttalsfeil)', () => {
    const lagFellesperiodeEndag = (dato: string): UttakPeriodeDto => ({
        fom: dato,
        tom: dato,
        søker: {
            forelder: 'MOR',
            kontoType: 'FELLESPERIODE',
            flerbarnsdager: false,
            gradering: { arbeidstidprosent: 40, aktivitet: { type: 'ORDINÆRT_ARBEID' } },
        },
    });

    it('skal telje 6 dagar (ikkje 5) for ti graderte endagsperiodar à 0,6 dag', () => {
        // Kvar dag med 40 % arbeid trekkjer 0,6 dag. 10 × 0,6 = 6,0 dagar.
        // I flyttal blir summen 5,999999999999999, og ein naiv Math.floor på
        // summen ville (feilaktig) gitt 5 og late ein fellesperiodedag stå att.
        const enUkedagPerHverdag = [
            '2024-04-01',
            '2024-04-02',
            '2024-04-03',
            '2024-04-04',
            '2024-04-05',
            '2024-04-08',
            '2024-04-09',
            '2024-04-10',
            '2024-04-11',
            '2024-04-12',
        ];
        const perioder = enUkedagPerHverdag.map(lagFellesperiodeEndag);

        const dager = summerDagerIPerioder(perioder, KONTOER.kontoer, 'adopsjon', FAMILIEHENDELSESDATO);

        expect(dager).toBe(6);
    });
});

describe('useUbrukteDagerPerKontoKunEnHarRett – overtrekk når kun far/medmor har rett', () => {
    const FORELDRE_INFO: ForeldreInfo = {
        søker: 'FAR_MEDMOR',
        navnPåForeldre: { mor: 'Helga', farMedmor: 'Espen' },
        rettighetType: 'BARE_SØKER_RETT',
        erMedmorDelAvSøknaden: false,
    };

    const lagWrapper =
        (valgtStønadskvote: KontoBeregningDto, perioder: UttakPeriodeDto[], termindato = '2025-05-06') =>
        ({ children }: { children: React.ReactNode }) => (
            <UttaksplanDataProvider
                barn={{ type: BarnType.UFØDT, termindato, antallBarn: 1 }}
                foreldreInfo={FORELDRE_INFO}
                valgtStønadskvote={valgtStønadskvote}
                harAktivitetskravIPeriodeUtenUttak
                erPeriodeneTilAnnenPartLåst={false}
                perioder={perioder}
                erEndringssøknad={false}
            >
                {children}
            </UttaksplanDataProvider>
        );

    it('skal rekne ut overtrukketDagerAktivitetsfri når aktivitetsfri kvote er brukt opp og overtrukket', () => {
        const valgtStønadskvote: KontoBeregningDto = {
            kontoer: [{ konto: 'AKTIVITETSFRI_KVOTE', dager: 10 }],
            minsteretter: { farRundtFødsel: 0, toTette: 0 },
            tillegg: { flerbarn: 0, prematur: 0 },
        };
        const perioder: UttakPeriodeDto[] = [
            {
                fom: '2025-05-06',
                tom: '2025-06-13',
                søker: {
                    kontoType: 'FORELDREPENGER',
                    morsAktivitet: 'IKKE_OPPGITT',
                    flerbarnsdager: false,
                    forelder: 'FAR_MEDMOR',
                },
            },
        ];
        const brukteDager = summerDagerIPerioder(perioder, valgtStønadskvote.kontoer, 'termin', '2025-05-06');

        const { result } = renderHook(() => useUbrukteDagerPerKontoKunEnHarRett(), {
            wrapper: lagWrapper(valgtStønadskvote, perioder),
        });

        expect(result.current.ubrukteDagerAktivitetsfri).toBe(0);
        expect(result.current.overtrukketDagerAktivitetsfri).toBe(brukteDager - 10);
    });

    it('skal rekne ut overtrukketDagerMedAktivitetskrav når foreldrepengekvote (med aktivitetskrav) er overtrukket', () => {
        const valgtStønadskvote: KontoBeregningDto = {
            kontoer: [{ konto: 'FORELDREPENGER', dager: 10 }],
            minsteretter: { farRundtFødsel: 0, toTette: 0 },
            tillegg: { flerbarn: 0, prematur: 0 },
        };
        const perioder: UttakPeriodeDto[] = [
            {
                fom: '2025-05-06',
                tom: '2025-06-13',
                søker: {
                    kontoType: 'FORELDREPENGER',
                    morsAktivitet: 'ARBEID',
                    flerbarnsdager: false,
                    forelder: 'FAR_MEDMOR',
                },
            },
        ];
        const brukteDager = summerDagerIPerioder(perioder, valgtStønadskvote.kontoer, 'termin', '2025-05-06');

        const { result } = renderHook(() => useUbrukteDagerPerKontoKunEnHarRett(), {
            wrapper: lagWrapper(valgtStønadskvote, perioder),
        });

        expect(result.current.ubrukteDagerMedAktivitetskrav).toBe(0);
        expect(result.current.overtrukketDagerMedAktivitetskrav).toBe(brukteDager - 10);
    });

    it('skal ikkje vise overtrekk når det framleis er ubrukte dagar igjen på kontoen', () => {
        const valgtStønadskvote: KontoBeregningDto = {
            kontoer: [{ konto: 'AKTIVITETSFRI_KVOTE', dager: 50 }],
            minsteretter: { farRundtFødsel: 0, toTette: 0 },
            tillegg: { flerbarn: 0, prematur: 0 },
        };
        const perioder: UttakPeriodeDto[] = [
            {
                fom: '2025-05-06',
                tom: '2025-06-13',
                søker: {
                    kontoType: 'FORELDREPENGER',
                    morsAktivitet: 'IKKE_OPPGITT',
                    flerbarnsdager: false,
                    forelder: 'FAR_MEDMOR',
                },
            },
        ];
        const brukteDager = summerDagerIPerioder(perioder, valgtStønadskvote.kontoer, 'termin', '2025-05-06');

        const { result } = renderHook(() => useUbrukteDagerPerKontoKunEnHarRett(), {
            wrapper: lagWrapper(valgtStønadskvote, perioder),
        });

        expect(result.current.ubrukteDagerAktivitetsfri).toBe(50 - brukteDager);
        expect(result.current.overtrukketDagerAktivitetsfri).toBe(0);
    });

    it('skal ta med ubrukte "før fødsel"-dagar i overtrekksberekninga for aktivitetskrav-kontoen', () => {
        const valgtStønadskvote: KontoBeregningDto = {
            kontoer: [
                { konto: 'FORELDREPENGER', dager: 5 },
                { konto: 'FORELDREPENGER_FØR_FØDSEL', dager: 15 },
            ],
            minsteretter: { farRundtFødsel: 0, toTette: 0 },
            tillegg: { flerbarn: 0, prematur: 0 },
        };
        // Barnet er ikkje født enno (familiesituasjon 'termin'), så alle 15 dagane
        // på FORELDREPENGER_FØR_FØDSEL-kontoen er framleis ubrukte og skal leggjast
        // til den ordinære foreldrepengekontoen (5 + 15 = 20) før overtrekket blir rekna ut.
        const perioder: UttakPeriodeDto[] = [
            {
                fom: '2025-05-06',
                tom: '2025-06-13',
                søker: {
                    kontoType: 'FORELDREPENGER',
                    morsAktivitet: 'ARBEID',
                    flerbarnsdager: false,
                    forelder: 'FAR_MEDMOR',
                },
            },
        ];
        const brukteDager = summerDagerIPerioder(perioder, valgtStønadskvote.kontoer, 'termin', '2025-05-06');

        const { result } = renderHook(() => useUbrukteDagerPerKontoKunEnHarRett(), {
            wrapper: lagWrapper(valgtStønadskvote, perioder),
        });

        expect(result.current.ubrukteDagerMedAktivitetskrav).toBe(0);
        expect(result.current.overtrukketDagerMedAktivitetskrav).toBe(brukteDager - 20);
    });
});

describe('filtrerBortUtsettelserOgAvslåttePerioderMenBeholdPleiepenger', () => {
    const fratrekkForPleiepenger: NonNullable<UttakDto['resultat']> = {
        innvilget: false,
        trekkerDager: true,
        trekkerMinsterett: false,
        årsak: 'AVSLAG_FRATREKK_PLEIEPENGER',
    };

    it('skal beholde utsettelse med fratrekk for pleiepenger, men fjerne andre utsettelser', () => {
        const periode: UttakPeriodeDto = {
            fom: '2024-04-01',
            tom: '2024-04-12',
            søker: {
                forelder: 'MOR',
                kontoType: 'MØDREKVOTE',
                utsettelseÅrsak: 'BARN_INNLAGT',
                resultat: fratrekkForPleiepenger,
                flerbarnsdager: false,
            },
            annenPart: { forelder: 'FAR_MEDMOR', utsettelseÅrsak: 'ARBEID', flerbarnsdager: false },
        };

        expect(filtrerBortUtsettelserOgAvslåttePerioderMenBeholdPleiepenger(periode)).toEqual({
            ...periode,
            annenPart: undefined,
        });
    });

    it('skal beholde annen parts uttak og fjerne søkers utsettelse', () => {
        const periode: UttakPeriodeDto = {
            fom: '2024-04-01',
            tom: '2024-04-12',
            søker: { forelder: 'MOR', utsettelseÅrsak: 'ARBEID', flerbarnsdager: false },
            annenPart: { forelder: 'FAR_MEDMOR', kontoType: 'FEDREKVOTE', samtidigUttak: 100, flerbarnsdager: false },
        };

        expect(filtrerBortUtsettelserOgAvslåttePerioderMenBeholdPleiepenger(periode)).toEqual({
            ...periode,
            søker: undefined,
        });
    });
});

describe('tellDagerIUttaksPeriodene – mors aktivitet ikke oppgitt', () => {
    it('skal telle fellesperiode uten oppgitt aktivitet for mor som fellesperiode', () => {
        const periode: UttakPeriodeDto = {
            fom: '2024-08-19',
            tom: '2024-08-30',
            søker: {
                forelder: 'FAR_MEDMOR',
                kontoType: 'FELLESPERIODE',
                morsAktivitet: 'IKKE_OPPGITT',
                flerbarnsdager: false,
            },
        };

        const resultat = tellDagerIUttaksPeriodene([periode], 'fødsel', KONTOER, FAMILIEHENDELSESDATO);

        expect(resultat.dagerFellesBrukt).toBe(10);
    });
});

describe('finnDinPlanKvoteRader', () => {
    it('skal berre ta med rader for konti søkjaren faktisk har planlagt å bruke, i fast rekkefølgje', () => {
        const perioder: UttakPeriodeDto[] = [
            {
                fom: '2024-03-11',
                tom: '2024-03-29',
                søker: { forelder: 'MOR', kontoType: 'FORELDREPENGER_FØR_FØDSEL', flerbarnsdager: false },
            },
            {
                fom: '2024-04-01',
                tom: '2024-08-16',
                søker: { forelder: 'MOR', kontoType: 'MØDREKVOTE', flerbarnsdager: false },
            },
            {
                fom: '2024-08-19',
                tom: '2024-10-25',
                søker: { forelder: 'MOR', kontoType: 'FELLESPERIODE', flerbarnsdager: false },
            },
        ];

        const rader = finnDinPlanKvoteRader(perioder, 'MOR', KONTOER.kontoer, 'fødsel', FAMILIEHENDELSESDATO);

        expect(rader).toEqual([
            { kontoType: 'FORELDREPENGER_FØR_FØDSEL', bruktDager: 15, tilgjengeligDager: 15 },
            { kontoType: 'MØDREKVOTE', bruktDager: 100, tilgjengeligDager: 75 },
            { kontoType: 'FELLESPERIODE', bruktDager: 50, tilgjengeligDager: 80 },
        ]);
        // FEDREKVOTE finst på kontoen, men søkjar (mor) har ikkje planlagt noko der, og skal derfor ikkje vises.
        expect(rader.some((rad) => rad.kontoType === 'FEDREKVOTE')).toBe(false);
    });

    it('skal returnere rå dagtal (ikkje avrunda til uker) når søkjaren har planlagt mindre enn ei veke', () => {
        const toDagarFørFødsel: UttakPeriodeDto = {
            fom: '2024-03-28',
            tom: '2024-03-29',
            søker: { forelder: 'MOR', kontoType: 'FORELDREPENGER_FØR_FØDSEL', flerbarnsdager: false },
        };

        const rader = finnDinPlanKvoteRader([toDagarFørFødsel], 'MOR', KONTOER.kontoer, 'fødsel', FAMILIEHENDELSESDATO);

        expect(rader).toEqual([{ kontoType: 'FORELDREPENGER_FØR_FØDSEL', bruktDager: 2, tilgjengeligDager: 15 }]);
    });

    it('skal ikkje ta med periodar som tilhøyrer den andre forelderen', () => {
        const mødrekvotePeriodeTilMor = lagMorsMødrekvotePeriode('2024-04-01', '2024-05-10');
        const fedrekvotePeriodeTilFar: UttakPeriodeDto = {
            fom: '2024-05-13',
            tom: '2024-06-21',
            annenPart: { forelder: 'FAR_MEDMOR', kontoType: 'FEDREKVOTE', flerbarnsdager: false },
        };

        const rader = finnDinPlanKvoteRader(
            [mødrekvotePeriodeTilMor, fedrekvotePeriodeTilFar],
            'MOR',
            KONTOER.kontoer,
            'fødsel',
            FAMILIEHENDELSESDATO,
        );

        // Kun mor sin eigen mødrekvoteperiode skal telje med – far sin fedrekvoteperiode skal ignorerast
        // sjølv om han ligg i den same uttaksplanen (delt uttak).
        expect(rader).toEqual([{ kontoType: 'MØDREKVOTE', bruktDager: 30, tilgjengeligDager: 75 }]);
    });

    it('skal ikkje ta med ein konto dersom han ikkje finst i kontoDto-lista, eller har 0 dagar tilgjengeleg', () => {
        const periode = lagMorsMødrekvotePeriode('2024-04-01', '2024-05-10');
        const kontoerUtenMødrekvote = KONTOER.kontoer.filter((k) => k.konto !== 'MØDREKVOTE');

        const rader = finnDinPlanKvoteRader([periode], 'MOR', kontoerUtenMødrekvote, 'fødsel', FAMILIEHENDELSESDATO);

        expect(rader).toEqual([]);
    });
});

describe('tellDagerIUttaksPeriodene – EØS-perioder for annen part', () => {
    it('skal telje med annen part sine EØS-dagar på fellesperioden', () => {
        const perioder: UttakPeriodeDto[] = [
            {
                fom: '2024-06-03',
                tom: '2024-07-26',
                annenPartEøs: { kontoType: 'FELLESPERIODE', trekkdager: 40 },
            },
            {
                fom: '2024-07-29',
                tom: '2024-09-20',
                søker: { forelder: 'FAR_MEDMOR', kontoType: 'FELLESPERIODE', flerbarnsdager: false },
            },
        ];

        const resultat = tellDagerIUttaksPeriodene(perioder, 'fødsel', KONTOER, FAMILIEHENDELSESDATO);

        expect(resultat.dagerFellesBrukt).toBe(80);
        expect(resultat.ubrukteDagerFelles).toBe(0);
    });

    it('skal gi overtrekk når EØS-dagar og eigne dagar til saman går over kontoen', () => {
        const perioder: UttakPeriodeDto[] = [
            {
                fom: '2024-06-03',
                tom: '2024-07-26',
                annenPartEøs: { kontoType: 'FELLESPERIODE', trekkdager: 50 },
            },
            {
                fom: '2024-07-29',
                tom: '2024-09-20',
                søker: { forelder: 'FAR_MEDMOR', kontoType: 'FELLESPERIODE', flerbarnsdager: false },
            },
        ];

        const resultat = tellDagerIUttaksPeriodene(perioder, 'fødsel', KONTOER, FAMILIEHENDELSESDATO);

        expect(resultat.antallOvertrukketDager).toBe(10);
    });
});

describe('tellDagerIUttaksPeriodene – adopsjon, delt uttak', () => {
    const ADOPSJON_KONTOER: KontoBeregningDto = {
        ...KONTOER,
        kontoer: KONTOER.kontoer.filter((k) => k.konto !== 'FORELDREPENGER_FØR_FØDSEL'),
    };

    it('skal gi mor ubrukte dager på mødrekvoten selv om det ikke finnes konto for foreldrepenger før fødsel', () => {
        const perioder = [lagMorsMødrekvotePeriode('2024-04-01', '2024-05-10')];

        const resultat = tellDagerIUttaksPeriodene(perioder, 'adopsjon', ADOPSJON_KONTOER, FAMILIEHENDELSESDATO);

        expect(resultat.ubrukteDagerMor).toBe(45);
        expect(resultat.antallUbrukteDager).toBe(200);
    });

    it('skal gi overtrekk når mor bruker mer enn mødrekvoten', () => {
        const perioder = [lagMorsMødrekvotePeriode('2024-04-01', '2024-07-26')];

        const resultat = tellDagerIUttaksPeriodene(perioder, 'adopsjon', ADOPSJON_KONTOER, FAMILIEHENDELSESDATO);

        expect(resultat.ubrukteDagerMor).toBe(-10);
        expect(resultat.antallOvertrukketDager).toBe(10);
    });
});
