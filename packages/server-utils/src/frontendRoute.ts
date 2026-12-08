import { fetchDecoratorHtml, injectDecoratorServerSide } from '@navikt/nav-dekoratoren-moduler/ssr/index.js';
import { addViteModeHtmlToResponse } from '@navikt/vite-mode';
import { Router } from 'express';
import { createHash } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';

import config from './config.js';

const dekoratørProps = {
    env: config.app.env,
    params: {
        simple: false,
        enforceLogin: false,
    },
};

export const setupAndServeHtml = async (router: Router) => {
    // When deployed, the built frontend is copied into the public directory. If running BFF locally the index.html will not exist.
    const spaFilePath = path.resolve('./public', 'index.html');

    // Only add vite-mode to dev environment
    if (config.app.env !== 'prod') {
        setupViteMode(router);
    }

    const html = await injectDecoratorServerSide({
        filePath: spaFilePath,
        ...dekoratørProps,
    });
    const renderedHtml = replaceNaisMetaTags(replaceAppSettings(html));
    const appVersionEtag = config.app.version
        ? `W/"${createHash('sha256').update(config.app.version).digest('hex')}"`
        : undefined;
    const llmsTxtLink = existsSync(path.resolve('./public', 'llms.txt'))
        ? `<${config.app.publicPath}/llms.txt>; rel="describedby"; type="text/markdown"`
        : undefined;

    router.get('*splat', (request, response) => {
        response.set('Cache-Control', 'private, max-age=0, must-revalidate');

        if (llmsTxtLink) {
            response.append('Link', llmsTxtLink);
        }

        if (appVersionEtag) {
            response.set('ETag', appVersionEtag);
            if (request.fresh) {
                response.status(304).end();
                return;
            }
        }

        response.send(renderedHtml);
    });
};

const replaceNaisMetaTags = (html: string) => {
    const metaTags = [
        { name: 'nais-telemetry-url', content: process.env.NAIS_FRONTEND_TELEMETRY_COLLECTOR_URL },
        { name: 'nais-app', content: process.env.NAIS_APP_NAME },
        { name: 'nais-team', content: process.env.NAIS_TEAM ?? process.env.NAIS_NAMESPACE },
        { name: 'nais-cluster', content: process.env.NAIS_CLUSTER_NAME },
        { name: 'nais-version', content: process.env.NAIS_APP_IMAGE?.split(':').at(-1) },
    ];

    const tags = metaTags
        .filter((tag): tag is { name: string; content: string } => Boolean(tag.content))
        .map((tag) => `<meta name="${tag.name}" content="${tag.content}" />`)
        .join('\n        ');

    return html.replaceAll('{{{NAIS_META_TAGS}}}', tags);
};

const replaceAppSettings = (html: string) => {
    return html.replaceAll(
        '{{{APP_SETTINGS}}}',
        JSON.stringify({
            LOG_VALIDATION: `${config.app.logValidation}`,
            APP_VERSION: `${config.app.version}`,
            INNSYN: `${config.app.innsyn}`,
            FEATURE_TEST_1JULI2024_REGLER: `${config.app.test1Juli2024Regler}`,
        }),
    );
};

const setupViteMode = (router: Router) => {
    addViteModeHtmlToResponse(router, {
        port: config.app.viteModePort,
        useNonce: false,
        indexFilePath: 'src/bootstrap.tsx',
        subpath: config.app.publicPath,
        mountId: 'app',
    });
    router.get('*splat', async (request, response, next) => {
        const viteModeHtml = response.viteModeHtml;

        if (viteModeHtml) {
            const { DECORATOR_HEADER, DECORATOR_HEAD_ASSETS, DECORATOR_SCRIPTS, DECORATOR_FOOTER } =
                await fetchDecoratorHtml(dekoratørProps);

            const appSettingsScript = `<script type="text/json" id="nav:appSettings">{{{APP_SETTINGS}}}</script>`;

            const origin = `${request.protocol}://${request.get('host')}`;
            const redirectPath = request.originalUrl; // same as window.location.pathname
            const loginUrl = `${origin}/oauth2/login?redirect=${encodeURIComponent(redirectPath)}`;

            const loggUtKnapp = `<span id="dev-mode" style="bottom: 100px;"><a href="${loginUrl}">Logg ut</a></span>`;

            const html = [
                DECORATOR_HEADER,
                DECORATOR_HEAD_ASSETS,
                DECORATOR_SCRIPTS,
                replaceAppSettings(appSettingsScript),
                loggUtKnapp,
                viteModeHtml,
                DECORATOR_FOOTER,
            ].join('');

            response.send(html);
            return;
        }

        return next();
    });
};
