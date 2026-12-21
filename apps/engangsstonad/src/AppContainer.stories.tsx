import { ContextDataType } from 'appData/EsDataContext';
import { Path } from 'appData/paths';
import { VERSJON_MELLOMLAGRING } from 'appData/useEsMellomlagring';
import { HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router';

import { EsPersonopplysningerDto_fpoversikt } from '@navikt/fp-types';

import preview from '../.storybook/preview';
import { mockHttp } from '../mock/mockHttp.ts';
import { AppContainer } from './AppContainer';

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
    mockHttp.post('sendSøknad', () => new HttpResponse(null, { status: 200 })),
    mockHttp.post('mellomlagring', () => new HttpResponse(null, { status: 200 })),
    mockHttp.delete('mellomlagring', () => new HttpResponse(null, { status: 200 })),
    mockHttp.post('sendVedlegg', () => HttpResponse.json('uuid-test', { status: 200 })),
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
            mockHttp.get('personInfo', () => HttpResponse.json(DEFAULT_PERSONINFO)),
            mockHttp.get('mellomlagring', () => new HttpResponse(null, { status: 204 })),
        );
    },
});

export const MellomlagringFeiler = meta.story({
    beforeEach({ msw }) {
        msw.use(
            mockHttp.post('mellomlagring', () => new HttpResponse(null, { status: 500 })),
            ...HANDLERS,
            mockHttp.get('personInfo', () => HttpResponse.json(DEFAULT_PERSONINFO)),
            mockHttp.get('mellomlagring', () => new HttpResponse(null, { status: 204 })),
        );
    },
});

export const SøkerErKvinneMedMellomlagretData = meta.story({
    beforeEach({ msw }) {
        msw.use(
            ...HANDLERS,
            mockHttp.get('personInfo', () => HttpResponse.json(DEFAULT_PERSONINFO)),
            mockHttp.get('mellomlagring', () =>
                HttpResponse.json({
                    version: VERSJON_MELLOMLAGRING,
                    personinfo: DEFAULT_PERSONINFO,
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
            mockHttp.get('personInfo', () =>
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
            mockHttp.get('mellomlagring', () => new HttpResponse(null, { status: 204 })),
        );
    },
});
