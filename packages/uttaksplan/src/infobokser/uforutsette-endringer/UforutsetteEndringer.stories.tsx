import { ComponentProps } from 'react';
import { action } from 'storybook/actions';
import { ForeldreInfo } from 'types/ForeldreInfo';

import { BarnType } from '@navikt/fp-constants';
import { Barn } from '@navikt/fp-types';

import preview from '../../../.storybook/preview';
import { UttaksplanDataProvider } from '../../context/UttaksplanDataContext';
import { UforutsetteEndringer } from './UforutsetteEndringer';

const MINSTERETTER = {
    farRundtFødsel: 10,
    toTette: 0,
};

const DEFAULT_FORELDREINFO = {
    søker: 'MOR',
    navnPåForeldre: {
        mor: 'Olga',
        farMedmor: 'Espen',
    },
    rettighetType: 'BEGGE_RETT',
    erMedmorDelAvSøknaden: false,
    erIkkeSøkerSpesifisert: true,
} satisfies ForeldreInfo;

const DEFAULT_BARN_FØDSEL = {
    type: BarnType.FØDT,
    fødselsdatoer: ['2022-01-01'],
    termindato: '2022-01-01',
    fnr: ['12345678901'],
    antallBarn: 1,
} satisfies Barn;

type StoryArgs = ComponentProps<typeof UttaksplanDataProvider> & ComponentProps<typeof UforutsetteEndringer>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'UforutsetteEndringer',
    component: UforutsetteEndringer,
    args: {
        foreldreInfo: DEFAULT_FORELDREINFO,
        barn: DEFAULT_BARN_FØDSEL,
        erFarOgFar: false,
        perioder: [],
        erPeriodeneTilAnnenPartLåst: false,
        harAktivitetskravIPeriodeUtenUttak: false,
        aktiveArbeidsforhold: [],
        loggExpansionCardOpen: () => action('loggExpansionCardOpen'),
        valgtStønadskvote: {
            kontoer: [
                { konto: 'MØDREKVOTE', dager: 95 },
                { konto: 'FEDREKVOTE', dager: 95 },
                { konto: 'FELLESPERIODE', dager: 101 },
                { konto: 'FORELDREPENGER_FØR_FØDSEL', dager: 15 },
            ],
            minsteretter: MINSTERETTER,
        },
        children: <></>,
    },
    render: ({
        barn,
        foreldreInfo,
        erFarOgFar,
        loggExpansionCardOpen,
        perioder,
        harAktivitetskravIPeriodeUtenUttak,
        erPeriodeneTilAnnenPartLåst,
        aktiveArbeidsforhold,
        valgtStønadskvote,
        erEndringssøknad,
    }) => {
        return (
            <UttaksplanDataProvider
                barn={barn}
                foreldreInfo={foreldreInfo}
                valgtStønadskvote={valgtStønadskvote}
                harAktivitetskravIPeriodeUtenUttak={harAktivitetskravIPeriodeUtenUttak}
                perioder={perioder}
                erPeriodeneTilAnnenPartLåst={erPeriodeneTilAnnenPartLåst}
                aktiveArbeidsforhold={aktiveArbeidsforhold}
                erEndringssøknad={erEndringssøknad}
            >
                <UforutsetteEndringer erFarOgFar={erFarOgFar} loggExpansionCardOpen={loggExpansionCardOpen} />
            </UttaksplanDataProvider>
        );
    },
});

export const AdopsjonMorOgFarBeggeHarRett = meta.story({
    args: {
        barn: {
            type: BarnType.ADOPTERT_ANNET_BARN,
            fødselsdatoer: ['2022-01-01'],
            adopsjonsdato: '2022-01-01',
            fnr: ['12345678901'],
            antallBarn: 1,
        },
        erEndringssøknad: false,
    },
});

export const AdopsjonMorOgFarKunMorHarRett = meta.story({
    args: {
        ...AdopsjonMorOgFarBeggeHarRett.input.args,
        foreldreInfo: {
            ...DEFAULT_FORELDREINFO,
            rettighetType: 'BARE_SØKER_RETT',
        },
    },
});

export const FødselMorOgFarBeggeHarRett = meta.story({
    args: {
        erEndringssøknad: false,
    },
});

export const FødselMorOgFarPrematur = meta.story({
    args: {
        ...FødselMorOgFarBeggeHarRett.input.args,
        barn: {
            type: BarnType.FØDT,
            fødselsdatoer: ['2021-01-01'],
            termindato: '2021-03-01',
            fnr: ['12345678901'],
            antallBarn: 1,
        },
    },
});

export const FødselMorOgFarKunMorHarRett = meta.story({
    args: {
        foreldreInfo: {
            ...DEFAULT_FORELDREINFO,
            rettighetType: 'BARE_SØKER_RETT',
        },
        erEndringssøknad: false,
    },
});

export const FødselMorOgFarKunFarHarRett = meta.story({
    args: {
        foreldreInfo: {
            ...DEFAULT_FORELDREINFO,
            søker: 'FAR_MEDMOR',
            rettighetType: 'BARE_SØKER_RETT',
        },
        erEndringssøknad: false,
    },
});

export const FødselMorOgFarKunFarHarRettPrematur = meta.story({
    args: {
        ...FødselMorOgFarKunFarHarRett.input.args,
        barn: {
            type: BarnType.FØDT,
            fødselsdatoer: ['2021-01-01'],
            termindato: '2021-03-01',
            fnr: ['12345678901'],
            antallBarn: 1,
        },
    },
});

export const FødselMorOgMedmorBeggeHarRett = meta.story({
    args: {
        foreldreInfo: {
            ...DEFAULT_FORELDREINFO,
            erMedmorDelAvSøknaden: true,
            navnPåForeldre: {
                mor: 'Olga',
                farMedmor: 'Hanne',
            },
        },
        erEndringssøknad: false,
    },
});

export const FødselMorOgMedmorKunMorHarRett = meta.story({
    args: {
        foreldreInfo: {
            ...DEFAULT_FORELDREINFO,
            erMedmorDelAvSøknaden: true,
            navnPåForeldre: {
                mor: 'Olga',
                farMedmor: 'Hanne',
            },
            rettighetType: 'BARE_SØKER_RETT',
        },
        erEndringssøknad: false,
    },
});

export const FødselMorOgMedmorKunMedmorHarRett = meta.story({
    args: {
        foreldreInfo: {
            ...DEFAULT_FORELDREINFO,
            erMedmorDelAvSøknaden: true,
            navnPåForeldre: {
                mor: 'Olga',
                farMedmor: 'Hanne',
            },
            rettighetType: 'BARE_SØKER_RETT',
            søker: 'FAR_MEDMOR',
        },
        erEndringssøknad: false,
    },
});

export const FødselMorOgMedmorKunMedmorHarRettPrematur = meta.story({
    args: {
        ...FødselMorOgMedmorKunMedmorHarRett.input.args,
        barn: {
            type: BarnType.FØDT,
            fødselsdatoer: ['2021-01-01'],
            termindato: '2021-03-01',
            fnr: ['12345678901'],
            antallBarn: 1,
        },
    },
});

// TODO (TOR) Usikker på korleis dette skal settast opp
export const FødselFarOgFarBeggeHarRett = meta.story({
    args: {
        erFarOgFar: true,
        foreldreInfo: {
            ...DEFAULT_FORELDREINFO,
            erMedmorDelAvSøknaden: true,
            navnPåForeldre: {
                mor: 'Peder',
                farMedmor: 'Hans',
            },
            søker: 'FAR_MEDMOR',
        },
        erEndringssøknad: false,
    },
});

// TODO (TOR) Usikker på korleis dette skal settast opp
export const FødselFarOgFarKunFarHarRett = meta.story({
    args: {
        erFarOgFar: true,
        foreldreInfo: {
            ...DEFAULT_FORELDREINFO,
            erMedmorDelAvSøknaden: true,
            navnPåForeldre: {
                mor: 'Peder',
                farMedmor: 'Hans',
            },
            søker: 'FAR_MEDMOR',
            rettighetType: 'BARE_SØKER_RETT',
        },
        erEndringssøknad: false,
    },
});

// TODO (TOR) Usikker på korleis dette skal settast opp
export const FødselFarOgFarKunMedfarHarRett = meta.story({
    args: {
        erFarOgFar: true,
        foreldreInfo: {
            ...DEFAULT_FORELDREINFO,
            erMedmorDelAvSøknaden: true,
            navnPåForeldre: {
                mor: 'Peder',
                farMedmor: 'Hans',
            },
            søker: 'FAR_MEDMOR',
            rettighetType: 'BARE_SØKER_RETT',
        },
        erEndringssøknad: false,
    },
});

export const FødselMorAleneomsorg = meta.story({
    args: {
        foreldreInfo: {
            ...DEFAULT_FORELDREINFO,
            erMedmorDelAvSøknaden: false,
            navnPåForeldre: {
                mor: 'Olga',
                farMedmor: 'Hans',
            },
            søker: 'MOR',
            rettighetType: 'ALENEOMSORG',
        },
        erEndringssøknad: false,
    },
});

export const FødselFarAleneomsorg = meta.story({
    args: {
        foreldreInfo: {
            ...DEFAULT_FORELDREINFO,
            erMedmorDelAvSøknaden: false,
            navnPåForeldre: {
                mor: 'Olga',
                farMedmor: 'Hans',
            },
            søker: 'FAR_MEDMOR',
            rettighetType: 'ALENEOMSORG',
        },
        erEndringssøknad: false,
    },
});
