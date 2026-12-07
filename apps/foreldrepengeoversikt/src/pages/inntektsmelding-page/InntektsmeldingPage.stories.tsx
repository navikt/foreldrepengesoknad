import { Meta, StoryObj } from '@storybook/react-vite';
import { HttpResponse, delay, http } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router';
import { enBortfaltNaturalytelse } from 'storybookData/inntektsmeldinger/enBortfaltNaturalytelse';
import { flereBortfalteNaturalytelser } from 'storybookData/inntektsmeldinger/flereBortfalteNaturalytelser';
import { medDelvisRefusjon } from 'storybookData/inntektsmeldinger/medDelvisRefusjon';
import { medRefusjon } from 'storybookData/inntektsmeldinger/medRefusjon';
import { medRefusjonsPerioder } from 'storybookData/inntektsmeldinger/medRefusjonsPerioder';
import { utenRefusjon } from 'storybookData/inntektsmeldinger/utenRefusjon';
import { saker } from 'storybookData/saker/saker';

import { withQueryClient } from '@navikt/fp-utils-test';

import { API_URLS } from '../../api/queries.ts';
import { OversiktRoutes } from '../../routes/routes';
import { InntektsmeldingPage } from './InntektsmeldingPage';

const meta = {
    title: 'Inntektsmelding',
    decorators: [withQueryClient],
    render: (args) => {
        return (
            <MemoryRouter
                initialEntries={[
                    `${OversiktRoutes.SAKSOVERSIKT}/${args.saksnummer}/${OversiktRoutes.INNTEKTSMELDING}/${args.journalpostId}`,
                ]}
            >
                <Routes>
                    <Route
                        element={<InntektsmeldingPage />}
                        path={`${OversiktRoutes.SAKSOVERSIKT}/:saksnummer/${OversiktRoutes.INNTEKTSMELDING}/:journalpostId`}
                    />
                </Routes>
            </MemoryRouter>
        );
    },
} satisfies Meta;
export default meta;

type Story = StoryObj<typeof meta>;

const HANDLERS = [http.get(API_URLS.saker, () => HttpResponse.json(saker))];

export const EnBortfaltNaturalytelse: Story = {
    beforeEach({ msw }) {
        msw.use(
            ...HANDLERS,
            http.get(API_URLS.inntektsmelding, () => HttpResponse.json(enBortfaltNaturalytelse)),
        );
    },
    args: {
        saksnummer: '352011079',
        journalpostId: '1017115920',
    },
};

export const FlereBortfalteNaturalytelser: Story = {
    beforeEach({ msw }) {
        msw.use(
            ...HANDLERS,
            http.get(API_URLS.inntektsmelding, () => HttpResponse.json(flereBortfalteNaturalytelser)),
        );
    },
    args: {
        saksnummer: '352011079',
        journalpostId: '1017115920',
    },
};

export const UtenRefusjon: Story = {
    beforeEach({ msw }) {
        msw.use(
            ...HANDLERS,
            http.get(API_URLS.inntektsmelding, () => HttpResponse.json(utenRefusjon)),
        );
    },
    args: {
        saksnummer: '352011079',
        journalpostId: '1017115920',
    },
};

export const DelvisRefusjon: Story = {
    beforeEach({ msw }) {
        msw.use(
            ...HANDLERS,
            http.get(API_URLS.inntektsmelding, () => HttpResponse.json(medDelvisRefusjon)),
        );
    },
    args: {
        saksnummer: '308',
        journalpostId: '1017115920',
    },
};

export const MedRefusjon: Story = {
    beforeEach({ msw }) {
        msw.use(
            ...HANDLERS,
            http.get(API_URLS.inntektsmelding, () => HttpResponse.json(medRefusjon)),
        );
    },
    args: {
        saksnummer: '352011079',
        journalpostId: '1017115920',
    },
};

export const Refusjonsperioder: Story = {
    beforeEach({ msw }) {
        msw.use(
            ...HANDLERS,
            http.get(API_URLS.inntektsmelding, () => HttpResponse.json(medRefusjonsPerioder)),
        );
    },
    args: {
        saksnummer: '352011079',
        journalpostId: '1017115920',
    },
};

export const LasterInntektsmelding: Story = {
    beforeEach({ msw }) {
        msw.use(
            ...HANDLERS,
            http.get(API_URLS.inntektsmelding, async () => {
                await delay('infinite');
                return HttpResponse.json([]);
            }),
        );
    },
    args: {
        saksnummer: '352011079',
        journalpostId: '1017115920',
    },
};

export const InntektsmeldingLastesTregt: Story = {
    beforeEach({ msw }) {
        msw.use(
            ...HANDLERS,
            http.get(API_URLS.inntektsmelding, async () => {
                await delay(500);
                return HttpResponse.json(utenRefusjon);
            }),
        );
    },
    args: {
        saksnummer: '352011079',
        journalpostId: '1017115920',
    },
};

export const FeilVedHentingAvInntektsmelding: Story = {
    beforeEach({ msw }) {
        msw.use(
            ...HANDLERS,
            http.get(API_URLS.inntektsmelding, () => new HttpResponse(null, { status: 500 })),
        );
    },
    args: {
        saksnummer: '352011079',
        journalpostId: '1017115920',
    },
};
