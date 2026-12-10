import addonA11y from '@storybook/addon-a11y';
import { definePreview } from '@storybook/react-vite';
import dayjs from 'dayjs';
import 'dayjs/locale/nb.js';
import 'dayjs/locale/nn.js';
import addonMsw from 'msw-storybook-addon';
import type { SetupWorker } from 'msw/browser';

import '@navikt/ds-css';

import { getIntlDecorator, withThemeDecorator } from '@navikt/fp-utils-test';

import enMessages from '../src/intl/messages/en_US.json';
import nbMessages from '../src/intl/messages/nb_NO.json';
import nnMessages from '../src/intl/messages/nn_NO.json';

dayjs.locale('nb');

const withIntlProvider = getIntlDecorator({
    nb: nbMessages,
    nn: nnMessages,
    en: enMessages,
});

//eslint-disable-next-line import-x/no-default-export
export default definePreview({
    parameters: {
        // a11y-addonen viser tilgjengelegheitsbrot i eit eige panel i Storybook UI-et, til lokal DX-feedback.
        // Han er ikkje ein CI-gate (best-practice-regler på isolerte komponentar gir mykje støy) - sjå
        // packages/utils-test/src/a11y/uuTest.ts for den faktiske a11y-testinga i CI.
        a11y: { test: 'todo' },
        actions: { argTypesRegex: '^on[A-Z].*' },
        controls: {
            matchers: {
                color: /(background|color)$/i,
                date: /Date$/,
            },
        },
    },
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
