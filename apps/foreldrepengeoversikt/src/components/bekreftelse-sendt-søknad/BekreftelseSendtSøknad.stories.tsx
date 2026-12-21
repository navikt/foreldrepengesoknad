import { HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router';
import { endringFPSøknad, saker, sakerTidligFPSøknad, sakerVenterPåFpInntektsmelding } from 'storybookData/saker/saker';
import { søkerinfo, søkerinfoUtenArbeidsforhold } from 'storybookData/sokerinfo/sokerinfo';
import { uttaksplan, uttaksplanUtenPerioder } from 'storybookData/uttaksplan/uttaksplan';

import { Skjemanummer } from '@navikt/fp-constants';
import { TidslinjeHendelseDto_fpoversikt } from '@navikt/fp-types';
import { withQueryClient } from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { mockHttp } from '../../../mock/mockHttp.ts';
import { OversiktRoutes } from '../../routes/routes.ts';
import { BekreftelseSendtSøknad } from './BekreftelseSendtSøknad';

const FP_SAKSNUMMER = '352011079';

const defaultHandlers = [
    mockHttp.get('søkerInfo', () => HttpResponse.json(søkerinfo)),
    mockHttp.get('saker', () => HttpResponse.json(saker)),
    mockHttp.post('uttaksplan', () => new HttpResponse(null, { status: 204 })),
];

const meta = preview.type<{ args: { saksnummer?: string } }>().meta({
    title: 'BekreftelseSendtSøknad',
    component: BekreftelseSendtSøknad,
    decorators: [withQueryClient],
    beforeEach({ msw }) {
        msw.use(...defaultHandlers);
    },
    render: ({ saksnummer, ...props }) => (
        <MemoryRouter initialEntries={[`/${OversiktRoutes.DIN_PLAN}/${saksnummer}`]}>
            <Routes>
                <Route
                    element={<BekreftelseSendtSøknad {...props} />}
                    path={`/${OversiktRoutes.DIN_PLAN}/:saksnummer`}
                />
            </Routes>
        </MemoryRouter>
    ),
});

export const ForForeldrepenger = meta.story({
    args: {
        saksnummer: FP_SAKSNUMMER,
        relevantNyTidslinjehendelse: {
            opprettet: new Date().toISOString(),
            aktørType: 'BRUKER',
            tidslinjeHendelseType: 'INNTEKTSMELDING',
            dokumenter: [
                {
                    dokumentId: '1',
                    journalpostId: '1',
                    tittel: 'Søknad',
                },
            ],
        } satisfies TidslinjeHendelseDto_fpoversikt,
        kontonummer: '1212224',
        ytelse: 'FORELDREPENGER',
        harMinstEttArbeidsforhold: true,
        manglendeVedlegg: [],
    },
});

export const ForForeldrepengerForTidligSøknad = meta.story({
    args: ForForeldrepenger.input.args,

    beforeEach({ msw }) {
        msw.use(
            mockHttp.get('søkerInfo', () => HttpResponse.json(søkerinfo)),
            mockHttp.get('saker', () => HttpResponse.json(sakerTidligFPSøknad)),
            mockHttp.post('uttaksplan', () => HttpResponse.json(uttaksplanUtenPerioder)),
        );
    },
});

export const ForForeldrepengerVenterPåInntektsmelding = meta.story({
    args: ForForeldrepenger.input.args,

    beforeEach({ msw }) {
        msw.use(
            mockHttp.get('søkerInfo', () => HttpResponse.json(søkerinfo)),
            mockHttp.get('saker', () => HttpResponse.json(sakerVenterPåFpInntektsmelding)),
            mockHttp.post('uttaksplan', () => HttpResponse.json(uttaksplanUtenPerioder)),
        );
    },
});

export const ForForeldrepengerEndringsøknad = meta.story({
    args: ForForeldrepenger.input.args,

    beforeEach({ msw }) {
        msw.use(
            mockHttp.get('søkerInfo', () => HttpResponse.json(søkerinfo)),
            mockHttp.get('saker', () => HttpResponse.json(endringFPSøknad)),
            mockHttp.post('uttaksplan', () => HttpResponse.json(uttaksplan)),
        );
    },
});

export const ForForeldrepengerNårEnIkkeHarArbeidsforhold = meta.story({
    args: {
        ...ForForeldrepenger.input.args,
        harMinstEttArbeidsforhold: false,
    },

    beforeEach({ msw }) {
        msw.use(
            mockHttp.get('søkerInfo', () => HttpResponse.json(søkerinfoUtenArbeidsforhold)),
            mockHttp.get('saker', () => HttpResponse.json(saker)),
        );
    },
});

export const ForForeldrepengerManglerDokumentasjon = meta.story({
    args: {
        ...ForForeldrepenger.input.args,
        manglendeVedlegg: [Skjemanummer.HV_ØVELSE, Skjemanummer.NAV_TILTAK],
    },
});

export const ForForeldrepengerUtenTidligsteBehandlingsdato = meta.story({
    args: {
        relevantNyTidslinjehendelse: {
            opprettet: new Date().toISOString(),
            aktørType: 'BRUKER',
            tidslinjeHendelseType: 'INNTEKTSMELDING',
            dokumenter: [
                {
                    dokumentId: '1',
                    journalpostId: '1',
                    tittel: 'Søknad',
                },
            ],
        } satisfies TidslinjeHendelseDto_fpoversikt,
        kontonummer: '1212224',
        ytelse: 'FORELDREPENGER',
        harMinstEttArbeidsforhold: true,
        manglendeVedlegg: [],
    },
});

export const ForEngangsstønad = meta.story({
    args: {
        relevantNyTidslinjehendelse: {
            opprettet: new Date().toISOString(),
            aktørType: 'BRUKER',
            tidslinjeHendelseType: 'INNTEKTSMELDING',
            dokumenter: [
                {
                    dokumentId: '1',
                    journalpostId: '1',
                    tittel: 'Søknad',
                },
            ],
        } satisfies TidslinjeHendelseDto_fpoversikt,
        kontonummer: '1212224',
        ytelse: 'ENGANGSSTØNAD',
        harMinstEttArbeidsforhold: true,
        manglendeVedlegg: [],
    },
});

export const ForEngangsstønadManglerDokumentasjon = meta.story({
    args: {
        ...ForEngangsstønad.input.args,
        manglendeVedlegg: [Skjemanummer.DEPRECATED_TERMINBEKREFTELSE, Skjemanummer.NAV_TILTAK],
    },
});

export const ForSvangerskapspenger = meta.story({
    args: {
        saksnummer: '308',
        relevantNyTidslinjehendelse: {
            opprettet: new Date().toISOString(),
            aktørType: 'BRUKER',
            tidslinjeHendelseType: 'INNTEKTSMELDING',
            dokumenter: [
                {
                    dokumentId: '1',
                    journalpostId: '1',
                    tittel: 'Søknad',
                },
            ],
        } satisfies TidslinjeHendelseDto_fpoversikt,
        kontonummer: '1212224',
        ytelse: 'SVANGERSKAPSPENGER',
        harMinstEttArbeidsforhold: true,
        manglendeVedlegg: [],
    },
});

export const ForSvangerskapspengerUtenArbeidsforhold = meta.story({
    args: {
        ...ForSvangerskapspenger.input.args,
        harMinstEttArbeidsforhold: false,
    },

    beforeEach({ msw }) {
        msw.use(
            mockHttp.get('søkerInfo', () => HttpResponse.json(søkerinfoUtenArbeidsforhold)),
            mockHttp.get('saker', () => HttpResponse.json(saker)),
        );
    },
});

export const ForSvangerskapspengerUtenTidligsteBehandlingsdato = meta.story({
    args: {
        saksnummer: '308',
        relevantNyTidslinjehendelse: {
            aktørType: 'BRUKER',
            tidslinjeHendelseType: 'INNTEKTSMELDING',
            opprettet: new Date().toISOString(),
            dokumenter: [
                {
                    dokumentId: '1',
                    journalpostId: '1',
                    tittel: 'Søknad',
                },
            ],
        } satisfies TidslinjeHendelseDto_fpoversikt,
        kontonummer: '1212224',
        ytelse: 'SVANGERSKAPSPENGER',
        harMinstEttArbeidsforhold: true,
        manglendeVedlegg: [],
    },
});

export const ForSvangerskapspengerManglerDokumentasjon = meta.story({
    args: {
        ...ForSvangerskapspenger.input.args,
        manglendeVedlegg: [Skjemanummer.DOK_UTDANNING_MOR, Skjemanummer.TERMINBEKREFTELSE],
    },
});
