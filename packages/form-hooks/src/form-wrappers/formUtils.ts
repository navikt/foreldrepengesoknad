import dayjs, { Dayjs } from 'dayjs';
import customParseFormat from 'dayjs/plugin/customParseFormat';
import { FieldErrors, FieldValues, Path } from 'react-hook-form';

import { DDMMYYYY_DATE_FORMAT } from '@navikt/fp-constants';

dayjs.extend(customParseFormat);

export type ValidationReturnType = string | null;

const DATO_INPUT_FORMATER = [DDMMYYYY_DATE_FORMAT, 'D.M.YYYY', 'D.MM.YYYY', 'DD.M.YYYY'];
const DATO_INPUT_FORMATER_TOSIFRET_AAR = ['DD.MM.YY', 'D.M.YY', 'D.MM.YY', 'DD.M.YY', 'DDMMYY'];
const MAKS_AAR_FREM_I_TID_FOR_TOSIFRET_AAR = 20;

// dayjs tolker 69–99 som 19xx uansett dagens dato. Vi velger heller 20xx med mindre året da havner langt frem i tid.
const finnFirsifretAar = (tosifretAar: number): number => {
    const aarIDetteAarhundret = 2000 + tosifretAar;
    return aarIDetteAarhundret > dayjs().year() + MAKS_AAR_FREM_I_TID_FOR_TOSIFRET_AAR
        ? aarIDetteAarhundret - 100
        : aarIDetteAarhundret;
};

export const parseDatoInput = (verdi: string): Dayjs => {
    const dato = dayjs(verdi, DATO_INPUT_FORMATER, true);
    if (dato.isValid()) {
        return dato;
    }

    const datoMedTosifretAar = dayjs(verdi, DATO_INPUT_FORMATER_TOSIFRET_AAR, true);
    if (!datoMedTosifretAar.isValid()) {
        return datoMedTosifretAar;
    }

    const aar = finnFirsifretAar(datoMedTosifretAar.year() % 100);
    return dayjs(`${datoMedTosifretAar.format('DD.MM.')}${aar}`, DDMMYYYY_DATE_FORMAT, true);
};

export const getValidationRules = <T>(validate: Array<(value: T) => ValidationReturnType>) =>
    validate.reduce(
        (acc, fn, index) => ({
            ...acc,
            [index]: (value: T) => fn(value) || true,
        }),
        {},
    );

const erVanligObjekt = (value: object): boolean => {
    const prototype: unknown = Object.getPrototypeOf(value);
    return prototype === Object.prototype || prototype === null;
};

/**
 * Fjerner whitespace i start og slutt av alle tekstverdier i skjemaet.
 * Valideringen ignorerer slik whitespace, så verdiene som sendes videre må gjøre det samme.
 * Verdier som ikke er vanlige objekt/lister (Date, File, dayjs og liknende) blir ikke rørt.
 */
export const trimStringValues = <T>(values: T): T => {
    if (typeof values === 'string') {
        return values.trim() as T;
    }

    if (Array.isArray(values)) {
        return values.map(trimStringValues) as T;
    }

    if (values !== null && typeof values === 'object' && erVanligObjekt(values)) {
        return Object.fromEntries(
            Object.entries(values).map(([key, value]) => [key, trimStringValues(value)]),
        ) as unknown as T;
    }

    return values;
};

export const getError = <T extends FieldValues>(
    errors: FieldErrors<T>,
    name: (string | undefined) & Path<T>,
): string | undefined => {
    const error = name
        .split('.')
        .reduce<unknown>(
            (node, key) => (node && typeof node === 'object' ? (node as Record<string, unknown>)[key] : undefined),
            errors,
        );

    if (error && typeof error === 'object' && 'message' in error) {
        const { message } = error as { message?: unknown };
        return typeof message === 'string' ? message : undefined;
    }

    return undefined;
};
