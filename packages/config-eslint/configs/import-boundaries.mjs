import { readdirSync } from 'node:fs';
import { resolve } from 'node:path';

const repoRoot = resolve(import.meta.dirname, '../../..');
const appPaths = readdirSync(resolve(repoRoot, 'apps'), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => `apps/${name}`);
const workspacePaths = ['apps', 'packages', 'server', 'server-uinnlogget'];

export const sourceExtensions = ['js', 'jsx', 'cjs', 'mjs', 'ts', 'tsx'];
const sourceExtensionGlob = `{${sourceExtensions.join(',')}}`;
export const sourceFilesGlob = `**/*.${sourceExtensionGlob}`;

const workspaceSourceFiles = [`{${workspacePaths.join(',')}}/${sourceFilesGlob}`];
const testCodeGlobs = [
    `**/*.{spec,test,stories}.${sourceExtensionGlob}`,
    '**/testdata/**/*',
    '**/.storybook/**/*',
    '**/vitest/**/*',
];
const mockGlob = 'apps/*/mock/**/*';
const testHelperPath = 'packages/utils-test';
const testPackages = [
    'msw',
    'msw-storybook-addon',
    'storybook',
    'vitest',
    'node:test',
    'jsdom',
    'mockdate',
    'playwright',
    '@navikt/fp-utils-test',
];
const testPackageScopes = ['@storybook', '@testing-library', '@vitest', '@playwright'];
const filesAllowedToImportTestCode = [
    ...testCodeGlobs,
    mockGlob,
    `**/*.config.${sourceExtensionGlob}`,
    `${testHelperPath}/**`,
    'packages/config-*/**',
];

const reglerPath = 'packages/uttaksplan/src/regler';
const reglerMessage =
    'Regellaget i uttaksplan skal ikke avhenge av skjema- og visningskomponentene. Legg delte typer i src/types/.';

const architectureZones = [
    ...appPaths.map((target) => ({
        target,
        from: appPaths.filter((path) => path !== target),
        message: 'Apper skal ikke importere fra hverandre. Flytt delt kode til packages/.',
    })),
    {
        target: workspacePaths.filter((path) => path !== 'apps'),
        from: 'apps',
        message: 'Pakker og servere skal ikke importere fra apps/.',
    },
    {
        target: reglerPath,
        from: 'packages/uttaksplan/src/felles',
        except: ['uttaksplanValidatorer.tsx'],
        message: reglerMessage,
    },
    {
        target: reglerPath,
        from: ['packages/uttaksplan/src/liste', 'packages/uttaksplan/src/kalender'],
        message: reglerMessage,
    },
];

const testCodeMessage = 'Testkode og testbiblioteker skal ikke importeres i produksjonskode.';
const testCodeZone = {
    target: workspacePaths,
    from: testCodeGlobs.map((glob) => `{${workspacePaths.join(',')}}/${glob}`),
    message: testCodeMessage,
};
const mockModeZones = [
    { target: workspacePaths, from: testHelperPath, message: testCodeMessage },
    { target: workspacePaths, from: mockGlob, message: testCodeMessage },
];

const publicApiPattern = {
    regex: '^@navikt/fp-[^/]+/src(?:/|$)',
    message:
        'Importer fra pakkens public API (f.eks. @navikt/fp-utils), ikke interne /src/-stier. Mangler eksporten? Legg den til i pakkens index.ts.',
};

const testCodePatterns = [
    createPackagePattern(testPackages, testPackageScopes),
    // Sonene over ser ikke statisk import av mock/ i bootstrap.tsx, og løser ikke stialiasene i appene.
    String.raw`^(?:storybookData|\.{1,2}/(?:.*/)?mock)(?:/|$)`,
    String.raw`\.(?:spec|test|stories)(?:\.(?:${sourceExtensions.join('|')}))?$`,
    '/testdata(?:/|$)',
].map((regex) => ({ regex, message: testCodeMessage }));

const mockModeImport = createDynamicImportSelector(
    String.raw`^(?:@navikt/fp-utils-test/mock$|\.\./mock/scenarioer(?:\.ts)?$)`,
);
const mockModeBranch =
    'IfStatement[test.operator="==="][test.right.value="mock"][test.left.property.name="MODE"]' +
    '[test.left.object.property.name="env"][test.left.object.object.type="MetaProperty"]' +
    '[test.left.computed=false][test.left.object.computed=false] > .consequent';

// ESLint erstatter hele regeloppsettet når en senere blokk setter samme regel. Bruk createImportRules()
// også der, slik at public API-regelen følger med.
export const baseImportRules = createImportRules([publicApiPattern]);

export default [
    {
        name: 'fp/importgrenser',
        basePath: repoRoot,
        files: workspaceSourceFiles,
        rules: {
            'import-x/no-relative-packages': 'error',
            'import-x/no-restricted-paths': ['error', { basePath: repoRoot, zones: architectureZones }],
        },
    },
    {
        name: 'fp/testkode-i-produksjon',
        basePath: repoRoot,
        files: workspaceSourceFiles,
        ignores: filesAllowedToImportTestCode,
        rules: {
            'import-x/no-restricted-paths': [
                'error',
                { basePath: repoRoot, zones: [...architectureZones, testCodeZone, ...mockModeZones] },
            ],
            ...createImportRules([publicApiPattern, ...testCodePatterns]),
        },
    },
    {
        // Mock-modus lastes med dynamisk import() bak import.meta.env.MODE, som Vite fjerner fra prodbygget.
        // Statisk import, og dynamisk import utenfor if-grenen, er fortsatt forbudt.
        name: 'fp/mock-modus',
        basePath: repoRoot,
        files: ['apps/*/src/bootstrap.tsx'],
        rules: {
            'import-x/no-restricted-paths': [
                'error',
                { basePath: repoRoot, zones: [...architectureZones, testCodeZone] },
            ],
            ...createImportRules([publicApiPattern, ...testCodePatterns], `:not(${mockModeBranch} ${mockModeImport})`),
        },
    },
];

function createImportRules(patterns, dynamicImportException = '') {
    return {
        'no-restricted-imports': ['error', { patterns }],
        // no-restricted-imports sjekker ikke dynamisk import().
        'no-restricted-syntax': [
            'error',
            ...patterns.map(({ regex, message }) => ({
                selector: createDynamicImportSelector(regex) + dynamicImportException,
                message,
            })),
        ],
    };
}

function createDynamicImportSelector(regex) {
    // Skråstrek avslutter regex i ESLint-selektorer.
    const selectorRegex = regex.replaceAll(/\\?\//g, String.raw`\u002F`);
    return `ImportExpression[source.value=/${selectorRegex}/]`;
}

function createPackagePattern(packages, scopes) {
    const packageNames = packages.map((name) => RegExp.escape(name)).join('|');
    const scopeNames = scopes.map((scope) => RegExp.escape(scope)).join('|');
    return `^(?:(?:${packageNames})(?:/|$)|(?:${scopeNames})/)`;
}
