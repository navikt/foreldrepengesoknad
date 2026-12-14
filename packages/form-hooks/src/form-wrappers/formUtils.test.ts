import { FieldErrors } from 'react-hook-form';

import { ValidationReturnType, getError, getValidationRules, parseDatoInput, trimStringValues } from './formUtils';

interface TestForm {
    navn: string;
    adresse: {
        gate: string;
    };
    barn: Array<{
        navn: string;
    }>;
}

describe('getError', () => {
    it('skal returnere feilmelding for et felt på øverste nivå', () => {
        const errors = {
            navn: { type: 'required', message: 'Påkrevd' },
        } as FieldErrors<TestForm>;

        expect(getError(errors, 'navn')).toBe('Påkrevd');
    });

    it('skal returnere feilmelding for et nøstet felt', () => {
        const errors = {
            adresse: { gate: { type: 'required', message: 'Mangler gate' } },
        } as FieldErrors<TestForm>;

        expect(getError(errors, 'adresse.gate')).toBe('Mangler gate');
    });

    it('skal returnere feilmelding for et felt i en liste', () => {
        const errors = {
            barn: [{ navn: { type: 'required', message: 'Navn mangler' } }],
        } as FieldErrors<TestForm>;

        expect(getError(errors, 'barn.0.navn')).toBe('Navn mangler');
    });

    it('skal returnere undefined når feltet ikke har feil', () => {
        const errors = {} as FieldErrors<TestForm>;

        expect(getError(errors, 'navn')).toBeUndefined();
    });

    it('skal returnere undefined når deler av stien finnes, men løvnoden mangler', () => {
        const errors = {
            adresse: {},
        } as FieldErrors<TestForm>;

        expect(getError(errors, 'adresse.gate')).toBeUndefined();
    });
});

describe('getValidationRules', () => {
    it('skal lage en regel per valideringsfunksjon, indeksert på posisjon', () => {
        const ikkeTom = (value: string): ValidationReturnType => (value ? null : 'Påkrevd');
        const minstTreTegn = (value: string): ValidationReturnType => (value.length >= 3 ? null : 'For kort');

        const rules = getValidationRules([ikkeTom, minstTreTegn]) as Record<
            string,
            (value: string) => ValidationReturnType | true
        >;

        expect(Object.keys(rules)).toEqual(['0', '1']);
    });

    it('skal returnere true når valideringsfunksjonen ikke gir feil', () => {
        const ikkeTom = (value: string): ValidationReturnType => (value ? null : 'Påkrevd');

        const rules = getValidationRules([ikkeTom]) as Record<string, (value: string) => ValidationReturnType | true>;

        expect(rules['0']?.('noe')).toBe(true);
    });

    it('skal returnere feilmeldingen når valideringsfunksjonen gir feil', () => {
        const ikkeTom = (value: string): ValidationReturnType => (value ? null : 'Påkrevd');

        const rules = getValidationRules([ikkeTom]) as Record<string, (value: string) => ValidationReturnType | true>;

        expect(rules['0']?.('')).toBe('Påkrevd');
    });
});

describe('trimStringValues', () => {
    it('skal fjerne whitespace i start og slutt av en tekstverdi', () => {
        expect(trimStringValues('  Ola  ')).toBe('Ola');
    });

    it('skal fjerne whitespace i nøstede objekt og lister', () => {
        const values = {
            navn: ' Ola ',
            adresse: { gate: ' Storgata 1\n' },
            barn: [{ navn: ' Kari ' }],
        };

        expect(trimStringValues(values)).toEqual({
            navn: 'Ola',
            adresse: { gate: 'Storgata 1' },
            barn: [{ navn: 'Kari' }],
        });
    });

    it('skal ikke endre verdier som ikke er tekst', () => {
        const values = { antall: 2, erSant: true, ingenting: null, udefinert: undefined };

        expect(trimStringValues(values)).toEqual(values);
    });

    it('skal la objekt som ikke er vanlige objekt være urørt', () => {
        const dato = new Date('2024-01-01');
        const fil = new File([''], 'test.pdf');

        const result = trimStringValues({ dato, vedlegg: [{ file: fil, navn: ' test.pdf ' }] });

        expect(result.dato).toBe(dato);
        expect(result.vedlegg[0]?.file).toBe(fil);
        expect(result.vedlegg[0]?.navn).toBe('test.pdf');
    });
});

describe('parseDatoInput', () => {
    beforeEach(() => {
        vi.useFakeTimers();
        vi.setSystemTime(new Date('2026-12-03'));
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it.each([
        ['02.06.2026', '2026-06-02'],
        ['2.6.2026', '2026-06-02'],
        ['020626', '2026-06-02'],
        ['02.06.26', '2026-06-02'],
        ['2.6.26', '2026-06-02'],
        ['01.01.46', '2046-01-01'],
        ['01.01.47', '1947-01-01'],
        ['010165', '1965-01-01'],
        ['29.02.00', '2000-02-29'],
    ])('skal tolke %s som %s', (input, forventet) => {
        expect(parseDatoInput(input).format('YYYY-MM-DD')).toBe(forventet);
    });

    it.each(['31.02.26', '0206', '02062', '29.02.25', '1.2.3'])('skal avvise %s', (input) => {
        expect(parseDatoInput(input).isValid()).toBe(false);
    });
});
