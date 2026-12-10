import { HttpResponse, http } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router';
import { søkerinfo } from 'storybookData/sokerinfo/sokerinfo.ts';

import { withQueryClient } from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { API_URLS } from '../../api/queries.ts';
import { OversiktRoutes } from '../../routes/routes';
import { SakOppslag } from '../../types/SakOppslag';
import { EttersendingPage } from './EttersendingPage';

interface QueryParamAwareEttersendingPage {
    saker: SakOppslag;
    skjematypeQueryParamValue?: string;
}

const meta = preview.type<{ args: QueryParamAwareEttersendingPage }>().meta({
    title: 'EttersendingPage',
    component: EttersendingPage,
    decorators: [withQueryClient],
    render: (props) => {
        const { skjematypeQueryParamValue, ...rest } = props;
        const queryString = skjematypeQueryParamValue ? `?skjematype=${skjematypeQueryParamValue}` : '';
        return (
            <MemoryRouter initialEntries={[`/${OversiktRoutes.ETTERSEND}/1${queryString}`]}>
                <Routes>
                    <Route element={<EttersendingPage {...rest} />} path={`/${OversiktRoutes.ETTERSEND}/:saksnummer`} />
                </Routes>
            </MemoryRouter>
        );
    },
});

export const SkalIkkeFeileOpplasting = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.lastOppESVedlegg, () => {
                return new HttpResponse(JSON.stringify('test-uuid'), { status: 200 });
            }),
        );
    },

    args: {
        saker: {
            engangsstønad: [
                {
                    ytelse: 'ENGANGSSTØNAD',
                    saksnummer: '1',
                    sakAvsluttet: false,
                    gjelderAdopsjon: false,
                    familiehendelse: {
                        fødselsdato: '2020-01-01',
                        antallBarn: 1,
                    },
                    oppdatertTidspunkt: '2024-02-28T21:19:08.911',
                },
            ],
            foreldrepenger: [],
            svangerskapspenger: [],
        },
    },
});

export const SkalFeileOpplasting = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.lastOppESVedlegg, () => {
                return new HttpResponse(null, { status: 400 });
            }),
        );
    },

    args: SkalIkkeFeileOpplasting.input.args,
});

export const SkalSendeEttersending = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.lastOppESVedlegg, () => new HttpResponse(JSON.stringify('test-uuid'), { status: 200 })),
            http.get(API_URLS.søkerInfo, () => HttpResponse.json(søkerinfo)),
            http.post(API_URLS.ettersend, () => new HttpResponse(null, { status: 200 })),
        );
    },

    args: SkalIkkeFeileOpplasting.input.args,
});

export const SkalFeileInnsending = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.lastOppESVedlegg, () => new HttpResponse(JSON.stringify('test-uuid'), { status: 200 })),
            http.get(API_URLS.søkerInfo, () => HttpResponse.json(søkerinfo)),
            http.post(API_URLS.ettersend, () => new HttpResponse(null, { status: 400 })),
        );
    },

    args: SkalIkkeFeileOpplasting.input.args,
});
