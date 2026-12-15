import express, { Router } from 'express';
import http from 'node:http';
import supertest from 'supertest';
import { afterAll, beforeAll, expect, test, vi } from 'vitest';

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
                if (name === 'FPGRUNNDATA_API_URL') {
                    return `http://localhost:${backendPort}/fpgrunndata/api`;
                }
                return `mock-${name}`;
            },
        },
    }));

    const { configureReverseProxyApi } = await import('./reverseProxy.js');
    app = express();
    const router = Router();
    configureReverseProxyApi(router);
    app.use(router);
});

afterAll(() => backendServer?.close());

test('forwards fpgrunndata request with full path', async () => {
    await supertest(app).get('/fpgrunndata/api/konto').expect(200);
    expect(lastRequest.path).toBe('/fpgrunndata/api/konto');
});

test('strips cookie and authorization headers on fpgrunndata proxy', async () => {
    await supertest(app)
        .get('/fpgrunndata/api/konto')
        .set('Cookie', 'session=abc')
        .set('Authorization', 'Bearer x')
        .expect(200);
    expect(lastRequest.headers.cookie).toBeUndefined();
    expect(lastRequest.headers.authorization).toBeUndefined();
});
