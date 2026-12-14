import preview from '../../../.storybook/preview';
import { Step } from './Step';

const meta = preview.meta({
    title: 'step/Step',
    component: Step,
});

export const Default = meta.story({
    args: {
        steps: [
            { id: 'test', label: 'Om Barnet', isSelected: false },
            { id: 'test2', label: 'Annet', isSelected: true },
            { id: 'test3', label: 'Oppsummering', isSelected: false },
        ],
        children: <>Her er det noe kult innhold</>,
    },
});
