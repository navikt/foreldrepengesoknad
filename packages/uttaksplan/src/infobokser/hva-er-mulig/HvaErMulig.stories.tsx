import { ComponentProps } from 'react';
import { action } from 'storybook/actions';
import { ForeldreInfo } from 'types/ForeldreInfo';

import { BarnType } from '@navikt/fp-constants';
import { Barn } from '@navikt/fp-types';

import preview from '../../../.storybook/preview';
import { UttaksplanDataProvider } from '../../context/UttaksplanDataContext';
import { HvaErMulig } from './HvaErMulig';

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
    antallBarn: 1,
} satisfies Barn;

type StoryArgs = ComponentProps<typeof UttaksplanDataProvider> & ComponentProps<typeof HvaErMulig>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'HvaErMulig',
    component: HvaErMulig,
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
                <HvaErMulig erFarOgFar={erFarOgFar} loggExpansionCardOpen={loggExpansionCardOpen} />
            </UttaksplanDataProvider>
        );
    },
});

export const FødselMorOgFarBeggeHarRett = meta.story({
    args: {
        erEndringssøknad: false,
    },
});

export const FødselMorOgFarBeggeHarRettTvilling = meta.story({
    args: {
        barn: {
            type: BarnType.FØDT,
            fødselsdatoer: ['2022-01-01'],
            termindato: '2022-01-01',
            antallBarn: 2,
        },
        erEndringssøknad: false,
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

export const FødselMorOgMedmorBeggeHarRett = meta.story({
    args: {
        foreldreInfo: {
            ...DEFAULT_FORELDREINFO,
            søker: 'MOR',
            erMedmorDelAvSøknaden: true,
            navnPåForeldre: {
                mor: 'Olga',
                farMedmor: 'Hege',
            },
        },
        erEndringssøknad: false,
    },
});

export const FødselMorOgMedmorKunMorHarRett = meta.story({
    args: {
        foreldreInfo: {
            ...DEFAULT_FORELDREINFO,
            søker: 'MOR',
            erMedmorDelAvSøknaden: true,
            navnPåForeldre: {
                mor: 'Olga',
                farMedmor: 'Hege',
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
            søker: 'FAR_MEDMOR',
            erMedmorDelAvSøknaden: true,
            navnPåForeldre: {
                mor: 'Olga',
                farMedmor: 'Hege',
            },
            rettighetType: 'BARE_SØKER_RETT',
        },
        erEndringssøknad: false,
    },
});

// TODO (TOR) Usikker på korleis dette skal settast opp
export const FødselFarOgFarBeggeHarRett = meta.story({
    args: {
        erFarOgFar: true,
        foreldreInfo: {
            ...DEFAULT_FORELDREINFO,
            søker: 'MOR',
            erMedmorDelAvSøknaden: true,
            navnPåForeldre: {
                mor: 'Espen',
                farMedmor: 'Jan',
            },
        },
        erEndringssøknad: false,
    },
});

// TODO (TOR) Usikker på korleis dette skal settast opp
export const FødselFarOgFarKunFar1HarRett = meta.story({
    args: {
        erFarOgFar: true,
        foreldreInfo: {
            ...DEFAULT_FORELDREINFO,
            søker: 'MOR',
            erMedmorDelAvSøknaden: true,
            navnPåForeldre: {
                mor: 'Espen',
                farMedmor: 'Jan',
            },
            rettighetType: 'BARE_SØKER_RETT',
        },
        erEndringssøknad: false,
    },
});

/**
 * Modellerer den faktiske kombinasjonen fra produksjon: den innloggede søkeren
 * er far/medmor (`isFarEllerMedmor`), som alltid gir `søker: 'FAR_MEDMOR'` i
 * `UttaksplanSteg.tsx` uavhengig av `erFarOgFar`. Denne kombinasjonen skal
 * behandles likt som `FødselFarOgFarKunFar1HarRett` over (ingen mor-spesifikt
 * innhold), selv om `søker` her er `FAR_MEDMOR` i stedet for `MOR`.
 */
export const FødselFarOgFarKunEnAvDemHarRettSøkerErFarMedmor = meta.story({
    args: {
        erFarOgFar: true,
        foreldreInfo: {
            ...DEFAULT_FORELDREINFO,
            søker: 'FAR_MEDMOR',
            erMedmorDelAvSøknaden: true,
            navnPåForeldre: {
                mor: 'Espen',
                farMedmor: 'Jan',
            },
            rettighetType: 'BARE_SØKER_RETT',
        },
        erEndringssøknad: false,
    },
});

export const FødselAleneforsørgerMor = meta.story({
    args: {
        foreldreInfo: {
            ...DEFAULT_FORELDREINFO,
            rettighetType: 'ALENEOMSORG',
        },
        erEndringssøknad: false,
    },
});

export const FødselAleneforsørgerFar = meta.story({
    args: {
        foreldreInfo: {
            ...DEFAULT_FORELDREINFO,
            søker: 'FAR_MEDMOR',
            rettighetType: 'ALENEOMSORG',
        },
        erEndringssøknad: false,
    },
});

export const AdopsjonMorOgFarBeggeHarRett = meta.story({
    args: {
        barn: {
            type: BarnType.ADOPTERT_ANNET_BARN,
            fødselsdatoer: ['2022-01-01'],
            adopsjonsdato: '2022-01-01',
            antallBarn: 1,
        },
        erEndringssøknad: false,
    },
});

export const AdopsjonMorOgFarBeggeHarRettTvilling = meta.story({
    args: {
        barn: {
            type: BarnType.ADOPTERT_ANNET_BARN,
            fødselsdatoer: ['2022-01-01'],
            adopsjonsdato: '2022-01-01',
            antallBarn: 2,
        },
        erEndringssøknad: false,
    },
});
