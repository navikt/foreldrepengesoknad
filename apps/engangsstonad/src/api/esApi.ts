import type { EsMellomlagretData } from 'appData/useEsMellomlagring';
import ky, { type Options } from 'ky';

import type { EngangsstønadDto, EsPersonopplysningerDto_fpoversikt, ForsendelseStatus } from '@navikt/fp-types';

const urlPrefiks = import.meta.env.BASE_URL;

export const API_URLS = {
    personInfo: `${urlPrefiks}/fpoversikt/api/personopplysninger/engangsstonad`,
    erOppdatert: `${urlPrefiks}/fpoversikt/api/saker/erOppdatert`,
    mellomlagring: `${urlPrefiks}/fpsoknad/api/storage/ENGANGSSTONAD`,
    status: `${urlPrefiks}/fpsoknad/api/soknad/status`,
    sendSøknad: `${urlPrefiks}/fpsoknad/api/soknad/engangsstonad`,
    sendVedlegg: `${urlPrefiks}/fpsoknad/api/storage/ENGANGSSTONAD/vedlegg`,
    hentVedlegg: (uuid: string) => `${urlPrefiks}/fpsoknad/api/storage/ENGANGSSTONAD/vedlegg/${uuid}`,
} as const;

/**
 * Request- og responstyper per endepunkt. Brukes både av appen (esApi) og av MSW-mockene (mockHttp).
 */
export type EsApi = {
    personInfo: { GET: { response: EsPersonopplysningerDto_fpoversikt } };
    erOppdatert: { GET: { response: boolean } };
    mellomlagring: {
        GET: { response: EsMellomlagretData };
        POST: { request: EsMellomlagretData };
        DELETE: object;
    };
    status: { GET: { response: ForsendelseStatus } };
    sendSøknad: { POST: { request: EngangsstønadDto } };
    sendVedlegg: { POST: { response: string } };
};

type Metode = 'GET' | 'POST' | 'DELETE';
type NavnMed<M extends Metode> = { [N in keyof EsApi]: M extends keyof EsApi[N] ? N : never }[keyof EsApi];
type Endepunkt<N extends keyof EsApi, M extends Metode> = EsApi[N] extends Record<M, infer E> ? E : never;
type RequestBody<N extends keyof EsApi, M extends Metode> = Endepunkt<N, M> extends { request: infer R } ? R : never;
type ResponseBody<N extends keyof EsApi, M extends Metode> =
    Endepunkt<N, M> extends { response: infer R } ? R : undefined;

type KyOptions = Omit<Options, 'json' | 'body' | 'method'>;

// Skjuler kys generiske .json<J>(), slik at kallet ikke kan overstyre responstypen til endepunktet.
type EsResponse<T> = Omit<Response, 'json'> & { json: () => Promise<T> };
export type EsResponsePromise<T> = Promise<EsResponse<T>> & { json: () => Promise<T> };

const urls: Record<keyof EsApi, string> = API_URLS;

export const esApi = {
    get: <N extends NavnMed<'GET'>>(navn: N, options?: KyOptions): EsResponsePromise<ResponseBody<N, 'GET'>> =>
        ky.get<ResponseBody<N, 'GET'>>(urls[navn], options),
    post: <N extends NavnMed<'POST'>>(
        navn: N,
        json: RequestBody<N, 'POST'>,
        options?: KyOptions,
    ): EsResponsePromise<ResponseBody<N, 'POST'>> => ky.post<ResponseBody<N, 'POST'>>(urls[navn], { ...options, json }),
    delete: <N extends NavnMed<'DELETE'>>(navn: N, options?: KyOptions): EsResponsePromise<ResponseBody<N, 'DELETE'>> =>
        ky.delete<ResponseBody<N, 'DELETE'>>(urls[navn], options),
};
