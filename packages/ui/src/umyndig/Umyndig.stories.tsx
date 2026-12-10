import preview from '../../.storybook/preview';
import { Umyndig } from './Umyndig';

const meta = preview.meta({
    component: Umyndig,
    render: (props) => {
        return <Umyndig {...props} />;
    },
});

export const UmyndigForeldrepenger = meta.story({
    args: {
        appName: 'foreldrepengesoknad',
    },
});

export const UmyndigEngangsstonad = meta.story({
    args: {
        appName: 'engangsstonad',
    },
});

export const UmyndigSvangerskapspenger = meta.story({
    args: {
        appName: 'svangerskapspengesoknad',
    },
});
