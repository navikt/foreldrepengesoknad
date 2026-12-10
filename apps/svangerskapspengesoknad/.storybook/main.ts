import { defineMain } from '@storybook/react-vite/node';
import { mergeConfig } from 'vite';

import { storybookMockServiceWorker } from '@navikt/fp-config-vite';

export default defineMain({
    stories: ['../src/**/*.stories.@(ts|tsx)'],

    addons: ['@storybook/addon-a11y'],

    framework: {
        name: '@storybook/react-vite',
        options: {},
    },

    async viteFinal(c, { configType }) {
        return mergeConfig(c, {
            base: configType === 'DEVELOPMENT' ? '/svangerskapspenger/soknad' : './',
            plugins: configType === 'PRODUCTION' ? [storybookMockServiceWorker()] : [],
        });
    },
});
