import { PlanleggerDataContext } from 'appData/PlanleggerDataContext';
import { API_URLS } from 'appData/queries';
import { PlanleggerRoutes } from 'appData/routes';
import { HttpResponse, http } from 'msw';
import { ComponentProps, StrictMode } from 'react';
import { MemoryRouter, useLocation } from 'react-router';

import { KontoBeregningResultatDto } from '@navikt/fp-types';
import { ErrorBoundary } from '@navikt/fp-ui';
import { compressToUrl } from '@navikt/fp-utils';
import { withQueryClient } from '@navikt/fp-utils-test';

import preview from '../.storybook/preview';
import { PlanleggerDataFetcher, PlanleggerDataInit } from './Planlegger';

const STØNADSKVOTER = {
    '100': {
        kontoer: [
            {
                konto: 'MØDREKVOTE',
                dager: 75,
            },
            {
                konto: 'FEDREKVOTE',
                dager: 75,
            },
            {
                konto: 'FELLESPERIODE',
                dager: 80,
            },
            {
                konto: 'FORELDREPENGER_FØR_FØDSEL',
                dager: 15,
            },
        ],
        minsteretter: {
            farRundtFødsel: 0,
            toTette: 0,
        },
    },
    '80': {
        kontoer: [
            {
                konto: 'MØDREKVOTE',
                dager: 95,
            },
            {
                konto: 'FEDREKVOTE',
                dager: 95,
            },
            {
                konto: 'FELLESPERIODE',
                dager: 90,
            },
            {
                konto: 'FORELDREPENGER_FØR_FØDSEL',
                dager: 15,
            },
        ],
        minsteretter: {
            farRundtFødsel: 0,
            toTette: 0,
        },
    },
} satisfies KontoBeregningResultatDto;

const meta = preview.type<{ args: ComponentProps<typeof PlanleggerDataFetcher> }>().meta({
    title: 'PlanleggerDataFetcher',
    component: PlanleggerDataFetcher,
    decorators: [withQueryClient],

    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.konto, async ({ request }) => {
                const body = await request.json();
                const response = await fetch('https://fpgrunnlag.ekstern.dev.nav.no/fpgrunndata/api/konto', {
                    body: JSON.stringify(body),
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                });
                // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
                const json = await response.json();
                // eslint-disable-next-line @typescript-eslint/no-unsafe-argument
                return HttpResponse.json(json);
            }),
        );
    },

    render: () => {
        return (
            <StrictMode>
                <MemoryRouter>
                    <ErrorBoundary appName="planlegger" retryCallback={() => {}}>
                        <PlanleggerDataContext initialState={{}}>
                            <PlanleggerDataFetcher />
                        </PlanleggerDataContext>
                    </ErrorBoundary>
                </MemoryRouter>
            </StrictMode>
        );
    },
});

export const Default = meta.story({
    args: {},
});

export const DefaultMockaStønadskvoterOgSatser = meta.story({
    ...Default.input,

    beforeEach({ msw }) {
        msw.use(http.post(API_URLS.konto, () => HttpResponse.json(STØNADSKVOTER)));
    },
});

export const MedValidertKontoKall = meta.story({
    ...Default.input,

    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.konto, async ({ request }) => {
                const body = (await request.json()) as {
                    fødselsdato?: string;
                    termindato?: string;
                    omsorgsovertakelseDato?: string;
                };
                if (!body.fødselsdato && !body.termindato && !body.omsorgsovertakelseDato) {
                    return new HttpResponse(null, { status: 500 });
                }
                return HttpResponse.json(STØNADSKVOTER);
            }),
        );
    },
});

export const MedUgyldigLenke = meta.story({
    ...DefaultMockaStønadskvoterOgSatser.input,
    render: () => (
        <MemoryRouter
            initialEntries={[
                `${PlanleggerRoutes.PLANEN_DERES}?data=${compressToUrl(JSON.stringify({ UTTAKSPLAN: {} }))}`,
            ]}
        >
            <PlanleggerDataInit />
        </MemoryRouter>
    ),
});

export const MedLenkeUtenData = meta.story({
    ...DefaultMockaStønadskvoterOgSatser.input,
    render: () => (
        <MemoryRouter initialEntries={[PlanleggerRoutes.PLANEN_DERES]}>
            <PlanleggerDataInit />
        </MemoryRouter>
    ),
});

const GjeldendeLenke = () => <code data-testid="gjeldende-lenke">{useLocation().search}</code>;

export const MedGammelLenkeMedNavn = meta.story({
    ...DefaultMockaStønadskvoterOgSatser.input,
    render: () => (
        <MemoryRouter
            initialEntries={[
                `${PlanleggerRoutes.HVEM_PLANLEGGER}?data=${compressToUrl(
                    JSON.stringify({ HVEM_PLANLEGGER: { type: 'morOgFar', navnPåMor: 'Helga', navnPåFar: 'Espen' } }),
                )}`,
            ]}
        >
            <PlanleggerDataInit />
            <GjeldendeLenke />
        </MemoryRouter>
    ),
});

export const FarFarMockaStønadskvoterOgSatser = meta.story({
    ...Default.input,

    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '100': {
                        kontoer: [
                            {
                                konto: 'AKTIVITETSFRI_KVOTE',
                                dager: 75,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 0,
                            toTette: 0,
                        },
                    },
                    '80': {
                        kontoer: [
                            {
                                konto: 'AKTIVITETSFRI_KVOTE',
                                dager: 95,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 0,
                            toTette: 0,
                        },
                    },
                } satisfies KontoBeregningResultatDto),
            ),
        );
    },
});
