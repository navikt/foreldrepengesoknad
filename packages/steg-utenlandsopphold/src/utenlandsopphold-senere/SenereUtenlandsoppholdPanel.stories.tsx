import { action } from 'storybook/actions';

import preview from '../../.storybook/preview';
import { SenereUtenlandsoppholdPanel } from './SenereUtenlandsoppholdPanel';

const meta = preview.meta({
    component: SenereUtenlandsoppholdPanel,
});

export const Default = meta.story({
    args: {
        saveOnNext: action('button-click'),
        onAvsluttOgSlett: action('button-click'),
        goToPreviousStep: action('button-click'),
        onStepChange: action('button-click'),
        saveOnPrevious: action('button-click'),
        senereUtenlandsopphold: [],
        stepConfig: [
            {
                id: 'UTENLANDSOPPHOLD_PATH',
                label: 'Utenlandsopphold',
                isSelected: false,
            },
            {
                id: 'SKAL_BO_I_UTLANDET_PATH',
                label: 'Skal bo i utlandet',
                isSelected: true,
            },
        ],
    },
});
