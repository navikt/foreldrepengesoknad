import type { EngangsstønadDto, EsPersonopplysningerDto_fpoversikt, ForsendelseStatus } from '@navikt/fp-types';
import { lagTypetHttp } from '@navikt/fp-utils-test/mock';

import { API_URLS } from '../src/app-data/queries.ts';
import type { EsMellomlagretData } from '../src/app-data/useEsMellomlagring.ts';

type EsApi = {
    personInfo: { GET: { response: EsPersonopplysningerDto_fpoversikt } };
    erOppdatert: { GET: { response: boolean } };
    mellomlagring: {
        GET: { response: EsMellomlagretData };
        POST: { request: EsMellomlagretData };
        DELETE: object;
    };
    status: { GET: { response: ForsendelseStatus } };
    sendSøknad: { POST: { request: EngangsstønadDto } };
    sendVedlegg: { POST: { response: string } };
};

export const mockHttp = lagTypetHttp<EsApi>(API_URLS);
