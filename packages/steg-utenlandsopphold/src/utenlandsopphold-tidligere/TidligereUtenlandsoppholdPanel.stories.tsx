import { action } from 'storybook/actions';

import preview from '../../.storybook/preview';
import { TidligereUtenlandsoppholdPanel } from './TidligereUtenlandsoppholdPanel';

const meta = preview.meta({
    component: TidligereUtenlandsoppholdPanel,
});

export const Default = meta.story({
    args: {
        saveOnNext: action('button-click'),
        onAvsluttOgSlett: action('button-click'),
        goToPreviousStep: action('button-click'),
        onStepChange: action('button-click'),
        saveOnPrevious: action('button-click'),
        tidligereUtenlandsopphold: [],
        stepConfig: [
            {
                id: 'UTENLANDSOPPHOLD_PATH',
                label: 'Utenlandsopphold',
                isSelected: false,
            },
            {
                id: 'HAR_BODD_I_UTLANDET_PATH',
                label: 'Har bodd i utlandet',
                isSelected: true,
            },
        ],
    },
});
