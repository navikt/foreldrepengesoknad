import { HttpResponse, http } from 'msw';
import { MemoryRouter } from 'react-router';

import { withQueryClient } from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { API_URLS } from '../../api/queries.ts';
import { Oppgaver } from './Oppgaver';

const meta = preview.meta({
    title: 'Oppgaver',
    component: Oppgaver,
    decorators: [withQueryClient],
    render: (props) => {
        return (
            <MemoryRouter>
                <Oppgaver {...props} />
            </MemoryRouter>
        );
    },
});

export const Default = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.get(API_URLS.minidialog, () =>
                HttpResponse.json([
                    {
                        saksnr: '352011079',
                        opprettet: '2023-02-09',
                    },
                ]),
            ),
        );
    },

    args: {
        saksnummer: '352011079',
    },
});

export const FeilIMinidialogApiKall = meta.story({
    beforeEach({ msw }) {
        msw.use(http.get(API_URLS.minidialog, () => new HttpResponse(null, { status: 400 })));
    },

    args: {
        saksnummer: '352011079',
    },
});
