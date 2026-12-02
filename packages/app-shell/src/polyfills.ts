// Vite transpilerer bare syntaks, ikke API-er. Safari 15 (iPhone/iPad som ikke kan få iOS 16) mangler disse.
const definerArrayMetode = (
    navn: 'toSorted' | 'toReversed',
    metode: (this: unknown[], ...args: never[]) => unknown[],
) => {
    if (typeof Array.prototype[navn] !== 'function') {
        // Polyfill må utvide prototypen, og legger bare til metoden når nettleseren mangler den.
        Object.defineProperty(Array.prototype, navn, { value: metode, writable: true, configurable: true }); // NOSONAR
    }
};

export const installerPolyfills = () => {
    definerArrayMetode('toSorted', function (this: unknown[], compareFn?: (a: unknown, b: unknown) => number) {
        return Array.from(this).sort(compareFn);
    });
    definerArrayMetode('toReversed', function (this: unknown[]) {
        return Array.from(this).reverse();
    });
};

installerPolyfills();
