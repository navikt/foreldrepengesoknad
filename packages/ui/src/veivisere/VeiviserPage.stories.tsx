import preview from '../../.storybook/preview';
import { VeiviserPage } from './VeiviserPage';

const meta = preview.meta({
    title: 'VeiviserPage',
    component: VeiviserPage,
});

export const Default = meta.story({
    args: {
        children: <div>Steginnhold</div>,
        label: 'Hvor mye kan jeg få i foreldrepenger?',
    },
});
