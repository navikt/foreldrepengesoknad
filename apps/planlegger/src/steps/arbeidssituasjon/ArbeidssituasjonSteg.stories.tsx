import { Action, ContextDataType, PlanleggerDataContext } from 'appData/PlanleggerDataContext';
import { PlanleggerRoutes } from 'appData/routes';
import { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';
import { HvemPlanlegger, HvemPlanleggerType } from 'types/HvemPlanlegger';

import { DEFAULT_SATSER } from '@navikt/fp-constants';

import preview from '../../../.storybook/preview';
import { ArbeidssituasjonSteg } from './ArbeidssituasjonSteg';

type StoryArgs = {
    hvemPlanlegger: HvemPlanlegger;
    gåTilNesteSide?: (action: Action) => void;
} & ComponentProps<typeof ArbeidssituasjonSteg>;

const customRenderer = ({ hvemPlanlegger, gåTilNesteSide = action('button-click'), satser }: StoryArgs) => {
    return (
        <MemoryRouter initialEntries={[PlanleggerRoutes.ARBEIDSSITUASJON]}>
            <PlanleggerDataContext
                initialState={{
                    [ContextDataType.OM_BARNET]: {
                        erFødsel: true,
                        erBarnetFødt: false,
                        antallBarn: '1',
                        termindato: '2024-01-01',
                    },
                    [ContextDataType.HVEM_PLANLEGGER]: hvemPlanlegger,
                }}
                onDispatch={gåTilNesteSide}
            >
                <ArbeidssituasjonSteg satser={satser} />
            </PlanleggerDataContext>
        </MemoryRouter>
    );
};

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'steg/ArbeidssituasjonSteg',
    component: ArbeidssituasjonSteg,
    render: customRenderer,
});

export const ArbeidssituasjonMorOgFar = meta.story({
    args: {
        hvemPlanlegger: {
            navnPåFar: 'Espen Utvikler',
            navnPåMor: 'Klara Utvikler',
            type: HvemPlanleggerType.MOR_OG_FAR,
        },
        satser: DEFAULT_SATSER,
    },
});

export const ArbeidssituasjonAleneforsørger = meta.story({
    args: {
        hvemPlanlegger: {
            type: HvemPlanleggerType.MOR,
        },
        satser: DEFAULT_SATSER,
    },
});

export const ArbeidssituasjonMorOgMedmorUtenNavn = meta.story({
    args: {
        hvemPlanlegger: {
            navnPåMor: 'Esther Utvikler',
            navnPåMedmor: undefined,
            type: HvemPlanleggerType.MOR_OG_MEDMOR,
        },
        satser: DEFAULT_SATSER,
    },
});

export const ArbeidssituasjonFarOgFar = meta.story({
    args: {
        hvemPlanlegger: {
            navnPåFar: 'Espen Utvikler',
            navnPåMedfar: 'Anders Utvikler',
            type: HvemPlanleggerType.FAR_OG_FAR,
        },
        satser: DEFAULT_SATSER,
    },
});
