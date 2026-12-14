import { FpEllerEsRoutes } from 'appData/routes';
import { MemoryRouter } from 'react-router';

import preview from '../../../.storybook/preview';
import { FpEllerEsForside } from './FpEllerEsForside';

const meta = preview.meta({
    title: 'fpEllerEs/FpEllerEsForside',
    component: FpEllerEsForside,
});

export const Default = meta.story({
    render: () => {
        return (
            <MemoryRouter initialEntries={[FpEllerEsRoutes.SITUASJON]}>
                <FpEllerEsForside />
            </MemoryRouter>
        );
    },
});
