import ky, { type Options } from 'ky';

import type { KontoBeregningGrunnlagDto, KontoBeregningResultatDto } from '@navikt/fp-types';

const urlPrefiks = import.meta.env.BASE_URL;

export const API_URLS = {
    konto: `${urlPrefiks}/fpgrunndata/api/konto`,
} as const;

/**
 * Request- og responstyper per endepunkt. Brukes både av appen (hvorMyeApi) og av MSW-mockene (mockHttp).
 */
export type HvorMyeApi = {
    konto: { POST: { request: KontoBeregningGrunnlagDto; response: KontoBeregningResultatDto } };
};

type Metode = 'GET' | 'POST' | 'DELETE';
type NavnMed<M extends Metode> = {
    [N in keyof HvorMyeApi]: M extends keyof HvorMyeApi[N] ? N : never;
}[keyof HvorMyeApi];
type Endepunkt<N extends keyof HvorMyeApi, M extends Metode> = HvorMyeApi[N] extends Record<M, infer E> ? E : never;
type RequestBody<N extends keyof HvorMyeApi, M extends Metode> =
    Endepunkt<N, M> extends { request: infer R } ? R : never;
type ResponseBody<N extends keyof HvorMyeApi, M extends Metode> =
    Endepunkt<N, M> extends { response: infer R } ? R : undefined;

type KyOptions = Omit<Options, 'json' | 'body' | 'method'>;

// Skjuler kys generiske .json<J>(), slik at kallet ikke kan overstyre responstypen til endepunktet.
type HvorMyeResponse<T> = Omit<Response, 'json'> & { json: () => Promise<T> };
type HvorMyeResponsePromise<T> = Promise<HvorMyeResponse<T>> & { json: () => Promise<T> };

const urls: Record<keyof HvorMyeApi, string> = API_URLS;

export const hvorMyeApi = {
    post: <N extends NavnMed<'POST'>>(
        navn: N,
        json: RequestBody<N, 'POST'>,
        options?: KyOptions,
    ): HvorMyeResponsePromise<ResponseBody<N, 'POST'>> =>
        ky.post<ResponseBody<N, 'POST'>>(urls[navn], { ...options, json }),
};
