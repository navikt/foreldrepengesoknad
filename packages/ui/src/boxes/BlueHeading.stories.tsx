import preview from '../../.storybook/preview';
import { BlueHeading } from './BlueHeading';

const meta = preview.meta({
    title: 'components/BlueHeading',
    component: BlueHeading,
});

export const Default = meta.story({
    args: {
        children: <div>blue</div>,
    },
});
