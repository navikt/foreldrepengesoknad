import { queryOptions } from '@tanstack/react-query';

import type { KontoBeregningGrunnlagDto } from '@navikt/fp-types';

import { hvorMyeApi } from '../api/hvorMyeApi.ts';

export const tilgjengeligeStønadskvoterOptions = (data: KontoBeregningGrunnlagDto) =>
    queryOptions({
        queryKey: ['TILGJENGELIGE_STONADSKVOTER', data],
        queryFn: () => hvorMyeApi.post('konto', data).json(),
        staleTime: Infinity,
    });
