import { HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router';
import { dokumenter } from 'storybookData/dokumenter/dokumenter';

import { withQueryClient } from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { mockHttp } from '../../../mock/mockHttp.ts';
import { OversiktRoutes } from './../../routes/routes';
import { DokumenterPage } from './DokumenterPage';

const meta = preview.meta({
    title: 'DokumenterPage',
    component: DokumenterPage,
    decorators: [withQueryClient],
    render: () => {
        return (
            <MemoryRouter initialEntries={[`/${OversiktRoutes.DOKUMENTER}/1`]}>
                <Routes>
                    <Route element={<DokumenterPage />} path={`/${OversiktRoutes.DOKUMENTER}/:saksnummer`} />
                </Routes>
            </MemoryRouter>
        );
    },
});

export const Default = meta.story({
    beforeEach({ msw }) {
        msw.use(mockHttp.get('dokumenter', () => HttpResponse.json(dokumenter)));
    },
});
