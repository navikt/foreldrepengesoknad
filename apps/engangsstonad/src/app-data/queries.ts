import { queryOptions } from '@tanstack/react-query';
import { type EsResponsePromise, esApi } from 'api/esApi';

import { ForsendelseStatus } from '@navikt/fp-types';

/**
Backend returnerer null for Optional.orElse(null), som JAX-RS oversetter til 204 No Content
*/
const jsonEllerNull = async <T>(responsePromise: EsResponsePromise<T>) => {
    const response = await responsePromise;
    return response.status === 204 ? null : response.json();
};

export const personOptions = () =>
    queryOptions({
        queryKey: ['PERSONINFO'],
        queryFn: () => esApi.get('personInfo').json(),
        staleTime: Infinity,
        refetchOnWindowFocus: 'always',
    });

export const mellomlagretInfoOptions = () =>
    queryOptions({
        queryKey: ['MELLOMLAGRET_INFO'],
        queryFn: () => jsonEllerNull(esApi.get('mellomlagring')),
        select: (data) => data ?? undefined,
        staleTime: Infinity,
        refetchOnWindowFocus: 'always',
    });

export const statusOptions = () =>
    queryOptions({
        queryKey: ['STATUS'],
        queryFn: async () => {
            const status = await esApi.get('status').json();
            if (status.saksnummer !== undefined) {
                const erOppdatert = await esApi.get('erOppdatert').json();
                if (erOppdatert) {
                    return status;
                }
                return { status: 'PENDING' } satisfies ForsendelseStatus;
            }

            return status;
        },
        staleTime: Infinity,
        refetchOnWindowFocus: 'always',
    });
