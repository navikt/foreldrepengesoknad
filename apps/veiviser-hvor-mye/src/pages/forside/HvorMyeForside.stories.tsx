import { HvorMyeRoutes } from 'appData/routes';
import { MemoryRouter } from 'react-router';

import preview from '../../../.storybook/preview';
import { HvorMyeForside } from './HvorMyeForside';

const meta = preview.meta({
    title: 'hvorMye/HvorMyeForside',
    component: HvorMyeForside,
});

export const Default = meta.story({
    render: () => {
        return (
            <MemoryRouter initialEntries={[HvorMyeRoutes.ARBEIDSSITUASJON]}>
                <HvorMyeForside />
            </MemoryRouter>
        );
    },
});
