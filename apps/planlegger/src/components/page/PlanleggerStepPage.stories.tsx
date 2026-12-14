import { PlanleggerRoutes } from 'appData/routes';
import { MemoryRouter } from 'react-router';

import preview from '../../../.storybook/preview';
import { PlanleggerStepPage } from './PlanleggerStepPage';

const meta = preview.meta({
    title: 'components/PlanleggerStepPage',
    component: PlanleggerStepPage,
    decorators: [
        (Story) => (
            <MemoryRouter>
                <Story />
            </MemoryRouter>
        ),
    ],
});

export const Default = meta.story({
    args: {
        steps: [
            { id: PlanleggerRoutes.FORDELING, isSelected: true, label: 'Fordeling' },
            { id: PlanleggerRoutes.HVEM_PLANLEGGER, isSelected: false, label: 'Hvem planlegger' },
        ],
        goToStep: () => {},
        children: <div>Steginnhold</div>,
    },
});
