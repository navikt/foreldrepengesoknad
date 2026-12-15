import { IntlShape } from 'react-intl';
import { describe, expect, it } from 'vitest';

import { validateStillingsprosentEnDelvisPeriode } from './tilretteleggingValidation';

const intl = { formatMessage: ({ id }: { id: string }) => id } as unknown as IntlShape;

describe('validateStillingsprosentEnDelvisPeriode', () => {
    it.each(['-', '.', ','])('avviser %j som ikke er et tall', (value) => {
        expect(validateStillingsprosentEnDelvisPeriode(intl, undefined, [])(value)).toBe(
            'valideringsfeil.stillingsprosent.måVæreEtTall',
        );
    });
});
