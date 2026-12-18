import ky, { type Options } from 'ky';

import type { KontoBeregningGrunnlagDto, KontoBeregningResultatDto } from '@navikt/fp-types';

const urlPrefiks = import.meta.env.BASE_URL;

export const API_URLS = {
    konto: `${urlPrefiks}/fpgrunndata/api/konto`,
} as const;

/**
 * Request- og responstyper per endepunkt. Brukes både av appen (planleggerApi) og av MSW-mockene (mockHttp).
 */
export type PlanleggerApi = {
    konto: { POST: { request: KontoBeregningGrunnlagDto; response: KontoBeregningResultatDto } };
};

type Metode = 'POST';
type NavnMed<M extends Metode> = {
    [N in keyof PlanleggerApi]: M extends keyof PlanleggerApi[N] ? N : never;
}[keyof PlanleggerApi];
type Endepunkt<N extends keyof PlanleggerApi, M extends Metode> =
    PlanleggerApi[N] extends Record<M, infer E> ? E : never;
type RequestBody<N extends keyof PlanleggerApi, M extends Metode> =
    Endepunkt<N, M> extends { request: infer R } ? R : never;
type ResponseBody<N extends keyof PlanleggerApi, M extends Metode> =
    Endepunkt<N, M> extends { response: infer R } ? R : undefined;

type KyOptions = Omit<Options, 'json' | 'body' | 'method'>;

// Skjuler kys generiske .json<J>(), slik at kallet ikke kan overstyre responstypen til endepunktet.
type PlanleggerResponse<T> = Omit<Response, 'json'> & { json: () => Promise<T> };
type PlanleggerResponsePromise<T> = Promise<PlanleggerResponse<T>> & { json: () => Promise<T> };

const urls: Record<keyof PlanleggerApi, string> = API_URLS;

export const planleggerApi = {
    post: <N extends NavnMed<'POST'>>(
        navn: N,
        json: RequestBody<N, 'POST'>,
        options?: KyOptions,
    ): PlanleggerResponsePromise<ResponseBody<N, 'POST'>> =>
        ky.post<ResponseBody<N, 'POST'>>(urls[navn], { ...options, json }),
};
