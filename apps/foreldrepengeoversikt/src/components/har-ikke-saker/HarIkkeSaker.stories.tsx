import { MemoryRouter } from 'react-router';

import preview from '../../../.storybook/preview';
import { HarIkkeSaker } from './HarIkkeSaker';

const meta = preview.meta({
    title: 'HarIkkeSaker',
    component: HarIkkeSaker,
    render: (props) => {
        return (
            <MemoryRouter>
                <HarIkkeSaker {...props} />
            </MemoryRouter>
        );
    },
});

export const Default = meta.story({
    args: {
        harOppdatertSak: false,
    },
});

export const HarOppdatertSak = meta.story({
    args: {
        harOppdatertSak: true,
    },
});
