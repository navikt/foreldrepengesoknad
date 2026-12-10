import { MemoryRouter } from 'react-router';
import { saker } from 'storybookData/saker/saker';
import { tidslinjeHendelserFP } from 'storybookData/tidslinjeHendelser/tidslinjeHendelser.ts';

import preview from '../.storybook/preview';
import { lagHandlers } from '../mock/scenarioer.ts';
import { AppContainer } from './AppContainer';

const meta = preview.meta({
    title: 'AppContainer',
    component: AppContainer,

    render: () => {
        return (
            <MemoryRouter>
                <AppContainer />
            </MemoryRouter>
        );
    },

    beforeEach({ msw }) {
        msw.use(...lagHandlers({ saker, tidslinjePerSak: { '352011080': tidslinjeHendelserFP } }));
    },
});

export const Default = meta.story();
