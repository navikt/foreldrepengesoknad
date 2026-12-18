import { HttpResponse, delay } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router';
import { utenRefusjon } from 'storybookData/inntektsmeldinger/utenRefusjon';

import { withQueryClient } from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { mockHttp } from '../../../mock/mockHttp.ts';
import { OversiktRoutes } from '../../routes/routes';
import { InntektsmeldingOversiktPage } from './InntektsmeldingOversiktPage';

const SAKSNUMMER = '352011079';

const meta = preview.meta({
    title: 'InntektsmeldingOversikt',
    decorators: [withQueryClient],
    render: () => (
        <MemoryRouter
            initialEntries={[`${OversiktRoutes.SAKSOVERSIKT}/${SAKSNUMMER}/${OversiktRoutes.INNTEKTSMELDING}`]}
        >
            <Routes>
                <Route path={`${OversiktRoutes.SAKSOVERSIKT}/:saksnummer`}>
                    <Route index element={<div>Saksoversikt</div>} />
                    <Route path={OversiktRoutes.INNTEKTSMELDING} element={<InntektsmeldingOversiktPage />} />
                </Route>
            </Routes>
        </MemoryRouter>
    ),
});

export const MedInntektsmeldinger = meta.story({
    beforeEach({ msw }) {
        msw.use(mockHttp.get('inntektsmelding', () => HttpResponse.json(utenRefusjon)));
    },
});

export const Laster = meta.story({
    beforeEach({ msw }) {
        msw.use(
            mockHttp.get('inntektsmelding', async () => {
                await delay('infinite');
                return HttpResponse.json(utenRefusjon);
            }),
        );
    },
});

export const IngenAktiveInntektsmeldinger = meta.story({
    beforeEach({ msw }) {
        msw.use(mockHttp.get('inntektsmelding', () => HttpResponse.json([])));
    },
});
