import { cruise } from 'dependency-cruiser';
import extractDepcruiseOptions from 'dependency-cruiser/config-utl/extract-depcruise-options';
import extractTSConfig from 'dependency-cruiser/config-utl/extract-ts-config';
import { existsSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

process.chdir(fileURLToPath(new URL('..', import.meta.url)));

const workspaces = [
    ...['apps', 'packages'].flatMap((mappe) =>
        readdirSync(mappe, { withFileTypes: true })
            .filter((entry) => entry.isDirectory())
            .map((entry) => `${mappe}/${entry.name}`),
    ),
    'server',
    'server-uinnlogget',
].filter((workspace) => existsSync(`${workspace}/package.json`));

const baseOptions = await extractDepcruiseOptions('./.dependency-cruiser.cjs');

const brudd = [];
let antallModuler = 0;

// Hver app har egne tsconfig-paths (f.eks. types/*) som kolliderer med de andre,
// så hver workspace må cruises med sin egen tsconfig.
for (const workspace of workspaces) {
    const tsConfigFil = `${workspace}/tsconfig.json`;
    const harTsConfig = existsSync(tsConfigFil);

    const { output } = await cruise(
        [workspace],
        harTsConfig ? { ...baseOptions, tsConfig: { fileName: tsConfigFil } } : baseOptions,
        {},
        { tsConfig: harTsConfig ? extractTSConfig(tsConfigFil) : undefined },
    );

    antallModuler += output.modules.filter((modul) => modul.source.startsWith(`${workspace}/`)).length;
    brudd.push(...output.summary.violations.filter((violation) => violation.from.startsWith(`${workspace}/`)));
}

for (const { rule, from, to, cycle } of brudd) {
    const sti = cycle ? [from, ...cycle.map(({ name }) => name)].join('\n      → ') : `${from} → ${to}`;
    console.log(`  ${rule.severity} ${rule.name}: ${sti}`);
}

const antallFeil = brudd.filter(({ rule }) => rule.severity === 'error').length;
const antallAdvarsler = brudd.filter(({ rule }) => rule.severity === 'warn').length;

console.log(
    `\n${antallFeil > 0 ? '✖' : '✔'} ${antallFeil} feil, ${antallAdvarsler} advarsler ` +
        `(${workspaces.length} workspaces, ${antallModuler} moduler). Regler: .dependency-cruiser.cjs`,
);

process.exitCode = antallFeil > 0 ? 1 : 0;
