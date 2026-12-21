import { getFloatFromString } from '@navikt/fp-utils';

// Feltet lagrer verdien som streng med norsk desimalkomma (f.eks. "50000,5"), og Number() gir da NaN.
export const tilMånedslønn = (verdi: number | string | undefined): number | undefined =>
    verdi === undefined ? undefined : getFloatFromString(String(verdi));
