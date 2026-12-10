import preview from '../../.storybook/preview';
import { SimpleErrorPage } from './SimpleErrorPage';

const meta = preview.meta({
    title: 'SimpleErrorPage',
    component: SimpleErrorPage,
});

export const Default = meta.story();
