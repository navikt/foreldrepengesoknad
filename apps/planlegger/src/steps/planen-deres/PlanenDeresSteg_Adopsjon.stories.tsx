import { Action, ContextDataType, PlanleggerDataContext } from 'appData/PlanleggerDataContext';
import { PlanleggerRoutes } from 'appData/routes';
import { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';
import { Arbeidssituasjon, Arbeidsstatus } from 'types/Arbeidssituasjon';
import { HvemPlanlegger, HvemPlanleggerType } from 'types/HvemPlanlegger';

import { FordelingPlanlegger, HvorLangPeriodePlanlegger, OmBarnetPlanlegger } from '@navikt/fp-types';
import {
    DELT_UTTAK_80_ADOPSJON,
    DELT_UTTAK_100_ADOPSJON,
    IKKE_DELT_UTTAK_80_ADOPSJON_MOR,
    IKKE_DELT_UTTAK_80_FARMEDMOR,
    IKKE_DELT_UTTAK_80_FARMEDMOR_MOR_UFØR,
    IKKE_DELT_UTTAK_80_FAR_OG_FAR_ADOPSJON,
    IKKE_DELT_UTTAK_100_ADOPSJON_MOR,
    IKKE_DELT_UTTAK_100_FARMEDMOR,
    IKKE_DELT_UTTAK_100_FARMEDMOR_MOR_UFØR,
    IKKE_DELT_UTTAK_100_FAR_OG_FAR_ADOPSJON,
} from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { PlanenDeresSteg } from './PlanenDeresSteg';

const MINSTERETTER = {
    farRundtFødsel: 0,
    toTette: 0,
};

type StoryArgs = {
    hvemPlanlegger: HvemPlanlegger;
    hvorLangPeriode: HvorLangPeriodePlanlegger;
    fordeling?: FordelingPlanlegger;
    omBarnet: OmBarnetPlanlegger;
    arbeidssituasjon: Arbeidssituasjon;
    gåTilNesteSide?: (action: Action) => void;
} & ComponentProps<typeof PlanenDeresSteg>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'steg/PlanenDeresSteg/Adopsjon',
    component: PlanenDeresSteg,
    render: ({
        gåTilNesteSide = action('button-click'),
        hvemPlanlegger,
        fordeling,
        hvorLangPeriode,
        omBarnet,
        arbeidssituasjon,
        stønadskvoter,
    }) => {
        return (
            <MemoryRouter initialEntries={[PlanleggerRoutes.PLANEN_DERES]}>
                <PlanleggerDataContext
                    onDispatch={gåTilNesteSide}
                    initialState={{
                        [ContextDataType.FORDELING]: fordeling,
                        [ContextDataType.HVOR_LANG_PERIODE]: hvorLangPeriode,
                        [ContextDataType.HVEM_PLANLEGGER]: hvemPlanlegger,
                        [ContextDataType.OM_BARNET]: omBarnet,
                        [ContextDataType.ARBEIDSSITUASJON]: arbeidssituasjon,
                    }}
                >
                    <PlanenDeresSteg stønadskvoter={stønadskvoter} />
                </PlanleggerDataContext>
            </MemoryRouter>
        );
    },
});

export const MorOgFarBeggeHarRett = meta.story({
    args: {
        hvemPlanlegger: {
            navnPåMor: 'Olga Utvikler',
            navnPåFar: 'Espen Utvikler',
            type: HvemPlanleggerType.MOR_OG_FAR,
        },
        omBarnet: {
            erFødsel: false,
            overtakelsesdato: '2024-07-08',
            fødselsdato: '2020-04-11',
            antallBarn: '1',
        },
        fordeling: {
            antallDagerSøker1: 0,
        },
        hvorLangPeriode: {
            dekningsgrad: '100',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: true,
        },
        stønadskvoter: {
            '100': {
                kontoer: DELT_UTTAK_100_ADOPSJON,
                minsteretter: MINSTERETTER,
            },
            '80': {
                kontoer: DELT_UTTAK_80_ADOPSJON,
                minsteretter: MINSTERETTER,
            },
        },
    },
});

export const MorOgFarKunMorHarRett = meta.story({
    args: {
        ...MorOgFarBeggeHarRett.input.args,
        fordeling: undefined,
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: false,
        },
        stønadskvoter: {
            '100': {
                kontoer: IKKE_DELT_UTTAK_100_ADOPSJON_MOR,
                minsteretter: MINSTERETTER,
            },
            '80': {
                kontoer: IKKE_DELT_UTTAK_80_ADOPSJON_MOR,
                minsteretter: MINSTERETTER,
            },
        },
    },
});

export const MorOgFarKunFarHarRettMorErUfør = meta.story({
    args: {
        ...MorOgFarBeggeHarRett.input.args,
        fordeling: undefined,
        arbeidssituasjon: {
            status: Arbeidsstatus.UFØR,
            jobberAnnenPart: true,
        },
        stønadskvoter: {
            '100': {
                kontoer: IKKE_DELT_UTTAK_100_FARMEDMOR_MOR_UFØR,
                minsteretter: MINSTERETTER,
            },
            '80': {
                kontoer: IKKE_DELT_UTTAK_80_FARMEDMOR_MOR_UFØR,
                minsteretter: MINSTERETTER,
            },
        },
    },
});

export const MorOgFarKunFarHarRettMorIngenAvDisse = meta.story({
    args: {
        ...MorOgFarBeggeHarRett.input.args,
        fordeling: undefined,
        arbeidssituasjon: {
            status: Arbeidsstatus.UFØR,
            jobberAnnenPart: true,
        },
        stønadskvoter: {
            '100': {
                kontoer: IKKE_DELT_UTTAK_100_FARMEDMOR,
                minsteretter: MINSTERETTER,
            },
            '80': {
                kontoer: IKKE_DELT_UTTAK_80_FARMEDMOR,
                minsteretter: MINSTERETTER,
            },
        },
    },
});

export const MorOgMedmorBeggeHarRett = meta.story({
    args: {
        ...MorOgFarBeggeHarRett.input.args,
        hvemPlanlegger: {
            navnPåMor: 'Olga Utvikler',
            navnPåMedmor: 'Helga Utvikler',
            type: HvemPlanleggerType.MOR_OG_MEDMOR,
        },
    },
});

export const MorOgMedmorKunMorHarRett = meta.story({
    args: {
        ...MorOgFarKunMorHarRett.input.args,
        hvemPlanlegger: {
            navnPåMor: 'Olga Utvikler',
            navnPåMedmor: 'Helga Utvikler',
            type: HvemPlanleggerType.MOR_OG_MEDMOR,
        },
    },
});

export const MorOgMedmorKunMedmorHarRettMorErUfør = meta.story({
    args: {
        ...MorOgFarKunFarHarRettMorErUfør.input.args,
        hvemPlanlegger: {
            navnPåMor: 'Olga Utvikler',
            navnPåMedmor: 'Helga Utvikler',
            type: HvemPlanleggerType.MOR_OG_MEDMOR,
        },
    },
});

export const MorOgMedmorKunMedmorHarRettMorIngenAvDisse = meta.story({
    args: {
        ...MorOgFarKunFarHarRettMorIngenAvDisse.input.args,
        hvemPlanlegger: {
            navnPåMor: 'Olga Utvikler',
            navnPåMedmor: 'Helga Utvikler',
            type: HvemPlanleggerType.MOR_OG_MEDMOR,
        },
    },
});

export const BareMorSøkerOgHarRett = meta.story({
    args: {
        ...MorOgFarBeggeHarRett.input.args,
        hvemPlanlegger: {
            type: HvemPlanleggerType.MOR,
        },
        fordeling: undefined,
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: undefined,
        },
        stønadskvoter: MorOgFarKunMorHarRett.input.args?.stønadskvoter,
    },
});

export const BareFarSøkerAleneOmOmsorg = meta.story({
    args: {
        ...MorOgFarBeggeHarRett.input.args,
        hvemPlanlegger: {
            type: HvemPlanleggerType.FAR,
        },
        fordeling: undefined,
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: undefined,
        },
        stønadskvoter: MorOgFarKunMorHarRett.input.args?.stønadskvoter,
    },
});

export const FarOgFarBeggeHarRett = meta.story({
    args: {
        ...MorOgFarBeggeHarRett.input.args,
        hvemPlanlegger: {
            navnPåFar: 'Espen Utvikler',
            navnPåMedfar: 'Anders Utvikler',
            type: HvemPlanleggerType.FAR_OG_FAR,
        },
    },
});

export const FarOgFarKunFarHarRett = meta.story({
    args: {
        ...FarOgFarBeggeHarRett.input.args,
        fordeling: undefined,
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: false,
        },
        stønadskvoter: {
            '80': {
                kontoer: IKKE_DELT_UTTAK_80_FAR_OG_FAR_ADOPSJON,
                minsteretter: MINSTERETTER,
            },
            '100': {
                kontoer: IKKE_DELT_UTTAK_100_FAR_OG_FAR_ADOPSJON,
                minsteretter: MINSTERETTER,
            },
        },
    },
});

export const FarOgFarKunMedfarHarRett = meta.story({
    args: {
        ...FarOgFarBeggeHarRett.input.args,
        fordeling: undefined,
        arbeidssituasjon: {
            status: Arbeidsstatus.INGEN,
            jobberAnnenPart: true,
        },
        stønadskvoter: {
            '80': {
                kontoer: IKKE_DELT_UTTAK_80_FARMEDMOR,
                minsteretter: MINSTERETTER,
            },
            '100': {
                kontoer: IKKE_DELT_UTTAK_100_FARMEDMOR,
                minsteretter: MINSTERETTER,
            },
        },
    },
});

export const MorOgMedmorKunMorHarRettOmsorgsovertakelseIHelgen = meta.story({
    args: {
        ...MorOgFarKunMorHarRett.input.args,
        hvemPlanlegger: {
            navnPåMor: 'Olga Utvikler',
            navnPåMedmor: 'Helga Utvikler',
            type: HvemPlanleggerType.MOR_OG_MEDMOR,
        },
        omBarnet: {
            erFødsel: false,
            overtakelsesdato: '2024-07-07',
            fødselsdato: '2020-04-11',
            antallBarn: '1',
        },
    },
});
