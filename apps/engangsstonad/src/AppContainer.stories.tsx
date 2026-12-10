import { ContextDataType } from 'appData/EsDataContext';
import { Path } from 'appData/paths';
import { API_URLS } from 'appData/queries';
import { VERSJON_MELLOMLAGRING } from 'appData/useEsMellomlagring';
import { HttpResponse, http } from 'msw';
import { MemoryRouter } from 'react-router';

import { EsPersonopplysningerDto_fpoversikt } from '@navikt/fp-types';

import preview from '../.storybook/preview';
import { AppContainer } from './AppContainer';

const KVITTERING = {
    mottattDato: '2019-02-19T13:40:45.115',
    referanseId: '3959c880-83d2-4f01-b107-035fa7693758',
    leveranseStatus: 'PÅ_VENT',
    journalId: '439772941',
};

const DEFAULT_PERSONINFO = {
    fnr: '11111111111',
    navn: {
        fornavn: 'Henrikke',
        etternavn: 'Ibsen',
    },
    kjønn: 'K',
    fødselsdato: '1979-01-28',
} satisfies EsPersonopplysningerDto_fpoversikt;

const HANDLERS = [
    http.post(API_URLS.sendSøknad, () => HttpResponse.json(KVITTERING)),
    http.post(API_URLS.mellomlagring, () => new HttpResponse(null, { status: 200 })),
    http.delete(API_URLS.mellomlagring, () => new HttpResponse(null, { status: 200 })),
    http.post(API_URLS.sendVedlegg, () => new HttpResponse(null, { status: 200 })),
];

const meta = preview.meta({
    title: 'Applikasjon - Engangsstønad (AppContainer)',
    component: AppContainer,
    render: () => {
        return (
            <MemoryRouter>
                <AppContainer />
            </MemoryRouter>
        );
    },
});

export const SøkerErKvinne = meta.story({
    beforeEach({ msw }) {
        msw.use(
            ...HANDLERS,
            http.get(API_URLS.personInfo, () => HttpResponse.json(DEFAULT_PERSONINFO)),
            http.get(API_URLS.mellomlagring, () => new HttpResponse(null, { status: 204 })),
        );
    },
});

export const MellomlagringFeiler = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.mellomlagring, () => new HttpResponse(null, { status: 500 })),
            ...HANDLERS,
            http.get(API_URLS.personInfo, () => HttpResponse.json(DEFAULT_PERSONINFO)),
            http.get(API_URLS.mellomlagring, () => new HttpResponse(null, { status: 204 })),
        );
    },
});

export const SøkerErKvinneMedMellomlagretData = meta.story({
    beforeEach({ msw }) {
        msw.use(
            ...HANDLERS,
            http.get(API_URLS.personInfo, () => HttpResponse.json(DEFAULT_PERSONINFO)),
            http.get(API_URLS.mellomlagring, () =>
                HttpResponse.json({
                    version: VERSJON_MELLOMLAGRING,
                    locale: 'nb',
                    [ContextDataType.SØKERSITUASJON]: {
                        situasjon: 'fødsel',
                    },
                    [ContextDataType.CURRENT_PATH]: Path.SØKERSITUASJON,
                }),
            ),
        );
    },
});

export const SøkerErMann = meta.story({
    beforeEach({ msw }) {
        msw.use(
            ...HANDLERS,
            http.get(API_URLS.personInfo, () =>
                HttpResponse.json({
                    fnr: '1231111111',
                    navn: {
                        fornavn: 'Espen',
                        etternavn: 'Utvikler',
                    },
                    kjønn: 'M',
                    fødselsdato: '1979-01-28',
                }),
            ),
            http.get(API_URLS.mellomlagring, () => new HttpResponse(null, { status: 204 })),
        );
    },
});
