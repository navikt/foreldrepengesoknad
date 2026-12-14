import preview from '../../../.storybook/preview';
import { CalendarLabel } from './CalendarLabel';

const meta = preview.meta({
    title: 'CalendarLabel',
    component: CalendarLabel,
});

export const GreenLabel = meta.story({
    args: {
        color: 'GREEN',
        children: 'green',
    },
});

export const BlueLabel = meta.story({
    args: {
        color: 'BLUE',
        children: 'blue',
    },
});

export const BlueOutlineLabel = meta.story({
    args: {
        color: 'BLUEOUTLINE',
        children: 'blue outline',
    },
});

export const BlueStripedLabel = meta.story({
    args: {
        color: 'BLUESTRIPED',
        children: 'blue striped',
    },
});

export const GreenOutlineLabel = meta.story({
    args: {
        color: 'GREENOUTLINE',
        children: 'green outline',
    },
});

export const GreenStripedLabel = meta.story({
    args: {
        color: 'GREENSTRIPED',
        children: 'green striped',
    },
});

export const LightBlueLabel = meta.story({
    args: {
        color: 'LIGHTBLUE',
        children: 'light blue',
    },
});

export const LightGreenLabel = meta.story({
    args: {
        color: 'LIGHTGREEN',
        children: 'light green',
    },
});

export const LightGreenBlueLabel = meta.story({
    args: {
        color: 'LIGHTGREENBLUE',
        children: 'light green blue',
    },
});

export const LightBlueGreenLabel = meta.story({
    args: {
        color: 'LIGHTBLUEGREEN',
        children: 'light blue green',
    },
});

export const BlackLabel = meta.story({
    args: {
        color: 'BLACK',
        children: 'black',
    },
});
export const DarkBlueLabelVisesIkke = meta.story({
    args: {
        color: 'DARKBLUE',
        children: 'mørkeblå',
    },
});
