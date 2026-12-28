import { ESLint } from 'eslint';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { test } from 'node:test';

const repoRoot = resolve(import.meta.dirname, '../../..');
// ESLint laster eslint.config.mjs fra hvert workspace, slik at testen bruker de samme reglene som `pnpm run eslint`.
const eslintByWorkspace = Object.fromEntries(
    ['apps/foreldrepengesoknad', 'packages/uttaksplan', 'server', 'server-uinnlogget'].map((workspace) => [
        workspace,
        new ESLint({ cwd: resolve(repoRoot, workspace) }),
    ]),
);
const pathZoneRule = 'import-x/no-restricted-paths';
const checkedRuleIds = new Set([
    'import-x/no-relative-packages',
    pathZoneRule,
    'no-restricted-imports',
    'no-restricted-syntax',
]);

const production = 'apps/foreldrepengesoknad/src/AppContainer.tsx';
const bootstrap = 'apps/foreldrepengesoknad/src/bootstrap.tsx';
const testFile = 'apps/foreldrepengesoknad/src/steps/uttaksplan/UttaksplanSteg.test.tsx';
const packageFile = 'packages/uttaksplan/src/KvoteOppsummering.tsx';
const regler = 'packages/uttaksplan/src/regler/felt/utils.ts';
const mockImports = `await import('@navikt/fp-utils-test/mock'); await import('../mock/scenarioer.ts');`;

const forbidden = [
    [production, `import 'vitest';`],
    [production, `import 'storybookData/saker';`],
    [production, `import 'storybookData';`],
    [production, `import '../mock';`],
    [production, `import 'steps/uttaksplan/UttaksplanSteg.test';`],
    [production, `import './steps/uttaksplan/UttaksplanSteg.test';`],
    [production, `import '../../planlegger/src/AppContainer';`, pathZoneRule],
    [packageFile, `import '../../../apps/planlegger/src/AppContainer';`, pathZoneRule],
    ['server/src/server.ts', `import '../../apps/planlegger/src/AppContainer';`, pathZoneRule],
    ['server-uinnlogget/src/server.ts', `import '../../apps/planlegger/src/AppContainer';`, pathZoneRule],
    [regler, `import '../../felles/TapteDagerForklaring';`, pathZoneRule],
    [regler, `import '../../liste/UttaksplanListe';`, pathZoneRule],
    [regler, `import '../../kalender/UttaksplanKalender';`, pathZoneRule],
    [production, `import '@navikt/fp-utils/src/foo';`],
    [production, `await import('msw');`],
    [production, `import 'node:test';`],
    [production, `await import('node:test');`],
    [production, `await import('@testing-library/react');`],
    [production, `await import('storybookData/saker');`],
    [production, `await import('steps/uttaksplan/UttaksplanSteg.test');`],
    [production, `await import('@navikt/fp-utils/src/foo');`],
    [production, `if (import.meta.env.MODE === 'mock') { await import('../mock/scenarioer.ts'); }`],
    [testFile, `import '@navikt/fp-utils/src/foo';`],
    [testFile, `await import('@navikt/fp-utils/src/foo');`],
    [bootstrap, `import '../mock/scenarioer.ts';`],
    [bootstrap, `await import('../mock/scenarioer.ts');`],
    [bootstrap, `import '../src/../mock/scenarioer.ts';`],
    [bootstrap, `await import('../src/../mock/scenarioer.ts');`],
    [bootstrap, `await import('@navikt/fp-utils-test/mock');`],
    [bootstrap, `if (import.meta.env.MODE !== 'mock') { ${mockImports} }`],
    [bootstrap, `if (import.meta.env.MODE === 'mock') {} else { ${mockImports} }`],
    [bootstrap, `if (import.meta.env.MODE === 'mock') { await import('msw'); }`],
    [bootstrap, `if (import.meta.env.MODE === 'mock') { await import('../mock/finnesIkke.test.ts'); }`],
    [bootstrap, `if (import.meta.env[MODE] === 'mock') { ${mockImports} }`],
];

const allowed = [
    [packageFile, `import './felles/TapteDagerForklaring'; import './liste/UttaksplanListe';`],
    [regler, `import '../../felles/uttaksplanValidatorer';`],
    [production, `import '@navikt/fp-utils'; import 'steps/uttaksplan/UttaksplanSteg';`],
    [production, `await import('./steps/uttaksplan/UttaksplanSteg');`],
    [testFile, `import 'vitest'; import 'storybookData/saker'; await import('msw');`],
    [bootstrap, `if (import.meta.env.MODE === 'mock') { ${mockImports} }`],
];

async function findImportErrors(file, code) {
    const workspace = Object.keys(eslintByWorkspace).find((path) => file.startsWith(`${path}/`));
    const [result] = await eslintByWorkspace[workspace].lintText(code, { filePath: resolve(repoRoot, file) });
    assert.equal(result.fatalErrorCount, 0, JSON.stringify(result.messages));
    return result.messages.map(({ ruleId }) => ruleId).filter((ruleId) => checkedRuleIds.has(ruleId));
}

for (const [file, code, expectedRuleId] of forbidden) {
    test(`stopper i ${file}: ${code}`, async () => {
        const errors = await findImportErrors(file, code);
        assert.notEqual(errors.length, 0);
        if (expectedRuleId) {
            assert.ok(errors.includes(expectedRuleId), `Forventet ${expectedRuleId}, fikk ${errors.join(', ')}`);
        }
    });
}

for (const [file, code] of allowed) {
    test(`tillater i ${file}: ${code}`, async () => {
        assert.deepEqual(await findImportErrors(file, code), []);
    });
}
