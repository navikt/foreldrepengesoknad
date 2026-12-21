import { useQuery } from '@tanstack/react-query';
import { HttpResponse, delay } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router';
import { saker } from 'storybookData/saker/saker';
import { søkerinfo } from 'storybookData/sokerinfo/sokerinfo.ts';

import { TilbakekrevingUttalelseOppgave_fpoversikt } from '@navikt/fp-types';
import { withQueryClient } from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { mockHttp } from '../../../mock/mockHttp.ts';
import { hentSakerOptions } from '../../api/queries.ts';
import { OversiktRoutes } from './../../routes/routes';
import { MinidialogPage } from './MinidialogPage';

const MinidialogPageMedSaker = () => {
    const { data } = useQuery(hentSakerOptions());
    return data ? <MinidialogPage /> : null;
};

const meta = preview.meta({
    title: 'MinidialogPage',
    component: MinidialogPage,
    decorators: [withQueryClient],
    render: () => {
        return (
            <MemoryRouter initialEntries={[`/${OversiktRoutes.DIN_PLAN}/1/${OversiktRoutes.OPPGAVER}`]}>
                <Routes>
                    <Route
                        element={<MinidialogPageMedSaker />}
                        path={`/${OversiktRoutes.DIN_PLAN}/:saksnummer/${OversiktRoutes.OPPGAVER}`}
                    />
                </Routes>
            </MemoryRouter>
        );
    },
});

export const Default = meta.story({
    beforeEach({ msw }) {
        msw.use(
            mockHttp.get('minidialog', () => {
                return HttpResponse.json([
                    {
                        saksnummer: '1',
                        opprettet: '2023-02-09',
                    },
                ] satisfies TilbakekrevingUttalelseOppgave_fpoversikt[]);
            }),
            mockHttp.get('saker', () => HttpResponse.json(saker)),
            mockHttp.get('søkerInfo', () => HttpResponse.json(søkerinfo)),
            mockHttp.post('ettersend', () => new HttpResponse(null, { status: 200 })),
        );
    },
});

export const FeilVedHentingAvMinidialog = meta.story({
    beforeEach({ msw }) {
        let antallKall = 0;
        msw.use(
            mockHttp.get('minidialog', () => {
                antallKall++;
                if (antallKall === 1) {
                    return new HttpResponse(null, { status: 400 });
                }
                return HttpResponse.json([
                    {
                        saksnummer: '1',
                        opprettet: '2023-02-09',
                    },
                ] satisfies TilbakekrevingUttalelseOppgave_fpoversikt[]);
            }),
            mockHttp.get('saker', () => HttpResponse.json(saker)),
            mockHttp.get('søkerInfo', () => HttpResponse.json(søkerinfo)),
        );
    },
});

export const FeilVedBakgrunnshentingAvMinidialog = meta.story({
    beforeEach({ msw }) {
        let antallKall = 0;
        msw.use(
            mockHttp.get('minidialog', () => {
                antallKall++;
                if (antallKall > 1) {
                    return new HttpResponse(null, { status: 400 });
                }
                return HttpResponse.json([
                    {
                        saksnummer: '1',
                        opprettet: '2023-02-09',
                    },
                ] satisfies TilbakekrevingUttalelseOppgave_fpoversikt[]);
            }),
            mockHttp.get('saker', async () => {
                await delay(100);
                return HttpResponse.json(saker);
            }),
            mockHttp.get('søkerInfo', () => HttpResponse.json(søkerinfo)),
        );
    },
});
