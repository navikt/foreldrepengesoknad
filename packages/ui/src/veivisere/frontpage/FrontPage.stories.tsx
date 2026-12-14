import preview from '../../../.storybook/preview';
import { FrontPage } from './FrontPage';

const meta = preview.meta({
    title: 'components/FrontPage',
    component: FrontPage,
});

export const Default = meta.story({
    args: {
        children: <div>Steginnhold</div>,
        titleLabel: 'Dette er tittelen på veiviseren',
        minutesLabel: 'Ca 5 min',
        innholdLabel: 'Dette er innhold',
        goToNextDefaultStep: () => undefined,
    },
});
