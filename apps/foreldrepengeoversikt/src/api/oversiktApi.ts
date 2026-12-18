import ky, { type Options } from 'ky';

import type { Skjemanummer } from '@navikt/fp-constants';
import type {
    DokumentDto_fpoversikt,
    EttersendelseDto,
    FellesUttaksplanDto,
    FellesUttaksplanRequest_fpoversikt,
    FpOversiktInntektsmeldingDto_fpoversikt,
    KontoBeregningGrunnlagDto,
    KontoBeregningResultatDto,
    OversiktPersonopplysningerDto_fpoversikt,
    Saker_fpoversikt,
    TidslinjeHendelseDto_fpoversikt,
    TilbakekrevingUttalelseOppgave_fpoversikt,
} from '@navikt/fp-types';

export const urlPrefiks = import.meta.env.BASE_URL;

export const API_URLS = {
    søkerInfo: `${urlPrefiks}/fpoversikt/api/personopplysninger/oversikt`,
    saker: `${urlPrefiks}/fpoversikt/api/saker`,
    uttaksplan: `${urlPrefiks}/fpoversikt/api/uttaksplan`,
    minidialog: `${urlPrefiks}/fpoversikt/api/oppgaver/tilbakekrevingsuttalelse`,
    dokumenter: `${urlPrefiks}/fpoversikt/api/dokument/alle`,
    dokument: `${urlPrefiks}/fpoversikt/api/dokument`,
    hentDokument: (journalpostId: string, dokumentId: string) => {
        const params = new URLSearchParams({ journalpostId, dokumentId });
        return `${urlPrefiks}/fpoversikt/api/dokument?${params.toString()}`;
    },
    inntektsmelding: `${urlPrefiks}/fpoversikt/api/inntektsmeldinger`,
    konto: `${urlPrefiks}/fpgrunndata/api/konto`,
    tidslinje: `${urlPrefiks}/fpoversikt/api/tidslinje`,
    manglendeVedlegg: `${urlPrefiks}/fpoversikt/api/oppgaver/manglendevedlegg`,

    ettersend: `${urlPrefiks}/fpsoknad/api/soknad/ettersend`,
    lastOppFPVedlegg: `${urlPrefiks}/fpsoknad/api/storage/FORELDREPENGER/vedlegg`,
    lastOppESVedlegg: `${urlPrefiks}/fpsoknad/api/storage/ENGANGSSTONAD/vedlegg`,
    lastOppSVPVedlegg: `${urlPrefiks}/fpsoknad/api/storage/SVANGERSKAPSPENGER/vedlegg`,
} as const;

/**
 * Request- og responstyper per endepunkt. Brukes både av appen (oversiktApi) og av MSW-mockene (mockHttp).
 */
export type OversiktApi = {
    søkerInfo: { GET: { response: OversiktPersonopplysningerDto_fpoversikt } };
    saker: { GET: { response: Saker_fpoversikt } };
    uttaksplan: { POST: { request: FellesUttaksplanRequest_fpoversikt; response: FellesUttaksplanDto } };
    minidialog: { GET: { response: TilbakekrevingUttalelseOppgave_fpoversikt[] } };
    dokumenter: { GET: { response: DokumentDto_fpoversikt[] } };
    inntektsmelding: { GET: { response: FpOversiktInntektsmeldingDto_fpoversikt[] } };
    konto: { POST: { request: KontoBeregningGrunnlagDto; response: KontoBeregningResultatDto } };
    tidslinje: { GET: { response: TidslinjeHendelseDto_fpoversikt[] } };
    manglendeVedlegg: { GET: { response: Skjemanummer[] } };
    ettersend: { POST: { request: EttersendelseDto } };
    lastOppFPVedlegg: { POST: { response: string } };
    lastOppESVedlegg: { POST: { response: string } };
    lastOppSVPVedlegg: { POST: { response: string } };
};

type Metode = 'GET' | 'POST' | 'DELETE';
type NavnMed<M extends Metode> = {
    [N in keyof OversiktApi]: M extends keyof OversiktApi[N] ? N : never;
}[keyof OversiktApi];
type Endepunkt<N extends keyof OversiktApi, M extends Metode> = OversiktApi[N] extends Record<M, infer E> ? E : never;
type RequestBody<N extends keyof OversiktApi, M extends Metode> =
    Endepunkt<N, M> extends { request: infer R } ? R : never;
type ResponseBody<N extends keyof OversiktApi, M extends Metode> =
    Endepunkt<N, M> extends { response: infer R } ? R : undefined;

type KyOptions = Omit<Options, 'json' | 'body' | 'method'>;

// Skjuler kys generiske .json<J>(), slik at kallet ikke kan overstyre responstypen til endepunktet.
type OversiktResponse<T> = Omit<Response, 'json'> & { json: () => Promise<T> };
export type OversiktResponsePromise<T> = Promise<OversiktResponse<T>> & { json: () => Promise<T> };

const urls: Record<keyof OversiktApi, string> = API_URLS;

export const oversiktApi = {
    get: <N extends NavnMed<'GET'>>(navn: N, options?: KyOptions): OversiktResponsePromise<ResponseBody<N, 'GET'>> =>
        ky.get<ResponseBody<N, 'GET'>>(urls[navn], options),
    post: <N extends NavnMed<'POST'>>(
        navn: N,
        json: RequestBody<N, 'POST'>,
        options?: KyOptions,
    ): OversiktResponsePromise<ResponseBody<N, 'POST'>> =>
        ky.post<ResponseBody<N, 'POST'>>(urls[navn], { ...options, json }),
};
