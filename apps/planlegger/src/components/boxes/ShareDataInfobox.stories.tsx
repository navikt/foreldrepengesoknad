import preview from '../../../.storybook/preview';
import { ShareDataInfobox } from './ShareDataInfobox';

const meta = preview.meta({
    title: 'components/ShareDataInfobox',
    component: ShareDataInfobox,
});

export const Default = meta.story({
    args: {
        erAlenesøker: true,
    },
});
