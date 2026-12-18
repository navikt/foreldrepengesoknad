import { lagTypetHttp } from '@navikt/fp-utils-test/mock';

import { API_URLS, type PlanleggerApi } from '../src/api/planleggerApi.ts';

export const mockHttp = lagTypetHttp<PlanleggerApi>(API_URLS);
