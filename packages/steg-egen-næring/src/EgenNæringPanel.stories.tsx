import { action } from 'storybook/actions';

import preview from '../.storybook/preview';
import { EgenNæringPanel } from './EgenNæringPanel';

const meta = preview.meta({
    component: EgenNæringPanel,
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
                id: 'EGEN_NÆRING',
                label: 'Arbeid som selvstendig næringsdrivende',
                isSelected: true,
            },
        ],
        appOrigin: 'svangerskapspengesoknad',
    },
});
