import addonA11y from '@storybook/addon-a11y';
import { definePreview } from '@storybook/react-vite';
import addonMsw from 'msw-storybook-addon';
import type { SetupWorker } from 'msw/browser';
import 'styles/globals.css';

import { filopplasterMessages } from '@navikt/fp-filopplaster';
import { formHookMessages } from '@navikt/fp-form-hooks';
import { oppsummeringMessages } from '@navikt/fp-steg-oppsummering';
import { utenlandsoppholdMessages } from '@navikt/fp-steg-utenlandsopphold';
import { uiMessages } from '@navikt/fp-ui';
import { getIntlDecorator, withThemeDecorator } from '@navikt/fp-utils-test';

import '../src/index.css';
import enMessages from '../src/intl/messages/en_US.json';
import nbMessages from '../src/intl/messages/nb_NO.json';
import nnMessages from '../src/intl/messages/nn_NO.json';

const scriptTag = document.createElement('script');
scriptTag.type = 'text/json';
scriptTag.id = 'nav:appSettings';
scriptTag.innerHTML = JSON.stringify({
    APP_VERSION: 'test',
    INNSYN: 'test',
});
document.head.append(scriptTag);

const withIntlProvider = getIntlDecorator({
    nb: {
        ...nbMessages,
        ...uiMessages.nb,
        ...utenlandsoppholdMessages.nb,
        ...oppsummeringMessages.nb,
        ...formHookMessages.nb,
        ...filopplasterMessages.nb,
    },
    nn: {
        ...nnMessages,
        ...uiMessages.nn,
        ...utenlandsoppholdMessages.nn,
        ...oppsummeringMessages.nn,
        ...formHookMessages.nn,
        ...filopplasterMessages.nn,
    },
    en: {
        ...enMessages,
        ...uiMessages.en,
        ...utenlandsoppholdMessages.en,
        ...oppsummeringMessages.en,
        ...formHookMessages.en,
        ...filopplasterMessages.en,
    },
});

//eslint-disable-next-line import-x/no-default-export
export default definePreview({
    initialGlobals: { theme: 'light' },
    globalTypes: {
        locale: {
            description: 'Internationalization locale',
            toolbar: {
                title: 'Språk',
                icon: 'globe',
                items: [
                    { value: 'nb', title: 'Bokmål' },
                    { value: 'nn', title: 'Nynorsk' },
                    { value: 'en', title: 'English' },
                ],
                dynamicTitle: true,
            },
        },
        theme: {
            name: 'Tema',
            description: 'Aksel tema',
            toolbar: {
                icon: 'circlehollow',
                items: [
                    { value: 'light', icon: 'circlehollow', title: 'Lys' },
                    { value: 'dark', icon: 'circle', title: 'Mørk' },
                ],
            },
        },
    },
    parameters: {
        // a11y-addonen viser tilgjengelegheitsbrot i eit eige panel i Storybook UI-et, til lokal DX-feedback.
        // Han er ikkje ein CI-gate (best-practice-regler på isolerte komponentar gir mykje støy) - sjå
        // packages/utils-test/src/a11y/uuTest.ts for den faktiske a11y-testinga i CI.
        a11y: { test: 'todo' },
    },
    decorators: [withIntlProvider, withThemeDecorator],
    addons: [
        addonA11y(),
        addonMsw(async () => {
            // jsdom-testene har ingen service worker; bruk msw/node-server der.
            // I nettleseren (Storybook og browser-mode-tester) bruker vi service worker.
            if (import.meta.env['TEST_MODE'] === 'jsdom-mode') {
                Object.defineProperty(Object.getPrototypeOf(globalThis), 'XMLHttpRequest', {
                    value: globalThis.XMLHttpRequest,
                    configurable: true,
                    writable: true,
                });
                const { setupServer } = await import('msw/node');
                const server = setupServer();
                server.listen({ onUnhandledFrame: 'bypass' });
                return server as unknown as SetupWorker;
            }

            const { setupWorker } = await import('msw/browser');
            const worker = setupWorker();
            await worker.start({
                onUnhandledFrame: 'bypass',
                serviceWorker: {
                    url: './mockServiceWorker.js',
                },
            });
            return worker;
        }),
    ],
});
