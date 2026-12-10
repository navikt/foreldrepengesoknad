import { action } from 'storybook/actions';

import preview from '../../.storybook/preview';
import { RegisterdataUtdatert } from './RegisterdataUtdatert';

const meta = preview.meta({
    title: 'pages/RegisterdataUtdatert',
    component: RegisterdataUtdatert,
    args: {
        slettMellomlagringOgLastSidePåNytt: action('button-click'),
    },
});

export const Svangerskapspenger = meta.story({
    args: {
        appName: 'svangerskapspengesoknad',
    },
});
export const Foreldrepenger = meta.story({
    args: {
        appName: 'foreldrepengesoknad',
    },
});

export const Engangsstønad = meta.story({
    args: {
        appName: 'engangsstonad',
    },
});
