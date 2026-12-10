import { action } from 'storybook/actions';

import preview from '../../.storybook/preview';
import { StepButtons } from './StepButtons';

const meta = preview.meta({
    component: StepButtons,
});

export const VisNeste = meta.story({
    args: {
        isNextButtonVisible: true,
        isSendButton: false,
        isDisabledAndLoading: false,
        goToPreviousStep: action('button-click'),
    },
});

export const SkjulNeste = meta.story({
    args: {
        ...VisNeste.input.args,
        isNextButtonVisible: false,
    },
});

export const SendSøknaden = meta.story({
    args: {
        ...VisNeste.input.args,
        isSendButton: true,
    },
});

export const IsDisabledAndLoading = meta.story({
    args: {
        ...VisNeste.input.args,
        isDisabledAndLoading: true,
    },
});
