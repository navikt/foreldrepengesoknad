import { defineConfig } from 'vitest/config';

// eslint-disable-next-line import-x/no-default-export
export default defineConfig({
    test: {
        environment: 'jsdom',
        globals: true,
        setupFiles: ['vitest.stryker.setup.ts'],
        include: [
            'src/utils/UttakPeriodeBuilder*.{spec,test}.ts',
            'src/utils/kvoteOppsummeringUtils.test.tsx',
            'src/utils/kvoteBeregning*.test.ts',
        ],
    },
});
