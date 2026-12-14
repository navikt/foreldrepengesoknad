import { ComponentProps } from 'react';

import { BarnType } from '@navikt/fp-constants';

import preview from '../../.storybook/preview';
import { UttaksplanDataProvider } from '../context/UttaksplanDataContext';
import { UttaksplanListe } from './UttaksplanListe';

const MINSTERETTER = {
    farRundtFødsel: 10,
    toTette: 0,
};

const meta = preview
    .type<{ args: ComponentProps<typeof UttaksplanListe> & ComponentProps<typeof UttaksplanDataProvider> }>()
    .meta({
        title: 'UttaksplanListe - Innsyn',
        component: UttaksplanListe,
        args: {
            children: null,
            isReadOnly: true,
        },
        render: (args) => {
            return (
                <UttaksplanDataProvider {...args} perioder={args.perioder ?? []}>
                    <UttaksplanListe isReadOnly={args.isReadOnly} />
                </UttaksplanDataProvider>
            );
        },
    });

export const MorAleneOmOmsorg = meta.story({
    name: 'Mor er alene om omsorg',
    args: {
        foreldreInfo: {
            rettighetType: 'ALENEOMSORG',
            søker: 'MOR',
            navnPåForeldre: {
                farMedmor: 'Annen forelder',
                mor: 'Iris',
            },
            erMedmorDelAvSøknaden: false,
        },
        barn: {
            type: BarnType.FØDT,
            fødselsdatoer: ['2025-09-30'],
            termindato: '2025-10-07',
            antallBarn: 1,
        },
        harAktivitetskravIPeriodeUtenUttak: false,
        perioder: [
            {
                fom: '2025-09-16',
                tom: '2025-09-29',
                søker: {
                    kontoType: 'FORELDREPENGER_FØR_FØDSEL',
                    resultat: {
                        innvilget: true,
                        trekkerMinsterett: true,
                        trekkerDager: true,
                        årsak: 'ANNET',
                    },
                    flerbarnsdager: false,
                    forelder: 'MOR',
                },
            },
            {
                fom: '2025-09-30',
                tom: '2026-01-19',
                søker: {
                    kontoType: 'FORELDREPENGER',
                    resultat: {
                        innvilget: true,
                        trekkerMinsterett: true,
                        trekkerDager: true,
                        årsak: 'ANNET',
                    },
                    flerbarnsdager: false,
                    forelder: 'MOR',
                },
            },
            {
                fom: '2026-02-24',
                tom: '2026-06-15',
                søker: {
                    kontoType: 'FORELDREPENGER',
                    resultat: {
                        innvilget: true,
                        trekkerMinsterett: true,
                        trekkerDager: true,
                        årsak: 'ANNET',
                    },
                    flerbarnsdager: false,
                    forelder: 'MOR',
                },
            },
        ],
        valgtStønadskvote: {
            kontoer: [
                { konto: 'FORELDREPENGER', dager: 200 },
                { konto: 'FORELDREPENGER_FØR_FØDSEL', dager: 15 },
            ],
            minsteretter: MINSTERETTER,
        },
        erPeriodeneTilAnnenPartLåst: false,
        erEndringssøknad: true,
    },
});

export const PrematurUker = meta.story({
    name: 'Mor har prematuruker',
    args: {
        foreldreInfo: {
            rettighetType: 'BEGGE_RETT',
            søker: 'MOR',
            navnPåForeldre: {
                farMedmor: 'Annen forelder',
                mor: 'Avansert',
            },
            erMedmorDelAvSøknaden: false,
        },
        barn: {
            type: BarnType.FØDT,
            fødselsdatoer: ['2025-08-13'],
            termindato: '2025-10-19',
            antallBarn: 1,
        },
        harAktivitetskravIPeriodeUtenUttak: false,
        perioder: [
            {
                fom: '2025-08-13',
                tom: '2025-10-10',
                søker: {
                    kontoType: 'FELLESPERIODE',
                    resultat: {
                        innvilget: false,
                        trekkerMinsterett: true,
                        trekkerDager: true,
                        årsak: 'AVSLAG_FRATREKK_PLEIEPENGER',
                    },
                    utsettelseÅrsak: 'BARN_INNLAGT',
                    flerbarnsdager: false,
                    forelder: 'MOR',
                },
            },
            {
                fom: '2025-10-11',
                tom: '2025-11-25',
                søker: {
                    kontoType: 'MØDREKVOTE',
                    resultat: {
                        innvilget: true,
                        trekkerMinsterett: true,
                        trekkerDager: true,
                        årsak: 'ANNET',
                    },
                    flerbarnsdager: false,
                    forelder: 'MOR',
                },
            },
        ],
        valgtStønadskvote: {
            kontoer: [
                { konto: 'MØDREKVOTE', dager: 95 },
                { konto: 'FEDREKVOTE', dager: 95 },
                { konto: 'FELLESPERIODE', dager: 101 },
                { konto: 'FORELDREPENGER_FØR_FØDSEL', dager: 15 },
            ],
            minsteretter: MINSTERETTER,
        },
        erEndringssøknad: true,
        erPeriodeneTilAnnenPartLåst: false,
    },
});

export const AvslåttePerioder = meta.story({
    name: 'Mor har avslåtte perioder',
    args: {
        foreldreInfo: {
            rettighetType: 'BEGGE_RETT',
            søker: 'MOR',
            navnPåForeldre: {
                farMedmor: 'Far',
                mor: 'Mor',
            },
            erMedmorDelAvSøknaden: true,
        },
        barn: {
            type: BarnType.FØDT,
            fødselsdatoer: ['2025-09-01'],
            termindato: '2025-09-01',
            antallBarn: 1,
        },
        harAktivitetskravIPeriodeUtenUttak: false,
        perioder: [
            {
                fom: '2025-09-01',
                tom: '2025-10-10',
                søker: {
                    kontoType: 'MØDREKVOTE',
                    resultat: {
                        innvilget: true,
                        trekkerMinsterett: false,
                        trekkerDager: true,
                        årsak: 'ANNET',
                    },
                    flerbarnsdager: false,
                    forelder: 'MOR',
                },
            },
            {
                fom: '2025-10-13',
                tom: '2025-11-21',
                søker: {
                    kontoType: 'FELLESPERIODE',
                    resultat: {
                        innvilget: false,
                        trekkerMinsterett: false,
                        trekkerDager: true,
                        årsak: 'AVSLAG_HULL_MELLOM_FORELDRENES_PERIODER',
                    },
                    flerbarnsdager: false,
                    forelder: 'MOR',
                },
            },
            {
                fom: '2025-11-24',
                tom: '2026-01-02',
                søker: {
                    kontoType: 'FELLESPERIODE',
                    resultat: {
                        innvilget: true,
                        trekkerMinsterett: false,
                        trekkerDager: true,
                        årsak: 'ANNET',
                    },
                    flerbarnsdager: false,
                    forelder: 'MOR',
                },
            },
        ],
        valgtStønadskvote: {
            kontoer: [
                { konto: 'MØDREKVOTE', dager: 75 },
                { konto: 'FEDREKVOTE', dager: 75 },
                { konto: 'FELLESPERIODE', dager: 80 },
                { konto: 'FORELDREPENGER_FØR_FØDSEL', dager: 15 },
            ],
            minsteretter: MINSTERETTER,
        },
        erEndringssøknad: true,
        erPeriodeneTilAnnenPartLåst: false,
    },
});
