import { StrictMode } from 'react';
import { MemoryRouter } from 'react-router';

import preview from '../.storybook/preview';
import { AppContainer } from './AppContainer';

const meta = preview.meta({
    title: 'AppContainer',
    component: AppContainer,
    render: () => {
        return (
            <StrictMode>
                <MemoryRouter>
                    <AppContainer />
                </MemoryRouter>
            </StrictMode>
        );
    },
});

export const FpEllerEsVeiviser = meta.story();

export const FpEllerEsVeiviserMockaStønadskvoterOgSatser = meta.story();
