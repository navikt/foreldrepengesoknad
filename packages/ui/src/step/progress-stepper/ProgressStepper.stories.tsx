import preview from '../../../.storybook/preview';
import { ProgressStepper } from './ProgressStepper';

const meta = preview.meta({
    title: 'step/ProgressStepper',
    component: ProgressStepper,
});

export const Default = meta.story({
    args: {
        steps: [
            { id: '0', label: 'Steg 1', isSelected: false, href: '/steg-1' },
            { id: '1', label: 'Steg 2', isSelected: false, href: '/steg-2' },
            { id: '2', label: 'Steg 3', isSelected: true, href: '/steg-3' },
            { id: '3', label: 'Steg 4', isSelected: false, href: '/steg-4' },
            { id: '4', label: 'Steg 5', isSelected: false, href: '/steg-5' },
        ],
        onStepChange: undefined,
    },
});

export const WithInteractiveSteps = meta.story({
    args: {
        ...Default.input.args,
        onStepChange: () => undefined,
    },
});
