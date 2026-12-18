import { lagTypetHttp } from '@navikt/fp-utils-test/mock';

import { API_URLS, type HvorMyeApi } from '../src/api/hvorMyeApi.ts';

export const mockHttp = lagTypetHttp<HvorMyeApi>(API_URLS);
