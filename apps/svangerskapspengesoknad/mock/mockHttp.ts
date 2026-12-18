import { lagTypetHttp } from '@navikt/fp-utils-test/mock';

import { API_URLS, type SvpApi } from '../src/api/svpApi.ts';

export const mockHttp = lagTypetHttp<SvpApi>(API_URLS);
