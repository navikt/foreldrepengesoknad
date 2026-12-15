import { Router } from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';

import { logger, serverConfig } from '@navikt/fp-server-utils';

const proxy = {
    FPGRUNNDATA_API_URL: serverConfig.påkrevMiljøVariabel('FPGRUNNDATA_API_URL'),
} as const;

const fjernBrukerHeadere = (proxyRequest: { removeHeader: (name: string) => void }) => {
    proxyRequest.removeHeader('cookie');
    proxyRequest.removeHeader('authorization');
};

export const configureReverseProxyApi = (router: Router) => {
    router.use(
        '/fpgrunndata/api',
        createProxyMiddleware({
            target: proxy.FPGRUNNDATA_API_URL,
            changeOrigin: true,
            logger: logger.logger,
            on: {
                proxyReq: (proxyRequest) => {
                    fjernBrukerHeadere(proxyRequest);
                },
            },
        }),
    );
};
