import preview from '../../.storybook/preview';
import { Page } from './Page';

const meta = preview.meta({
    title: 'components/Page',
    component: Page,
});

export const Default = meta.story({
    args: {
        header: <div>Dette er header</div>,
        children: <div>Dette er children</div>,
    },
});

export const HarAvrundedeNedreHjørner = meta.story({
    args: {
        header: <div>Dette er header</div>,
        children: <div>Dette er children</div>,
    },
});
