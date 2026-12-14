import { IntlShape } from 'react-intl';
import { describe, expect, it } from 'vitest';

import { validateStillingsprosentPåPerioder } from './perioderValidation';

const intl = { formatMessage: ({ id }: { id: string }) => id } as unknown as IntlShape;

describe('validateStillingsprosentPåPerioder', () => {
    it.each(['-', '.', ','])('avviser %j som ikke er et tall', (value) => {
        expect(validateStillingsprosentPåPerioder(intl, false, undefined, [], 100)(value)).toBe(
            'valideringsfeil.stillingsprosent.måVæreEtTall',
        );
    });
});
