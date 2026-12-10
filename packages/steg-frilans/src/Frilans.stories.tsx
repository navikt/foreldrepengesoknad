import { action } from 'storybook/actions';

import preview from '../.storybook/preview';
import { FrilansPanel } from './FrilansPanel';

const meta = preview.meta({
    component: FrilansPanel,
});

export const Default = meta.story({
    args: {
        saveOnNext: action('button-click'),
        onAvsluttOgSlett: action('button-click'),
        goToPreviousStep: action('button-click'),
        onStepChange: action('button-click'),
        stepConfig: [
            {
                id: 'BARNET_PATH',
                label: 'Barnet',
                isSelected: false,
            },
            {
                id: 'FRILANS',
                label: 'Arbeid som frilanser',
                isSelected: true,
            },
        ],
    },
});
