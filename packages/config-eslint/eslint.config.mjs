import eslintReact from '@eslint-react/eslint-plugin';
import pluginJs from '@eslint/js';
import browsers from '@navikt/browserslist-config-public';
import vitest from '@vitest/eslint-plugin';
import eslintConfigPrettier from 'eslint-config-prettier';
import compat from 'eslint-plugin-compat';
import * as importPlugin from 'eslint-plugin-import-x';
import reactYouMightNotNeedAnEffect from 'eslint-plugin-react-you-might-not-need-an-effect';
import storybook from 'eslint-plugin-storybook';
import eslintPluginUnicorn from 'eslint-plugin-unicorn';
import globals from 'globals';
import tseslint from 'typescript-eslint';

import importBoundariesConfigs, {
    publicApiPattern,
    sourceExtensions,
    sourceFilesGlob,
} from './configs/import-boundaries.mjs';

const OFF = 0;
const ERROR = 2;

const importExtensions = sourceExtensions.map((extension) => `.${extension}`);

const IGNORED_UNICORN_RULES = {
    'unicorn/consistent-boolean-name': OFF,
    'unicorn/consistent-function-scoping': OFF,
    'unicorn/filename-case': OFF,
    'unicorn/max-nested-calls': OFF,
    'unicorn/name-replacements': OFF,
    'unicorn/no-array-callback-reference': OFF,
    'unicorn/no-asterisk-prefix-in-documentation-comments': OFF,
    'unicorn/no-nested-ternary': OFF,
    'unicorn/no-null': OFF,
    'unicorn/no-top-level-side-effects': OFF,
    'unicorn/prefer-logical-operator-over-ternary': OFF,
    'unicorn/prefer-minimal-ternary': OFF,
    'unicorn/prefer-smaller-scope': OFF,
    'unicorn/prefer-ternary': OFF,
    'unicorn/prevent-abbreviations': OFF,
};

export const unicornConfig = [
    eslintPluginUnicorn.configs.recommended,
    eslintConfigPrettier,
    {
        rules: IGNORED_UNICORN_RULES,
    },
];

export default [
    {
        files: [sourceFilesGlob],
        plugins: {
            vitest,
        },
        settings: {
            'import-x/extensions': importExtensions,
            'import-x/resolver': {
                node: {
                    extensions: importExtensions,
                    extensionAlias: { '.js': ['.js', '.ts', '.tsx'], '.jsx': ['.jsx', '.tsx'] },
                    preserveSymlinks: false,
                },
            },
        },
        languageOptions: { globals: globals.browser },
    },
    {
        ...compat.configs['flat/recommended'],
        files: ['src/**/*.{js,mjs,cjs,ts,jsx,tsx}'],
        ignores: ['**/*.{test,spec}.{js,mjs,cjs,ts,jsx,tsx}'],
        settings: {
            browsers,
            polyfills: ['Array.toSorted', 'Array.toReversed'],
        },
    },
    pluginJs.configs.recommended,
    ...tseslint.configs.recommendedTypeChecked,
    {
        languageOptions: {
            parserOptions: {
                projectService: '../config-typescript/tsconfig.json',
                tsconfigRootDir: import.meta.dirname,
            },
        },
    },
    ...storybook.configs['flat/recommended'],
    eslintReact.configs['recommended-typescript'],
    {
        plugins: {
            'import-x': importPlugin,
        },
    },
    reactYouMightNotNeedAnEffect.configs.recommended,
    eslintConfigPrettier,
    {
        rules: {
            ...vitest.configs.recommended.rules,
            eqeqeq: [ERROR, 'always'],
            curly: [ERROR, 'all'],
            'max-len': [ERROR, 160],
            'no-console': ERROR,
            'no-debugger': ERROR,
            'import-x/no-duplicates': ERROR,
            'import-x/no-unresolved': OFF,
            'import-x/named': OFF,
            'vitest/no-disabled-tests': ERROR,
            // Delte assert-hjelparar (t.d. UU-sjekken i @navikt/fp-utils-test) tel som assertions.
            'vitest/expect-expect': [ERROR, { assertFunctionNames: ['expect', 'forventIngenUuFeil'] }],
            '@typescript-eslint/no-restricted-types': [
                'error',
                {
                    types: {
                        'React.FC': {
                            message:
                                'Useless and has some drawbacks, see https://github.com/facebook/create-react-app/pull/8177',
                        },
                        FC: {
                            message:
                                'Useless and has some drawbacks, see https://github.com/facebook/create-react-app/pull/8177',
                        },
                        'React.FunctionComponent': {
                            message:
                                'Useless and has some drawbacks, see https://github.com/facebook/create-react-app/pull/8177',
                        },
                        FunctionComponent: {
                            message:
                                'Useless and has some drawbacks, see https://github.com/facebook/create-react-app/pull/8177',
                        },
                    },
                },
            ],

            // Note: you must disable the base rule as it can report incorrect errors
            'no-use-before-define': OFF,
            '@typescript-eslint/no-use-before-define': [OFF],
            'no-shadow': OFF,
            '@typescript-eslint/no-shadow': [ERROR],
            'no-unused-vars': OFF,
            '@typescript-eslint/no-unused-vars': [ERROR, { ignoreRestSiblings: true }],
            'no-duplicate-imports': ERROR,
            'no-restricted-imports': [ERROR, { patterns: [publicApiPattern] }],
            '@typescript-eslint/array-type': [ERROR, { default: 'array-simple' }],
            '@typescript-eslint/ban-ts-comment': ERROR,
            'import-x/no-default-export': ERROR,
            '@eslint-react/rules-of-hooks': ERROR,
            '@eslint-react/set-state-in-effect': ERROR,
            '@eslint-react/exhaustive-deps': OFF,
            '@eslint-react/unsupported-syntax': OFF,

            // TODO (TOR) Ignorert inntil videre grunnet kost/nytte
            '@typescript-eslint/no-explicit-any': OFF,
        },
    },
    ...importBoundariesConfigs,
    {
        files: ['**/*.stories.tsx', 'eslint.config.mjs'],
        rules: {
            'import-x/no-default-export': OFF,
            '@eslint-react/rules-of-hooks': OFF,
        },
    },
    {
        files: ['**/*.test.{ts,tsx}', '**/*.spec.{ts,tsx}'],
        rules: {
            '@typescript-eslint/no-unsafe-assignment': OFF,
            '@typescript-eslint/no-unsafe-argument': OFF,
            '@typescript-eslint/no-unsafe-member-access': OFF,
            '@typescript-eslint/no-unsafe-call': OFF,
            '@typescript-eslint/no-unsafe-return': OFF,
        },
    },
];
