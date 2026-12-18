import { queryOptions } from '@tanstack/react-query';
import { type SvpResponsePromise, svpApi } from 'api/svpApi';

import { ForsendelseStatus } from '@navikt/fp-types';

/**
Backend returnerer null for Optional.orElse(null), som JAX-RS oversetter til 204 No Content
*/
const jsonEllerNull = async <T>(responsePromise: SvpResponsePromise<T>) => {
    const response = await responsePromise;
    return response.status === 204 ? null : response.json();
};

export const sakerOptions = () =>
    queryOptions({
        queryKey: ['SAKER'],
        queryFn: () => svpApi.get('saker').json(),
        staleTime: Infinity,
        refetchOnWindowFocus: 'always',
    });

export const søkerinfoOptions = () =>
    queryOptions({
        queryKey: ['SØKERINFO'],
        queryFn: () => svpApi.get('søkerInfo', { timeout: 30_000 }).json(),
        staleTime: Infinity,
        refetchOnWindowFocus: 'always',
    });

export const mellomlagretInfoOptions = () =>
    queryOptions({
        queryKey: ['MELLOMLAGRET_INFO'],
        queryFn: () => jsonEllerNull(svpApi.get('mellomlagring')),
        select: (data) => data ?? undefined,
        staleTime: Infinity,
        refetchOnWindowFocus: 'always',
    });

export const statusOptions = () =>
    queryOptions({
        queryKey: ['STATUS'],
        queryFn: async () => {
            const status = await svpApi.get('status').json();
            if (status.saksnummer !== undefined) {
                const erOppdatert = await svpApi.get('erOppdatert').json();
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
