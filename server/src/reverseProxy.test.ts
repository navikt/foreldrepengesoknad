import express, { Router } from 'express';
import http from 'node:http';
import supertest from 'supertest';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';

vi.mock('@navikt/oasis', () => ({
    getToken: () => 'mock-idporten-token',
    requestTokenxOboToken: () => Promise.resolve({ ok: true, token: 'mock-obo-token' }),
}));

let app: express.Express;
let backendServer: http.Server;
let backendPort: number;
let lastRequest: { path: string; headers: http.IncomingHttpHeaders };

beforeAll(async () => {
    backendServer = http.createServer((request, res) => {
        lastRequest = { path: request.url ?? '', headers: request.headers };
        res.writeHead(200, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ ok: true }));
    });
    await new Promise<void>((resolve) => {
        backendServer.listen(0, () => {
            backendPort = (backendServer.address() as { port: number }).port;
            resolve();
        });
    });

    vi.doMock('@navikt/fp-server-utils', () => ({
        logger: {
            info: () => {},
            warning: () => {},
            error: () => {},
        },
        serverConfig: {
            påkrevMiljøVariabel: (name: string) => {
                if (name === 'FPSOKNAD_API_URL') {
                    return `http://localhost:${backendPort}/fpsoknad/api`;
                }
                if (name === 'FPSOKNAD_API_SCOPE') {
                    return 'api://test-fpsoknad/.default';
                }
                if (name === 'FPOVERSIKT_API_URL') {
                    return `http://localhost:${backendPort}/fpoversikt/api`;
                }
                if (name === 'FPOVERSIKT_API_SCOPE') {
                    return 'api://test-fpoversikt/.default';
                }
                if (name === 'FPGRUNNDATA_API_URL') {
                    return `http://localhost:${backendPort}/fpgrunndata/api`;
                }
                return `mock-${name}`;
            },
        },
    }));

    const { configureReverseProxyApi } = await import('./reverseProxy.js');
    const { rewriteHtmlAmpersandsInQueryString } = await import('./rewriteHtmlAmpersandsInQueryString.js');
    app = express();
    const router = Router();
    configureReverseProxyApi(router);
    app.use(rewriteHtmlAmpersandsInQueryString);
    app.use(router);
});

afterAll(() => backendServer?.close());

test('forwards fpsoknad request with full path', async () => {
    await supertest(app).get('/fpsoknad/api/storage/FORELDREPENGER').set('Authorization', 'Bearer t').expect(200);
    expect(lastRequest.path).toBe('/fpsoknad/api/storage/FORELDREPENGER');
});

test('forwards fpoversikt request with full path', async () => {
    await supertest(app).get('/fpoversikt/api/saker').set('Authorization', 'Bearer t').expect(200);
    expect(lastRequest.path).toBe('/fpoversikt/api/saker');
});

test('forwards fpgrunndata request (no auth)', async () => {
    await supertest(app).get('/fpgrunndata/api/konto').expect(200);
    expect(lastRequest.path).toBe('/fpgrunndata/api/konto');
});

test('forwards query string', async () => {
    await supertest(app).get('/fpoversikt/api/saker?page=1').set('Authorization', 'Bearer t').expect(200);
    expect(lastRequest.path).toBe('/fpoversikt/api/saker?page=1');
});

test('rewrites html-encoded ampersands before proxying', async () => {
    await supertest(app).get('/fpoversikt/api/dokument?journalpostId=1&amp;dokumentId=2').set('Authorization', 'Bearer t').expect(200);
    expect(lastRequest.path).toBe('/fpoversikt/api/dokument?journalpostId=1&dokumentId=2');
});

test('sets OBO token as Authorization header', async () => {
    await supertest(app).get('/fpsoknad/api/storage/FORELDREPENGER').set('Authorization', 'Bearer t').expect(200);
    expect(lastRequest.headers.authorization).toBe('Bearer mock-obo-token');
});

test('strips cookie header', async () => {
    await supertest(app)
        .get('/fpsoknad/api/storage/FORELDREPENGER')
        .set('Authorization', 'Bearer t')
        .set('Cookie', 'session=abc')
        .expect(200);
    expect(lastRequest.headers.cookie).toBeUndefined();
});

test('does not proxy requests outside configured paths', async () => {
    const res = await supertest(app).get('/internal/health').set('Authorization', 'Bearer t');
    expect(res.status).toBe(404);
});

test('strips cookie header on fpgrunndata proxy', async () => {
    await supertest(app).get('/fpgrunndata/api/konto').set('Cookie', 'session=abc').expect(200);
    expect(lastRequest.headers.cookie).toBeUndefined();
});

test('strips authorization header on fpgrunndata proxy', async () => {
    await supertest(app).get('/fpgrunndata/api/konto').set('Authorization', 'Bearer x').expect(200);
    expect(lastRequest.headers.authorization).toBeUndefined();
});

test('allows same-origin API calls (Sec-Fetch-Site=same-origin)', async () => {
    await supertest(app)
        .get('/fpsoknad/api/storage/FORELDREPENGER')
        .set('Authorization', 'Bearer t')
        .set('Sec-Fetch-Site', 'same-origin')
        .expect(200);
});

test('allows requests without Sec-Fetch-Site header (eldre nettlesarar / ikkje-nettlesar-klientar)', async () => {
    await supertest(app).get('/fpsoknad/api/storage/FORELDREPENGER').set('Authorization', 'Bearer t').expect(200);
});
