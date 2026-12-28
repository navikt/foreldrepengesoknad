import { ESLint } from 'eslint';
import assert from 'node:assert/strict';
import { resolve } from 'node:path';
import { test } from 'node:test';

const appPath = resolve(import.meta.dirname, '../../../apps/foreldrepengesoknad');
const eslint = new ESLint({ cwd: appPath });
const importRules = new Set([
    'import-x/no-relative-packages',
    'import-x/no-restricted-paths',
    'no-restricted-imports',
    'no-restricted-syntax',
]);

const production = 'src/AppContainer.tsx';
const bootstrap = 'src/bootstrap.tsx';
const testFile = 'src/steps/uttaksplan/UttaksplanSteg.test.tsx';
const mockImports = `await import('@navikt/fp-utils-test/mock'); await import('../mock/scenarioer.ts');`;

const forbidden = [
    [production, `import 'vitest';`],
    [production, `import 'storybookData/saker';`],
    [production, `import 'storybookData';`],
    [production, `import '../mock';`],
    [production, `import 'steps/uttaksplan/UttaksplanSteg.test';`],
    [production, `import './steps/uttaksplan/UttaksplanSteg.test';`],
    [production, `import '../../planlegger/src/AppContainer';`],
    [production, `import '@navikt/fp-utils/src/foo';`],
    [production, `await import('msw');`],
    [production, `await import('@testing-library/react');`],
    [production, `await import('storybookData/saker');`],
    [production, `await import('steps/uttaksplan/UttaksplanSteg.test');`],
    [production, `await import('@navikt/fp-utils/src/foo');`],
    [production, `if (import.meta.env.MODE === 'mock') { await import('../mock/scenarioer.ts'); }`],
    [testFile, `import '@navikt/fp-utils/src/foo';`],
    [testFile, `await import('@navikt/fp-utils/src/foo');`],
    [bootstrap, `import '../mock/scenarioer.ts';`],
    [bootstrap, `await import('../mock/scenarioer.ts');`],
    [bootstrap, `await import('@navikt/fp-utils-test/mock');`],
    [bootstrap, `if (import.meta.env.MODE !== 'mock') { ${mockImports} }`],
    [bootstrap, `if (import.meta.env.MODE === 'mock') {} else { ${mockImports} }`],
    [bootstrap, `if (import.meta.env.MODE === 'mock') { await import('msw'); }`],
    [bootstrap, `if (import.meta.env.MODE === 'mock') { await import('../mock/finnesIkke.test.ts'); }`],
    [bootstrap, `if (import.meta.env[MODE] === 'mock') { ${mockImports} }`],
];

const allowed = [
    [production, `import '@navikt/fp-utils'; import 'steps/uttaksplan/UttaksplanSteg';`],
    [production, `await import('./steps/uttaksplan/UttaksplanSteg');`],
    [testFile, `import 'vitest'; import 'storybookData/saker'; await import('msw');`],
    [bootstrap, `if (import.meta.env.MODE === 'mock') { ${mockImports} }`],
];

async function findImportErrors(file, code) {
    const [result] = await eslint.lintText(code, { filePath: resolve(appPath, file) });
    assert.equal(result.fatalErrorCount, 0, JSON.stringify(result.messages));
    return result.messages.filter(({ ruleId }) => importRules.has(ruleId));
}

for (const [file, code] of forbidden) {
    test(`stopper i ${file}: ${code}`, async () => {
        assert.notEqual((await findImportErrors(file, code)).length, 0);
    });
}

for (const [file, code] of allowed) {
    test(`tillater i ${file}: ${code}`, async () => {
        assert.deepEqual(await findImportErrors(file, code), []);
    });
}
