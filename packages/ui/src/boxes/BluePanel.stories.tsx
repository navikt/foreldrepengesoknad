import preview from '../../.storybook/preview';
import { BluePanel } from './BluePanel';

const meta = preview.meta({
    title: 'components/BluePanel',
    component: BluePanel,
});

export const Default = meta.story({
    args: {
        isDarkBlue: false,
        children: <div>blue</div>,
    },
});

export const DarkBlueHeader = meta.story({
    args: {
        isDarkBlue: true,
        children: <div>dark blue</div>,
    },
});
