import { HttpResponse, RequestHandler, http } from 'msw';
import { dokumenter } from 'storybookData/dokumenter/dokumenter';
import { manglendeVedlegg } from 'storybookData/manglendeVedlegg/manglendeVedlegg';
import { miniDialog } from 'storybookData/miniDialog/miniDialog';
import { saker_ES_under_behandling, saker_SVP_innvilget, saker as standardSaker } from 'storybookData/saker/saker';
import { søkerinfo } from 'storybookData/sokerinfo/sokerinfo';
import { stønadskvoter1 } from 'storybookData/stønadskvoter/stønadskvoter1';
import {
    tidslinjeHendelserFP,
    tidslinjehendelser_ES_under_behandling,
    tidslinjehendelser_SVP_innvilget,
} from 'storybookData/tidslinjeHendelser/tidslinjeHendelser.ts';
import { uttaksplan } from 'storybookData/uttaksplan/uttaksplan';

import { Saker_fpoversikt, TidslinjeHendelseDto_fpoversikt } from '@navikt/fp-types';
import type { MockScenario } from '@navikt/fp-utils-test/mock';
import { notEmpty } from '@navikt/fp-validation';

import { API_URLS, urlPrefiks } from '../src/api/queries.ts';
import { mockHttp } from './mockHttp.ts';

const saksnummerFra = (request: Request) => new URL(request.url).searchParams.get('saksnummer') ?? '';

export const lagHandlers = ({
    saker,
    tidslinjePerSak,
}: {
    saker: Saker_fpoversikt;
    tidslinjePerSak: Record<string, TidslinjeHendelseDto_fpoversikt[]>;
}): RequestHandler[] => [
    mockHttp.get('søkerInfo', () => HttpResponse.json(søkerinfo)),
    mockHttp.get('saker', () => HttpResponse.json(saker)),
    mockHttp.get('minidialog', () => HttpResponse.json(miniDialog)),
    mockHttp.get('manglendeVedlegg', () => HttpResponse.json(manglendeVedlegg)),
    mockHttp.post('uttaksplan', () => HttpResponse.json(uttaksplan)),
    mockHttp.get('tidslinje', ({ request }) => HttpResponse.json(tidslinjePerSak[saksnummerFra(request)] ?? [])),
    mockHttp.get('dokumenter', ({ request }) =>
        HttpResponse.json(dokumenter.filter((dokument) => dokument.saksnummer === saksnummerFra(request))),
    ),
    mockHttp.get('inntektsmelding', () => HttpResponse.json([])),
    mockHttp.post('konto', () => HttpResponse.json(stønadskvoter1)),
    mockHttp.post('ettersend', () => new HttpResponse(null, { status: 200 })),
    mockHttp.post('lastOppFPVedlegg', () => HttpResponse.json(crypto.randomUUID(), { status: 201 })),
    mockHttp.post('lastOppESVedlegg', () => HttpResponse.json(crypto.randomUUID(), { status: 201 })),
    mockHttp.post('lastOppSVPVedlegg', () => HttpResponse.json(crypto.randomUUID(), { status: 201 })),
    // Dokument- og vedleggs-URL-ene er parametrisert og står derfor utenfor OversiktApi.
    http.get(`${urlPrefiks}/fpoversikt/api/dokument`, () => HttpResponse.arrayBuffer(new ArrayBuffer(0))),
    http.delete(`${API_URLS.lastOppFPVedlegg}/:id`, () => new HttpResponse(null, { status: 204 })),
    http.delete(`${API_URLS.lastOppESVedlegg}/:id`, () => new HttpResponse(null, { status: 204 })),
    http.delete(`${API_URLS.lastOppSVPVedlegg}/:id`, () => new HttpResponse(null, { status: 204 })),
];

const ingenSaker: Saker_fpoversikt = {
    foreldrepenger: [],
    engangsstønad: [],
    svangerskapspenger: [],
};

export const scenarioer = {
    standard: {
        beskrivelse: 'Viser en oversikt med foreldrepengesaker.',
        kjennetegn: 'Barn med termin 21.11.2024',
        handlers: lagHandlers({ saker: standardSaker, tidslinjePerSak: { '352011080': tidslinjeHendelserFP } }),
    },
    'ingen-saker': {
        beskrivelse: 'Viser oversikten uten saker.',
        kjennetegn: 'Du har ingen søknader om foreldrepenger, engangsstønad eller svangerskapspenger',
        handlers: lagHandlers({ saker: ingenSaker, tidslinjePerSak: {} }),
    },
    'engangsstonad-under-behandling': {
        beskrivelse: 'Viser en engangsstønadssak som er under behandling.',
        kjennetegn: 'Under behandling',
        handlers: lagHandlers({
            saker: saker_ES_under_behandling,
            tidslinjePerSak: {
                [notEmpty(saker_ES_under_behandling.engangsstønad[0]).saksnummer]:
                    tidslinjehendelser_ES_under_behandling,
            },
        }),
    },
    'svangerskapspenger-innvilget': {
        beskrivelse: 'Viser en innvilget sak om svangerskapspenger.',
        kjennetegn: 'Barn med termin 25.12.2025',
        handlers: lagHandlers({
            saker: saker_SVP_innvilget,
            tidslinjePerSak: {
                [notEmpty(saker_SVP_innvilget.svangerskapspenger[0]).saksnummer]: tidslinjehendelser_SVP_innvilget,
            },
        }),
    },
} satisfies Record<string, MockScenario>;
