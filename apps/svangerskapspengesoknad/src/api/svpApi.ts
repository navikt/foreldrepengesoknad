import type { SvpMellomlagretData } from 'appData/useMellomlagreSøknad';
import ky, { type Options } from 'ky';

import type {
    ForsendelseStatus,
    Saker_fpoversikt,
    SvangerskapspengesøknadDto,
    SvpPersonopplysningerDto_fpoversikt,
} from '@navikt/fp-types';

const urlPrefiks = import.meta.env.BASE_URL;

export const API_URLS = {
    søkerInfo: `${urlPrefiks}/fpoversikt/api/personopplysninger/svangerskapspenger`,
    saker: `${urlPrefiks}/fpoversikt/api/saker`,
    erOppdatert: `${urlPrefiks}/fpoversikt/api/saker/erOppdatert`,

    status: `${urlPrefiks}/fpsoknad/api/soknad/status`,
    mellomlagring: `${urlPrefiks}/fpsoknad/api/storage/SVANGERSKAPSPENGER`,
    sendSøknad: `${urlPrefiks}/fpsoknad/api/soknad/svangerskapspenger`,
    sendVedlegg: `${urlPrefiks}/fpsoknad/api/storage/SVANGERSKAPSPENGER/vedlegg`,
    hentVedlegg: (uuid: string) => `${urlPrefiks}/fpsoknad/api/storage/SVANGERSKAPSPENGER/vedlegg/${uuid}`,
} as const;

/**
 * Request- og responstyper per endepunkt. Brukes både av appen (svpApi) og av MSW-mockene (mockHttp).
 */
export type SvpApi = {
    søkerInfo: { GET: { response: SvpPersonopplysningerDto_fpoversikt } };
    saker: { GET: { response: Saker_fpoversikt } };
    erOppdatert: { GET: { response: boolean } };
    status: { GET: { response: ForsendelseStatus } };
    mellomlagring: {
        GET: { response: SvpMellomlagretData };
        POST: { request: SvpMellomlagretData };
        DELETE: object;
    };
    sendSøknad: { POST: { request: SvangerskapspengesøknadDto } };
    sendVedlegg: { POST: { response: string } };
};

type Metode = 'GET' | 'POST' | 'DELETE';
type NavnMed<M extends Metode> = { [N in keyof SvpApi]: M extends keyof SvpApi[N] ? N : never }[keyof SvpApi];
type Endepunkt<N extends keyof SvpApi, M extends Metode> = SvpApi[N] extends Record<M, infer E> ? E : never;
type RequestBody<N extends keyof SvpApi, M extends Metode> = Endepunkt<N, M> extends { request: infer R } ? R : never;
type ResponseBody<N extends keyof SvpApi, M extends Metode> =
    Endepunkt<N, M> extends { response: infer R } ? R : undefined;

type KyOptions = Omit<Options, 'json' | 'body' | 'method'>;

// Skjuler kys generiske .json<J>(), slik at kallet ikke kan overstyre responstypen til endepunktet.
type SvpResponse<T> = Omit<Response, 'json'> & { json: () => Promise<T> };
export type SvpResponsePromise<T> = Promise<SvpResponse<T>> & { json: () => Promise<T> };

const urls: Record<keyof SvpApi, string> = API_URLS;

export const svpApi = {
    get: <N extends NavnMed<'GET'>>(navn: N, options?: KyOptions): SvpResponsePromise<ResponseBody<N, 'GET'>> =>
        ky.get<ResponseBody<N, 'GET'>>(urls[navn], options),
    post: <N extends NavnMed<'POST'>>(
        navn: N,
        json: RequestBody<N, 'POST'>,
        options?: KyOptions,
    ): SvpResponsePromise<ResponseBody<N, 'POST'>> =>
        ky.post<ResponseBody<N, 'POST'>>(urls[navn], { ...options, json }),
    delete: <N extends NavnMed<'DELETE'>>(
        navn: N,
        options?: KyOptions,
    ): SvpResponsePromise<ResponseBody<N, 'DELETE'>> => ky.delete<ResponseBody<N, 'DELETE'>>(urls[navn], options),
};
