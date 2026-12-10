import { TasklistStartIcon } from '@navikt/aksel-icons';

import preview from '../../.storybook/preview';
import { Infobox } from './Infobox';

const meta = preview.meta({
    title: 'components/Infobox',
    component: Infobox,
});

export const Default = meta.story({
    args: {
        header: <div>Dette er en header</div>,
        children: <div>Dette er et barn</div>,
        color: 'blue',
    },
});

export const GråttPanel = meta.story({
    args: {
        header: <div>Dette er en header</div>,
        children: <div>Dette er et barn</div>,
        color: 'gray',
    },
});

export const MedIkon = meta.story({
    args: {
        header: <div>Dette er en header</div>,
        children: <div>Dette er et barn</div>,
        icon: <TasklistStartIcon height={28} width={28} color="#236B7D" aria-hidden />,
        color: 'blue',
    },
});
export const UtenHeaderMedIkon = meta.story({
    args: {
        children: <div>Dette er et barn</div>,
        icon: <TasklistStartIcon height={28} width={28} color="#236B7D" aria-hidden />,
        color: 'blue',
    },
});

export const UtenHeaderUtenIkon = meta.story({
    args: {
        children: <div>Dette er et barn</div>,
        color: 'blue',
    },
});
