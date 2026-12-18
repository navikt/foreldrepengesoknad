import { lagTypetHttp } from '@navikt/fp-utils-test/mock';

import { API_URLS, type EsApi } from '../src/api/esApi.ts';

export const mockHttp = lagTypetHttp<EsApi>(API_URLS);
