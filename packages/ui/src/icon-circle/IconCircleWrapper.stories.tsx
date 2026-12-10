import { CalendarIcon } from '@navikt/aksel-icons';

import preview from '../../.storybook/preview';
import { IconCircleWrapper } from './IconCircleWrapper';

const meta = preview.meta({
    title: 'components/IconCircleWrapper',
    component: IconCircleWrapper,
});

export const GreenXlSizedIcon = meta.story({
    args: {
        children: <CalendarIcon width="24" height="25" aria-label="icon-label" />,
        color: 'green',
        size: 'xl',
    },
});

export const BlueMediumSizedIcon = meta.story({
    args: {
        children: <CalendarIcon width="24" height="25" aria-label="icon-label" />,
        color: 'blue',
        size: 'medium',
    },
});

export const GrayLargeSizedIcon = meta.story({
    args: {
        children: <CalendarIcon width="24" height="25" aria-label="icon-label" />,
        color: 'gray',
        size: 'large',
    },
});
