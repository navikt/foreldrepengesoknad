import { type DefaultBodyType, type HttpResponseResolver, type PathParams, http } from 'msw';

type Endepunkt = { request?: DefaultBodyType; response?: DefaultBodyType };
type Metode = 'GET' | 'POST' | 'DELETE';

export type ApiKontrakt = Record<string, Partial<Record<Metode, Endepunkt>>>;

type NavnMed<K extends ApiKontrakt, M extends Metode> = {
    [N in keyof K]: K[N][M] extends Endepunkt ? N : never;
}[keyof K];

type RequestType<E> = E extends { request: infer R extends DefaultBodyType } ? R : DefaultBodyType;
type ResponseType<E> = E extends { response: infer R extends DefaultBodyType } ? R : undefined;

type Resolver<E> = HttpResponseResolver<PathParams, RequestType<E>, ResponseType<E>>;

/**
 * MSW-handlers der request- og responstypen bestemmes av kontrakten for endepunktet, ikke av hver enkelt handler.
 */
export const lagTypetHttp = <K extends ApiKontrakt>(urls: Record<keyof K, string>) => ({
    get: <N extends NavnMed<K, 'GET'>>(navn: N, resolver: Resolver<K[N]['GET']>) => http.get(urls[navn], resolver),
    post: <N extends NavnMed<K, 'POST'>>(navn: N, resolver: Resolver<K[N]['POST']>) => http.post(urls[navn], resolver),
    delete: <N extends NavnMed<K, 'DELETE'>>(navn: N, resolver: Resolver<K[N]['DELETE']>) =>
        http.delete(urls[navn], resolver),
});
