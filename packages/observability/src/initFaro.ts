import { init } from '@nais/apm';

import {
    BROWSER_EXTENSION_TIMEOUT_PATTERN,
    DOM_OVERSETTELSE_FEIL,
    type StackFrame,
    harBrowserExtensionTimeoutStacktrace,
    harUtenforstaendeKodeOpprinnelse,
} from './filterUtils';

type ExceptionPayload = {
    type?: string;
    value?: string;
    stacktrace?: {
        frames?: StackFrame[];
    };
};

type FaroItem = {
    type?: string;
    payload?: ExceptionPayload;
};

type ExceptionItem = FaroItem & {
    type: 'exception';
    payload: ExceptionPayload;
};

type TransportItem = Parameters<NonNullable<NonNullable<Parameters<typeof init>[0]>['beforeSend']>>[0];

// Søkestreng og fragment kan inneholde personopplysninger, så bare ruten sendes
const pageMetaUtenSøkOgFragment = () => ({
    page: {
        url: `${location.origin}${location.pathname}`,
    },
});

type Strengkart = Record<string, string>;

const utenSøkOgFragment = (verdier: Strengkart) =>
    Object.fromEntries(
        Object.entries(verdier).map(([nøkkel, verdi]) => [
            nøkkel,
            verdi.replace(/^(https?:\/\/[^?#]*)[?#].*$/is, '$1'),
        ]),
    );

// Hendelser som faro.performance.navigation har også hele adressen, f.eks. i attributtet name
const fjernSøkOgFragmentFraHendelser = (item: TransportItem): TransportItem => {
    const { attributes, context } = item.payload as { attributes?: Strengkart; context?: Strengkart };
    if (!attributes && !context) {
        return item;
    }

    return {
        ...item,
        payload: {
            ...item.payload,
            ...(attributes && { attributes: utenSøkOgFragment(attributes) }),
            ...(context && { context: utenSøkOgFragment(context) }),
        },
    };
};

// Feilmeldinger fra f.eks. fetch og React Router kan inneholde hele adresser, også relative
const ORD_I_FEILMELDING = /[^\s"'`<>]+/g;
const ADRESSESTART = /https?:\/\/|\//i;

const utenSøkOgFragmentIOrd = (ord: string) => {
    const start = ord.search(ADRESSESTART);
    if (start === -1) {
        return ord;
    }

    const slutt = ord.slice(start).search(/[?#]/);
    return slutt === -1 ? ord : ord.slice(0, start + slutt);
};

const fjernSøkOgFragmentFraFeilmelding = <T extends ExceptionItem>(item: T): T => {
    const { value } = item.payload;
    const renset = value?.replace(ORD_I_FEILMELDING, utenSøkOgFragmentIOrd);
    if (renset === value) {
        return item;
    }

    return { ...item, payload: { ...item.payload, value: renset } };
};

export const initFaro = () => {
    if (import.meta.env.MODE === 'development') {
        return;
    }

    init({
        faro: {
            metas: [pageMetaUtenSøkOgFragment],
        },
        beforeSend: (item) => {
            if (!erExceptionItem(item)) {
                return fjernSøkOgFragmentFraHendelser(item);
            }

            if (feilVarSomFølgeAvEn401Handling(item)) {
                return null;
            }

            if (feilUtenOpprinnelseIVårKode(item)) {
                return null;
            }

            if (feilFraBrowserExtensions(item)) {
                return null;
            }

            if (feilFraDomOversettelse(item)) {
                return null;
            }

            if (feilFraHasFocus(item)) {
                return null;
            }

            return fjernSøkOgFragmentFraHendelser(fjernSøkOgFragmentFraFeilmelding(item));
        },
    });
};

/**
 * 401 skaper mye støy da det er naturlig at folk sine sesjoner utløper.
 * De blir da automatisk redirected til login, og ser ikke feilen engang.
 *
 * @nais/apm eksponerer ikke breadcrumbs i beforeSend, så vi sjekker feilmeldingstype og -verdi direkte.
 */
const feilVarSomFølgeAvEn401Handling = (item: ExceptionItem): boolean => {
    const { type, value } = item.payload;

    const unauthorizedPattern = /\b401\b|unauthorized/i;

    return (type ? unauthorizedPattern.test(type) : false) || (value ? unauthorizedPattern.test(value) : false);
};

/**
 * Sjekker om exception har stacktrace uten opprinnelse i vår kode.
 * Delegerer til felles harUtenforstaendeKodeOpprinnelse.
 */
const feilUtenOpprinnelseIVårKode = (item: ExceptionItem): boolean => {
    const frames = item.payload.stacktrace?.frames;
    return frames ? harUtenforstaendeKodeOpprinnelse(frames) : false;
};

/**
 * Nettleserutvidelser (f.eks. taleassistenter og Microsoft Editor-tillegget i Edge) genererer mange
 * "Request timeout ..."-feil, som "...Distributor.getValue", "isPredictionAvailable", "isMathOcrAvailable",
 * "isDictateAvailable", "getDictionariesByLanguageId" og "DefineExpirationForLanguagePacks.getValue".
 * Disse er ikke våre feil, og vi vil ikke ha dem i @nais/apm/Faro.
 */
const feilFraBrowserExtensions = (item: ExceptionItem): boolean => {
    const { type, value, stacktrace } = item.payload;

    if (
        (type && BROWSER_EXTENSION_TIMEOUT_PATTERN.test(type)) ||
        (value && BROWSER_EXTENSION_TIMEOUT_PATTERN.test(value))
    ) {
        return true;
    }

    return stacktrace?.frames ? harBrowserExtensionTimeoutStacktrace(stacktrace.frames) : false;
};

const feilFraDomOversettelse = (item: ExceptionItem): boolean => {
    return item.payload.value ? DOM_OVERSETTELSE_FEIL.test(item.payload.value) : false;
};

const HAS_FOCUS_FEIL = /\b(window|globalThis|self)\.hasFocus is not a function/i;

const feilFraHasFocus = (item: ExceptionItem): boolean => {
    return item.payload.value ? HAS_FOCUS_FEIL.test(item.payload.value) : false;
};

const erExceptionItem = (item: unknown): item is ExceptionItem => {
    if (!item || typeof item !== 'object') {
        return false;
    }

    const faroItem = item as FaroItem;
    return faroItem.type === 'exception';
};
