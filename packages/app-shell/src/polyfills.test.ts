import { afterEach, describe, expect, it } from 'vitest';

import { installerPolyfills } from './polyfills';

const originalToSorted = Array.prototype.toSorted;
const originalToReversed = Array.prototype.toReversed;

const installerUtenNativeMetoder = () => {
    Reflect.deleteProperty(Array.prototype, 'toSorted');
    Reflect.deleteProperty(Array.prototype, 'toReversed');
    installerPolyfills();
};

describe('polyfills', () => {
    afterEach(() => {
        Object.defineProperty(Array.prototype, 'toSorted', {
            value: originalToSorted,
            writable: true,
            configurable: true,
        });
        Object.defineProperty(Array.prototype, 'toReversed', {
            value: originalToReversed,
            writable: true,
            configurable: true,
        });
    });

    it('skal sortere en kopi med toSorted uten å endre originalen', () => {
        installerUtenNativeMetoder();
        const liste = [3, 10, 1];

        expect(Array.prototype.toSorted).not.toBe(originalToSorted);
        expect(liste.toSorted()).toEqual([1, 10, 3]);
        expect(liste.toSorted((a, b) => a - b)).toEqual([1, 3, 10]);
        expect(liste).toEqual([3, 10, 1]);
    });

    it('skal reversere en kopi med toReversed uten å endre originalen', () => {
        installerUtenNativeMetoder();
        const liste = [1, 2, 3];

        expect(liste.toReversed()).toEqual([3, 2, 1]);
        expect(liste).toEqual([1, 2, 3]);
    });

    it('skal ikke overskrive native metoder', () => {
        installerPolyfills();

        expect(Array.prototype.toSorted).toBe(originalToSorted);
        expect(Array.prototype.toReversed).toBe(originalToReversed);
    });

    it('skal ikke gjøre metodene enumerable', () => {
        installerUtenNativeMetoder();

        expect(Object.keys(Array.prototype)).toEqual([]);
    });
});
