import { HttpResponse, type RequestHandler, http } from 'msw';
import { ingenSaker } from 'storybookData/saker/saker';

import { SvpPersonopplysningerDto_fpoversikt } from '@navikt/fp-types';
import { type MockScenario, mellomlagringHandlers } from '@navikt/fp-utils-test/mock';

import { ContextDataType } from '../src/app-data/SvpDataContext.tsx';
import { API_URLS } from '../src/app-data/queries.ts';
import { SøknadRoute } from '../src/app-data/routes.ts';
import { SvpMellomlagretData, VERSJON_MELLOMLAGRING } from '../src/app-data/useMellomlagreSøknad.ts';
import søkerinfoData from './data/sokerinfo.json' with { type: 'json' };
import { mockHttp } from './mockHttp.ts';

const søkerinfo = {
    ...søkerinfoData,
    kjønn: 'K',
    frilansoppdrag: [],
    selvstendigNæring: [],
} satisfies SvpPersonopplysningerDto_fpoversikt;
const søkerinfoUtenArbeidsforhold = {
    ...søkerinfo,
    arbeidsforhold: [],
} satisfies SvpPersonopplysningerDto_fpoversikt;

const startdata = {
    version: VERSJON_MELLOMLAGRING,
    søkerInfo: søkerinfo,
    [ContextDataType.APP_ROUTE]: SøknadRoute.BARNET,
    [ContextDataType.OM_BARNET]: {
        erBarnetFødt: true,
        fødselsdato: '2024-11-01',
        termindato: '2024-11-02',
    },
} satisfies SvpMellomlagretData;

const startdataUtenArbeidsforhold = {
    ...startdata,
    søkerInfo: søkerinfoUtenArbeidsforhold,
    [ContextDataType.APP_ROUTE]: SøknadRoute.ARBEIDSFORHOLD_OG_INNTEKT,
    [ContextDataType.UTENLANDSOPPHOLD]: {
        harBoddUtenforNorgeSiste12Mnd: false,
        skalBoUtenforNorgeNeste12Mnd: false,
    },
} satisfies SvpMellomlagretData;

const lagHandlers = (
    personopplysninger: SvpPersonopplysningerDto_fpoversikt,
    mellomlagretStartdata?: SvpMellomlagretData,
): RequestHandler[] => [
    mockHttp.get('søkerInfo', () => HttpResponse.json(personopplysninger)),
    mockHttp.get('saker', () => HttpResponse.json(ingenSaker)),
    mockHttp.get('erOppdatert', () => HttpResponse.json(true)),
    mockHttp.get('status', () => HttpResponse.json({ status: 'ENDELIG', saksnummer: '352011080' })),
    mockHttp.post('sendSøknad', () => new HttpResponse(null, { status: 200 })),
    ...mellomlagringHandlers(API_URLS.mellomlagring, mellomlagretStartdata),
    mockHttp.post('sendVedlegg', () => HttpResponse.json(crypto.randomUUID(), { status: 201 })),
    // Vedleggs-URL-en er parametrisert og står derfor utenfor SvpApi.
    http.delete(API_URLS.hentVedlegg(':uuid'), () => new HttpResponse(null, { status: 204 })),
    http.get(API_URLS.hentVedlegg(':uuid'), () => HttpResponse.arrayBuffer(new ArrayBuffer(0))),
];

export const scenarioer = {
    standard: {
        beskrivelse: 'Starter en ny søknad uten mellomlagrede data.',
        kjennetegn: 'Søknad om svangerskapspenger',
        handlers: lagHandlers(søkerinfo),
    },
    'fortsett-soknad': {
        beskrivelse: 'Fortsetter en søknad som allerede er mellomlagret.',
        kjennetegn: 'Er barnet født?',
        handlers: lagHandlers(søkerinfo, startdata),
    },
    'uten-arbeidsforhold': {
        beskrivelse: 'Fortsetter en søknad på steget om arbeidsforhold for en søker uten registrerte arbeidsforhold.',
        kjennetegn: 'Du er ikke registrert som ansatt i Arbeidsgiver- og arbeidstakerregisteret.',
        handlers: lagHandlers(søkerinfoUtenArbeidsforhold, startdataUtenArbeidsforhold),
    },
} satisfies Record<string, MockScenario>;
