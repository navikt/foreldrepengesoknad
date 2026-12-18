import { lagTypetHttp } from '@navikt/fp-utils-test/mock';

import { API_URLS, type OversiktApi } from '../src/api/oversiktApi.ts';

export const mockHttp = lagTypetHttp<OversiktApi>(API_URLS);
