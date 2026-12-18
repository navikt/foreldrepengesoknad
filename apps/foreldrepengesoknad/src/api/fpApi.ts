import type { FpMellomlagretData } from 'appData/useMellomlagreSøknad';
import ky, { type Options } from 'ky';

import type {
    EndringssøknadForeldrepengerDto,
    FellesUttaksplanDto,
    FellesUttaksplanRequest_fpoversikt,
    ForeldrepengesøknadDto,
    ForsendelseStatus,
    FpPersonopplysningerDto_fpoversikt,
    KontoBeregningGrunnlagDto,
    KontoBeregningResultatDto,
    MorArbeidRequest_fpoversikt,
    Saker_fpoversikt,
} from '@navikt/fp-types';

export const urlPrefiks = import.meta.env.BASE_URL;

export const API_URLS = {
    søkerInfo: `${urlPrefiks}/fpoversikt/api/personopplysninger/foreldrepenger`,
    saker: `${urlPrefiks}/fpoversikt/api/saker`,
    uttaksplan: `${urlPrefiks}/fpoversikt/api/uttaksplan`,
    konto: `${urlPrefiks}/fpgrunndata/api/konto`,
    trengerDokumentereMorsArbeid: `${urlPrefiks}/fpoversikt/api/arbeid/morDokumentasjon`,
    erOppdatert: `${urlPrefiks}/fpoversikt/api/saker/erOppdatert`,

    mellomlagring: `${urlPrefiks}/fpsoknad/api/storage/FORELDREPENGER`,
    status: `${urlPrefiks}/fpsoknad/api/soknad/status`,
    sendSøknad: `${urlPrefiks}/fpsoknad/api/soknad/foreldrepenger`,
    endreSøknad: `${urlPrefiks}/fpsoknad/api/soknad/foreldrepenger/endre`,
    sendVedlegg: `${urlPrefiks}/fpsoknad/api/storage/FORELDREPENGER/vedlegg`,
    hentVedlegg: (uuid: string) => `${urlPrefiks}/fpsoknad/api/storage/FORELDREPENGER/vedlegg/${uuid}`,
} as const;

/**
 * Request- og responstyper per endepunkt. Brukes både av appen (fpApi) og av MSW-mockene (mockHttp).
 */
export type FpApi = {
    søkerInfo: { GET: { response: FpPersonopplysningerDto_fpoversikt } };
    saker: { GET: { response: Saker_fpoversikt } };
    erOppdatert: { GET: { response: boolean } };
    uttaksplan: { POST: { request: FellesUttaksplanRequest_fpoversikt; response: FellesUttaksplanDto } };
    konto: { POST: { request: KontoBeregningGrunnlagDto; response: KontoBeregningResultatDto } };
    trengerDokumentereMorsArbeid: { POST: { request: MorArbeidRequest_fpoversikt; response: boolean } };
    mellomlagring: {
        GET: { response: FpMellomlagretData };
        POST: { request: FpMellomlagretData };
        DELETE: object;
    };
    status: { GET: { response: ForsendelseStatus } };
    sendSøknad: { POST: { request: ForeldrepengesøknadDto } };
    endreSøknad: { POST: { request: EndringssøknadForeldrepengerDto } };
    sendVedlegg: { POST: { response: string } };
};

type Metode = 'GET' | 'POST' | 'DELETE';
type NavnMed<M extends Metode> = { [N in keyof FpApi]: M extends keyof FpApi[N] ? N : never }[keyof FpApi];
type Endepunkt<N extends keyof FpApi, M extends Metode> = FpApi[N] extends Record<M, infer E> ? E : never;
type RequestBody<N extends keyof FpApi, M extends Metode> = Endepunkt<N, M> extends { request: infer R } ? R : never;
type ResponseBody<N extends keyof FpApi, M extends Metode> =
    Endepunkt<N, M> extends { response: infer R } ? R : undefined;

type KyOptions = Omit<Options, 'json' | 'body' | 'method'>;

// Skjuler kys generiske .json<J>(), slik at kallet ikke kan overstyre responstypen til endepunktet.
type FpResponse<T> = Omit<Response, 'json'> & { json: () => Promise<T> };
export type FpResponsePromise<T> = Promise<FpResponse<T>> & { json: () => Promise<T> };

const urls: Record<keyof FpApi, string> = API_URLS;

export const fpApi = {
    get: <N extends NavnMed<'GET'>>(navn: N, options?: KyOptions): FpResponsePromise<ResponseBody<N, 'GET'>> =>
        ky.get<ResponseBody<N, 'GET'>>(urls[navn], options),
    post: <N extends NavnMed<'POST'>>(
        navn: N,
        json: RequestBody<N, 'POST'>,
        options?: KyOptions,
    ): FpResponsePromise<ResponseBody<N, 'POST'>> => ky.post<ResponseBody<N, 'POST'>>(urls[navn], { ...options, json }),
    delete: <N extends NavnMed<'DELETE'>>(navn: N, options?: KyOptions): FpResponsePromise<ResponseBody<N, 'DELETE'>> =>
        ky.delete<ResponseBody<N, 'DELETE'>>(urls[navn], options),
};
