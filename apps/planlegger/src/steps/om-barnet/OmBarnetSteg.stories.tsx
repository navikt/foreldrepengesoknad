import { Action, ContextDataType, PlanleggerDataContext } from 'appData/PlanleggerDataContext';
import { PlanleggerRoutes } from 'appData/routes';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';
import { HvemPlanlegger, HvemPlanleggerType } from 'types/HvemPlanlegger';

import preview from '../../../.storybook/preview';
import { OmBarnetPlanleggerSteg } from './OmBarnetSteg';

type StoryArgs = {
    hvemPlanlegger: HvemPlanlegger;
    gåTilNesteSide?: (action: Action) => void;
};

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'steg/OmBarnetPlanleggerSteg',
    component: OmBarnetPlanleggerSteg,
    render: ({ hvemPlanlegger, gåTilNesteSide = action('button-click') }: StoryArgs) => {
        return (
            <MemoryRouter initialEntries={[PlanleggerRoutes.OM_BARNET]}>
                <PlanleggerDataContext
                    initialState={{
                        [ContextDataType.HVEM_PLANLEGGER]: hvemPlanlegger,
                    }}
                    onDispatch={gåTilNesteSide}
                >
                    <OmBarnetPlanleggerSteg />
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
    },
});

export const AleneforsørgerMor = meta.story({
    args: {
        hvemPlanlegger: {
            type: HvemPlanleggerType.MOR,
        },
    },
});

export const AleneforsørgerFar = meta.story({
    args: {
        hvemPlanlegger: {
            type: HvemPlanleggerType.FAR,
        },
    },
});
export const FlereForsørgereFarOgFar = meta.story({
    args: {
        hvemPlanlegger: {
            navnPåFar: 'Espen Utvikler',
            navnPåMedfar: 'Hugo Utvikler',
            type: HvemPlanleggerType.FAR_OG_FAR,
        },
    },
});

export const FlereForsørgereMorOgMor = meta.story({
    args: {
        hvemPlanlegger: {
            navnPåMor: 'Klara Utvikler',
            navnPåMedmor: 'Petra Utvikler',
            type: HvemPlanleggerType.MOR_OG_MEDMOR,
        },
    },
});
