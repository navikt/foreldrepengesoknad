import { HttpResponse, type RequestHandler, http } from 'msw';

import { EsPersonopplysningerDto_fpoversikt } from '@navikt/fp-types';
import { type MockScenario, mellomlagringHandlers } from '@navikt/fp-utils-test/mock';

import { ContextDataType } from '../src/app-data/EsDataContext.tsx';
import { Path } from '../src/app-data/paths.ts';
import { API_URLS } from '../src/app-data/queries.ts';
import { EsMellomlagretData, VERSJON_MELLOMLAGRING } from '../src/app-data/useEsMellomlagring.ts';
import { mockHttp } from './mockHttp.ts';

const personinfo = {
    fnr: '11111111111',
    navn: {
        fornavn: 'Henrikke',
        etternavn: 'Ibsen',
    },
    kjønn: 'K',
    fødselsdato: '1979-01-28',
} satisfies EsPersonopplysningerDto_fpoversikt;

const fortsettSøknad = {
    version: VERSJON_MELLOMLAGRING,
    personinfo,
    [ContextDataType.SØKERSITUASJON]: {
        situasjon: 'fødsel',
    },
    [ContextDataType.CURRENT_PATH]: Path.SØKERSITUASJON,
} satisfies EsMellomlagretData;

const lagHandlers = (startdata?: EsMellomlagretData): RequestHandler[] => [
    mockHttp.get('personInfo', () => HttpResponse.json(personinfo)),
    mockHttp.get('status', () => HttpResponse.json({ status: 'ENDELIG', saksnummer: '352011079' })),
    mockHttp.get('erOppdatert', () => HttpResponse.json(true)),
    ...mellomlagringHandlers(API_URLS.mellomlagring, startdata),
    mockHttp.post('sendSøknad', () => new HttpResponse(null, { status: 200 })),
    mockHttp.post('sendVedlegg', () => HttpResponse.json(crypto.randomUUID(), { status: 201 })),
    // Vedleggs-URL-en er parametrisert og står derfor utenfor EsApi.
    http.delete(API_URLS.hentVedlegg(':uuid'), () => new HttpResponse(null, { status: 204 })),
    http.get(API_URLS.hentVedlegg(':uuid'), () => HttpResponse.arrayBuffer(new ArrayBuffer(0))),
];

export const scenarioer = {
    standard: {
        beskrivelse: 'Starter en ny søknad.',
        kjennetegn: 'Søknad om engangsstønad',
        handlers: lagHandlers(),
    },
    'fortsett-soknad': {
        beskrivelse: 'Fortsetter en mellomlagret søknad.',
        kjennetegn: 'Hva gjelder for deg?',
        handlers: lagHandlers(fortsettSøknad),
    },
} satisfies Record<string, MockScenario>;
