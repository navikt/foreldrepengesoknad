import preview from '../../../.storybook/preview';
import { NoeGikkGalt } from './NoeGikkGalt';

const meta = preview.meta({
    title: 'NoeGikkGalt',
    component: NoeGikkGalt,
});

export const Default = meta.story({
    args: {
        children: <div>Noe gikk galt</div>,
    },
});
