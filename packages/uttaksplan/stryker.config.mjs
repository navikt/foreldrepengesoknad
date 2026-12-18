const config = {
    testRunner: 'vitest',
    plugins: ['@stryker-mutator/vitest-runner'],
    mutate: ['src/utils/UttakPeriodeBuilder.ts', 'src/utils/kvoteBeregning.ts'],
    vitest: { configFile: 'vitest.stryker.config.ts' },
    coverageAnalysis: 'perTest',
    reporters: ['clear-text', 'progress', 'json'],
    jsonReporter: { fileName: 'reports/mutation/mutation.json' },
    tempDirName: '.stryker-tmp',
};

// eslint-disable-next-line import-x/no-default-export
export default config;
