import { Action, ContextDataType, PlanleggerDataContext } from 'appData/PlanleggerDataContext';
import { PlanleggerRoutes } from 'appData/routes';
import { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';
import { Arbeidssituasjon, Arbeidsstatus } from 'types/Arbeidssituasjon';
import { HvemPlanlegger, HvemPlanleggerType } from 'types/HvemPlanlegger';

import { FordelingPlanlegger, HvorLangPeriodePlanlegger, OmBarnetPlanlegger } from '@navikt/fp-types';
import {
    ALENE_OM_OMSORG_80_FARMEDMOR,
    ALENE_OM_OMSORG_100_FARMEDMOR,
    DELT_UTTAK_80,
    DELT_UTTAK_100,
    IKKE_DELT_UTTAK_80_FARMEDMOR,
    IKKE_DELT_UTTAK_80_FARMEDMOR_MOR_UFØR,
    IKKE_DELT_UTTAK_80_MOR,
    IKKE_DELT_UTTAK_100_FARMEDMOR,
    IKKE_DELT_UTTAK_100_FARMEDMOR_MOR_UFØR,
    IKKE_DELT_UTTAK_100_MOR,
} from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { PlanenDeresSteg } from './PlanenDeresSteg';

const MINSTERETTER = {
    farRundtFødsel: 10,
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
    title: 'steg/PlanenDeresSteg/Fødsel',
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
            erFødsel: true,
            erBarnetFødt: false,
            termindato: '2024-07-01',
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
            '80': {
                kontoer: DELT_UTTAK_80,
                minsteretter: MINSTERETTER,
            },
            '100': {
                kontoer: DELT_UTTAK_100,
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
            '80': {
                kontoer: IKKE_DELT_UTTAK_80_MOR,
                minsteretter: MINSTERETTER,
            },
            '100': {
                kontoer: IKKE_DELT_UTTAK_100_MOR,
                minsteretter: MINSTERETTER,
            },
        },
    },
});

export const MorOgFarKunFarHarRettMorUfør = meta.story({
    args: {
        ...MorOgFarBeggeHarRett.input.args,
        fordeling: undefined,
        arbeidssituasjon: {
            status: Arbeidsstatus.UFØR,
            jobberAnnenPart: true,
        },
        stønadskvoter: {
            '80': {
                kontoer: IKKE_DELT_UTTAK_80_FARMEDMOR_MOR_UFØR,
                minsteretter: MINSTERETTER,
            },
            '100': {
                kontoer: IKKE_DELT_UTTAK_100_FARMEDMOR_MOR_UFØR,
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

export const MorOgMedmorKunMedmorHarRettMorUfør = meta.story({
    args: {
        ...MorOgFarKunFarHarRettMorUfør.input.args,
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
        stønadskvoter: {
            '80': {
                kontoer: ALENE_OM_OMSORG_80_FARMEDMOR,
                minsteretter: MINSTERETTER,
            },
            '100': {
                kontoer: ALENE_OM_OMSORG_100_FARMEDMOR,
                minsteretter: MINSTERETTER,
            },
        },
    },
});

export const FarOgFarBeggeHarRett = meta.story({
    args: {
        ...MorOgFarBeggeHarRett.input.args,
        fordeling: undefined,
        hvemPlanlegger: {
            navnPåFar: 'Espen Utvikler',
            navnPåMedfar: 'Anders Utvikler',
            type: HvemPlanleggerType.FAR_OG_FAR,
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

export const BarnetErFødtPlanleggerDagenEtterTermindato = meta.story({
    args: {
        ...MorOgFarBeggeHarRett.input.args,
        omBarnet: {
            erFødsel: true,
            erBarnetFødt: true,
            termindato: '2024-04-11',
            fødselsdato: '2024-04-12',
            antallBarn: '1',
        },
    },
});
