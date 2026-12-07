import eslintConfig from '@navikt/fp-config-eslint';

export default [
    ...eslintConfig,
    {
        rules: {
            'compat/compat': 'off',
        },
    },
];
