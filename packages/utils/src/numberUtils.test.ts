import { describe, expect, it } from 'vitest';

import { getFloatFromString, getNumberFromNumberInputValue } from './numberUtils';

const BLANKE_VERDIER = ['', ' ', '   ', '\t', '\u00a0'];
const IKKE_ENDELIGE_VERDIER = ['Infinity', '-Infinity', 'NaN'];

describe('numberUtils', () => {
    describe('getFloatFromString', () => {
        it.each(BLANKE_VERDIER)('returnerer undefined for blank verdi %j', (value) => {
            expect(getFloatFromString(value)).toBeUndefined();
        });

        it.each(IKKE_ENDELIGE_VERDIER)('returnerer undefined for %s', (value) => {
            expect(getFloatFromString(value)).toBeUndefined();
        });

        it('returnerer undefined for undefined, tekst og bare minus', () => {
            expect(getFloatFromString(undefined)).toBeUndefined();
            expect(getFloatFromString('abc')).toBeUndefined();
            expect(getFloatFromString('-')).toBeUndefined();
        });

        it('returnerer 0 for eksplisitt null', () => {
            expect(getFloatFromString('0')).toBe(0);
            expect(getFloatFromString(' 0 ')).toBe(0);
        });

        it('godtar desimalkomma, punktum, minus og tusenskilletegn', () => {
            expect(getFloatFromString('50,5')).toBe(50.5);
            expect(getFloatFromString('50.5')).toBe(50.5);
            expect(getFloatFromString('-10')).toBe(-10);
            expect(getFloatFromString('600 000')).toBe(600000);
            expect(getFloatFromString('600\u00a0000')).toBe(600000);
        });

        it('returnerer undefined for flere desimalskilletegn', () => {
            expect(getFloatFromString('1,2,3')).toBeUndefined();
        });
    });

    describe('getNumberFromNumberInputValue', () => {
        it.each(BLANKE_VERDIER)('returnerer undefined for blank verdi %j', (value) => {
            expect(getNumberFromNumberInputValue(value)).toBeUndefined();
        });

        it.each(IKKE_ENDELIGE_VERDIER)('returnerer undefined for %s', (value) => {
            expect(getNumberFromNumberInputValue(value)).toBeUndefined();
        });

        it('returnerer undefined for undefined og tekst', () => {
            expect(getNumberFromNumberInputValue(undefined)).toBeUndefined();
            expect(getNumberFromNumberInputValue('abc')).toBeUndefined();
        });

        it('returnerer 0 for eksplisitt null', () => {
            expect(getNumberFromNumberInputValue('0')).toBe(0);
            expect(getNumberFromNumberInputValue(' 0 ')).toBe(0);
        });

        it('godtar desimalkomma, punktum og minus', () => {
            expect(getNumberFromNumberInputValue('0,5')).toBe(0.5);
            expect(getNumberFromNumberInputValue('50.5')).toBe(50.5);
            expect(getNumberFromNumberInputValue('-10')).toBe(-10);
        });

        it('godtar ikke tusenskilletegn', () => {
            expect(getNumberFromNumberInputValue('600 000')).toBeUndefined();
            expect(getNumberFromNumberInputValue('600\u00a0000')).toBeUndefined();
        });
    });
});
