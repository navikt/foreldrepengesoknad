import { action } from 'storybook/actions';

import preview from '../../.storybook/preview';
import { UtenlandsoppholdPanel } from './UtenlandsoppholdPanel';

const meta = preview.meta({
    component: UtenlandsoppholdPanel,
    args: {
        saveOnNext: action('saveOnNext'),
        onAvsluttOgSlett: action('onAvsluttOgSlett'),
        goToPreviousStep: action('goToPreviousStep'),
        onStepChange: action('onStepChange'),
    },
    argTypes: {
        stønadstype: {
            options: ['Foreldrepenger', 'Engangsstønad', 'Svangerskapspenger'],
            control: { type: 'radio' },
        },
    },
});

export const Default = meta.story({
    args: {
        stepConfig: [
            {
                id: 'BARNET_PATH',
                label: 'Barnet',
                isSelected: false,
            },
            {
                id: 'BO_I_UTLANDET_PATH',
                label: 'Bo i utlandet',
                isSelected: true,
            },
        ],
        stønadstype: 'Engangsstønad',
    },
});
