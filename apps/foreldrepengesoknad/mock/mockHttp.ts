import { lagTypetHttp } from '@navikt/fp-utils-test/mock';

import { API_URLS, type FpApi } from '../src/api/fpApi.ts';

export const mockHttp = lagTypetHttp<FpApi>(API_URLS);
