const WORKSPACE = '^(apps/[^/]+|packages/[^/]+|server|server-uinnlogget)/';

const TESTKODE = [
    '\\.(test|stories)\\.[cm]?[jt]sx?$',
    '/(mock|\\.storybook|vitest)/',
    '\\.config\\.[cm]?[jt]s$',
    '^packages/(utils-test|config-[^/]+)/',
].join('|');

const TESTBIBLIOTEK = [
    'node_modules/(msw|msw-storybook-addon|storybook|vitest|jsdom|mockdate|playwright)/',
    'node_modules/@(storybook|testing-library|vitest|playwright)/',
].join('|');

/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
    forbidden: [
        {
            name: 'app-ikke-til-annen-app',
            comment: 'En app skal ikke importere fra en annen app. Flytt delt kode til packages/.',
            severity: 'error',
            from: { path: '^apps/([^/]+)/' },
            to: { path: '^apps/', pathNot: '^apps/$1/' },
        },
        {
            name: 'pakke-ikke-til-app',
            comment: 'Pakker og servere skal ikke importere fra apps/.',
            severity: 'error',
            from: { path: '^(packages|server|server-uinnlogget)/' },
            to: { path: '^apps/' },
        },
        {
            name: 'ingen-sykel-mellom-pakker',
            comment: 'Sirkulær avhengighet som går på tvers av workspaces.',
            severity: 'error',
            from: { path: WORKSPACE },
            to: { circular: true, via: { pathNot: '^$1/' } },
        },
        {
            name: 'ingen-sykel-i-pakke',
            comment: 'Sirkulær avhengighet innenfor én app eller pakke.',
            severity: 'warn',
            from: { path: WORKSPACE },
            to: { circular: true, viaOnly: { path: '^$1/' } },
        },
        {
            name: 'ingen-testbibliotek-i-prodkode',
            comment: 'msw, Storybook og testbibliotek hører hjemme i tester, stories og mock/.',
            severity: 'error',
            from: { path: WORKSPACE, pathNot: TESTKODE },
            to: { path: TESTBIBLIOTEK },
        },
        {
            name: 'ingen-utils-test-i-prodkode',
            comment:
                'Mock-modus lastes med dynamisk import() bak import.meta.env.MODE, som Vite fjerner fra prodbygget. Statisk import havner i bygget.',
            severity: 'error',
            from: { path: WORKSPACE, pathNot: TESTKODE },
            to: { path: '^packages/utils-test/', dependencyTypesNot: ['dynamic-import'] },
        },
        {
            name: 'regler-ikke-til-ui',
            comment:
                'Regellaget i uttaksplan skal ikke avhenge av skjema- og visningskomponentene. uttaksplanValidatorer.tsx er valideringslogikk og er unntatt.',
            severity: 'error',
            from: { path: '^packages/uttaksplan/src/regler/', pathNot: TESTKODE },
            to: {
                path: '^packages/uttaksplan/src/(felles|liste|kalender)/',
                pathNot: '^packages/uttaksplan/src/felles/uttaksplanValidatorer\\.tsx$',
            },
        },
    ],
    options: {
        doNotFollow: { path: 'node_modules' },
        exclude: { path: '/(dist|\\.storybook-static-build|\\.turbo)/' },
        tsPreCompilationDeps: true,
        enhancedResolveOptions: {
            exportsFields: ['exports'],
            conditionNames: ['import', 'require', 'node', 'default', 'types'],
            mainFields: ['module', 'main', 'types'],
        },
    },
};
