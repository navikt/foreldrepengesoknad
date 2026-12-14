import { Action, ContextDataType, PlanleggerDataContext } from 'appData/PlanleggerDataContext';
import { PlanleggerRoutes } from 'appData/routes';
import { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';
import { Arbeidssituasjon, Arbeidsstatus } from 'types/Arbeidssituasjon';
import { HvemPlanlegger, HvemPlanleggerType } from 'types/HvemPlanlegger';
import { HvorMye } from 'types/HvorMye';

import { DEFAULT_SATSER } from '@navikt/fp-constants';

import preview from '../../../.storybook/preview';
import { HvorMyeSteg } from './HvorMyeSteg';

type StoryArgs = {
    hvorMye: HvorMye;
    hvemPlanlegger: HvemPlanlegger;
    arbeidssituasjon?: Arbeidssituasjon;
    gåTilNesteSide?: (action: Action) => void;
} & ComponentProps<typeof HvorMyeSteg>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'steg/HvorMyeSteg',
    component: HvorMyeSteg,
    render: ({
        hvorMye,
        hvemPlanlegger,
        arbeidssituasjon,
        gåTilNesteSide = action('button-click'),
        satser,
    }: StoryArgs) => {
        return (
            <MemoryRouter initialEntries={[PlanleggerRoutes.HVOR_MYE]}>
                <PlanleggerDataContext
                    initialState={{
                        [ContextDataType.HVOR_MYE]: hvorMye,
                        [ContextDataType.HVEM_PLANLEGGER]: hvemPlanlegger,
                        [ContextDataType.ARBEIDSSITUASJON]: arbeidssituasjon,
                    }}
                    onDispatch={gåTilNesteSide}
                >
                    <HvorMyeSteg satser={satser} />
                </PlanleggerDataContext>
            </MemoryRouter>
        );
    },
});

export const FlereForsørgere = meta.story({
    args: {
        hvemPlanlegger: {
            navnPåFar: 'Espen Utvikler',
            navnPåMor: 'Klara Utvikler',
            type: HvemPlanleggerType.MOR_OG_FAR,
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: true,
        },
        satser: DEFAULT_SATSER,
        hvorMye: {
            lønnSøker1: undefined,
            lønnSøker2: undefined,
        },
    },
});

export const FarOgFarKunFar2HarRett = meta.story({
    args: {
        hvemPlanlegger: {
            navnPåFar: 'Espen Utvikler',
            navnPåMedfar: 'Ola Utvikler',
            type: HvemPlanleggerType.FAR_OG_FAR,
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.INGEN,
            jobberAnnenPart: true,
        },
        satser: DEFAULT_SATSER,
        hvorMye: {
            lønnSøker1: undefined,
            lønnSøker2: undefined,
        },
    },
});

export const AleneforsørgerMor = meta.story({
    args: {
        hvemPlanlegger: {
            type: HvemPlanleggerType.MOR,
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
        },
        satser: DEFAULT_SATSER,
        hvorMye: {
            lønnSøker1: undefined,
        },
    },
});
