import type { KontoBeregningGrunnlagDto, KontoBeregningResultatDto } from '@navikt/fp-types';
import { lagTypetHttp } from '@navikt/fp-utils-test/mock';

import { API_URLS } from '../src/app-data/queries.ts';

type KontoApi = {
    konto: { POST: { request: KontoBeregningGrunnlagDto; response: KontoBeregningResultatDto } };
};

export const mockHttp = lagTypetHttp<KontoApi>(API_URLS);
