import { HttpResponse, http } from 'msw';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';
import { søkerinfo } from 'storybookData/sokerinfo/sokerinfo.ts';

import { withQueryClient } from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { API_URLS } from '../../api/queries.ts';
import { MinidialogSkjema } from './MinidialogSkjema';

const meta = preview.meta({
    title: 'MinidialogSkjema',
    component: MinidialogSkjema,
    decorators: [withQueryClient],
    render: (props) => {
        return (
            <MemoryRouter>
                <div style={{ backgroundColor: 'white', padding: '50px' }}>
                    <MinidialogSkjema {...props} />
                </div>
            </MemoryRouter>
        );
    },
});

export const SkalIkkeFeileOpplasting = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.lastOppFPVedlegg, () => new HttpResponse(null, { status: 200 })),
            http.get(API_URLS.søkerInfo, () => HttpResponse.json(søkerinfo)),
        );
    },

    args: {
        onSubmit: action('button-click'),
        ettersendelseErSendt: false,
        isSendingEttersendelse: false,
        minidialog: {
            opprettet: '2020-01-01',
            saksnummer: '1',
        },
        sakstype: 'FORELDREPENGER',
        ettersendelseError: undefined,
    },
});

export const SkalFeileOpplasting = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.lastOppFPVedlegg, () => new HttpResponse(null, { status: 400 })),
            http.get(API_URLS.søkerInfo, () => HttpResponse.json(søkerinfo)),
        );
    },

    args: SkalIkkeFeileOpplasting.input.args,
});

export const SkalViseFeilVedInnsending = meta.story({
    args: {
        ...SkalIkkeFeileOpplasting.input.args,
        ettersendelseError: 'Vi klarte ikke å sende inn informasjonen din.',
    },
});
