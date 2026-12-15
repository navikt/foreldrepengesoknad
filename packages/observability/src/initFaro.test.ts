import { init } from '@nais/apm';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { initFaro } from './initFaro';

vi.mock('@nais/apm', () => ({
    init: vi.fn(),
}));

const TOM_META = {};

type ExceptionItem = {
    type: 'exception';
    payload: {
        timestamp: string;
        type: string;
        value: string;
        stacktrace?: {
            frames?: Array<{ filename?: string; function?: string }>;
        };
    };
    meta: Record<string, unknown>;
};

describe('initFaro', () => {
    afterEach(() => {
        vi.unstubAllEnvs();
        vi.unstubAllGlobals();
        vi.clearAllMocks();
    });

    describe('init-kall', () => {
        it('setter opp @nais/apm med beforeSend', () => {
            vi.stubGlobal('location', { href: 'https://www.nav.no/foreldrepenger/soknad' });

            initFaro();

            expect(init).toHaveBeenCalledTimes(1);
            expect(init).toHaveBeenCalledWith(
                expect.objectContaining({
                    beforeSend: expect.any(Function),
                    faro: expect.objectContaining({
                        metas: expect.any(Array),
                    }),
                }),
            );
        });

        it('hopper over initialisering i development-modus', () => {
            vi.stubEnv('MODE', 'development');

            initFaro();

            expect(init).not.toHaveBeenCalled();
        });
    });

    describe('beforeSend – 401-filter (feilVarSomFølgeAvEn401Handling)', () => {
        it('beholder exceptions uten 401-relatert innhold', () => {
            vi.stubGlobal('location', { href: 'https://www.nav.no/foreldrepenger/soknad' });
            initFaro();

            const beforeSend = hentBeforeSend();

            const exceptionItem = lagExceptionItem({
                type: 'TypeError',
                value: 'Cannot read properties of undefined',
            });

            const resultat = beforeSend(exceptionItem);
            expect(resultat).toBe(exceptionItem);
        });

        it.each([
            { beskrivelse: '"401" i value', type: 'HTTPError', value: 'HTTP 401 Unauthorized' },
            { beskrivelse: '"401" i type', type: 'Error 401', value: 'Noe gikk galt' },
            { beskrivelse: '"Unauthorized" i value', type: 'Error', value: 'Unauthorized' },
        ])('filtrerer bort exception med $beskrivelse', ({ type, value }) => {
            vi.stubGlobal('location', { href: 'https://www.nav.no/foreldrepenger/soknad' });
            initFaro();

            const beforeSend = hentBeforeSend();

            const exceptionItem = lagExceptionItem({ type, value });

            const resultat = beforeSend(exceptionItem);
            expect(resultat).toBeNull();
        });

        it('slipper gjennom andre event-typer (log, trace, etc)', () => {
            vi.stubGlobal('location', { href: 'https://www.nav.no/foreldrepenger/soknad' });
            initFaro();

            const beforeSend = hentBeforeSend();

            const logItem = {
                type: 'log',
                payload: { message: 'Hei', level: 'info' },
                meta: TOM_META,
            };

            const resultat = beforeSend(logItem);
            expect(resultat).toBe(logItem);
        });
    });

    describe('beforeSend – dekoratør-filter (feilUtenOpprinnelseIVårKode)', () => {
        it('filtrerer bort feil som bare har stackframes fra dekoratøren', () => {
            vi.stubGlobal('location', { href: 'https://www.nav.no/foreldrepenger/soknad' });
            initFaro();

            const beforeSend = hentBeforeSend();

            const exceptionItem = lagExceptionItem({
                type: 'TypeError',
                value: 'Cannot read properties of null',
                stacktrace: {
                    frames: [
                        {
                            filename:
                                'https://www.nav.no/foreldrepenger/soknad/assets/personbruker/decorator-next-CdDeSDeS.js',
                            function: 'render',
                        },
                        {
                            filename:
                                'https://www.nav.no/foreldrepenger/soknad/assets/personbruker/decorator-next-CdDeSDeS.js',
                            function: 'createComponent',
                        },
                    ],
                },
            });

            const resultat = beforeSend(exceptionItem);
            expect(resultat).toBeNull();
        });

        it('beholder feil med stackframes fra vår kode', () => {
            vi.stubGlobal('location', { href: 'https://www.nav.no/foreldrepenger/soknad' });
            initFaro();

            const beforeSend = hentBeforeSend();

            const exceptionItem = lagExceptionItem({
                type: 'TypeError',
                value: 'Cannot read properties of null',
                stacktrace: {
                    frames: [
                        {
                            filename: 'https://www.nav.no/foreldrepenger/soknad/assets/index-BmDeSDeS.js',
                            function: 'Foreldrepengeoversikt',
                        },
                    ],
                },
            });

            const resultat = beforeSend(exceptionItem);
            expect(resultat).toBe(exceptionItem);
        });
    });

    describe('beforeSend – nettleserutvidelse-filter (feilFraBrowserExtensions)', () => {
        it('filtrerer bort Request timeout *Distributor.getValue', () => {
            vi.stubGlobal('location', { href: 'https://www.nav.no/foreldrepenger/soknad' });
            initFaro();

            const beforeSend = hentBeforeSend();

            const exceptionItem = lagExceptionItem({
                type: 'UnhandledRejection',
                value: 'Non-Error promise rejection captured with value: Request timeout appSettingsDistributor.getValue',
            });

            const resultat = beforeSend(exceptionItem);
            expect(resultat).toBeNull();
        });

        it('filtrerer bort Distributor-feil via stacktrace', () => {
            vi.stubGlobal('location', { href: 'https://www.nav.no/foreldrepenger/soknad' });
            initFaro();

            const beforeSend = hentBeforeSend();

            const exceptionItem = lagExceptionItem({
                type: 'UnhandledRejection',
                value: 'Non-Error promise rejection',
                stacktrace: {
                    frames: [
                        {
                            filename: 'Request timeout speechVoicesDistributor.getValue',
                            function: '?',
                        },
                    ],
                },
            });

            const resultat = beforeSend(exceptionItem);
            expect(resultat).toBeNull();
        });

        it.each([
            'Non-Error promise rejection captured with value: Request timeout isPredictionAvailable',
            'Non-Error promise rejection captured with value: Request timeout isMathOcrAvailable',
            'Non-Error promise rejection captured with value: Request timeout getDictionariesByLanguageId',
            'Non-Error promise rejection captured with value: Request timeout isDictateAvailable',
            'Non-Error promise rejection captured with value: Request timeout DefineExpirationForLanguagePacks.getValue',
        ])('filtrerer bort "Request timeout"-feil fra Microsoft Editor-tillegget: %s', (value) => {
            vi.stubGlobal('location', { href: 'https://www.nav.no/foreldrepenger/soknad' });
            initFaro();

            const beforeSend = hentBeforeSend();

            const exceptionItem = lagExceptionItem({
                type: 'UnhandledRejection',
                value,
            });

            const resultat = beforeSend(exceptionItem);
            expect(resultat).toBeNull();
        });

        it('beholder vanlige feil', () => {
            vi.stubGlobal('location', { href: 'https://www.nav.no/foreldrepenger/soknad' });
            initFaro();

            const beforeSend = hentBeforeSend();

            const exceptionItem = lagExceptionItem({
                type: 'Error',
                value: 'Vanlig feil i applikasjonen',
            });

            const resultat = beforeSend(exceptionItem);
            expect(resultat).toBe(exceptionItem);
        });
    });

    describe('beforeSend – støyfilter (dom-oversettelse og hasFocus)', () => {
        it('filtrerer bort removeChild/insertBefore-feil fra oversettelsesverktøy', () => {
            vi.stubGlobal('location', { href: 'https://www.nav.no/foreldrepenger/soknad' });
            initFaro();

            const beforeSend = hentBeforeSend();

            const exceptionItem = lagExceptionItem({
                type: 'NotFoundError',
                value: "Failed to execute 'removeChild' on 'Node': The node to be removed is not a child of this node.",
            });

            const resultat = beforeSend(exceptionItem);
            expect(resultat).toBeNull();
        });

        it('filtrerer bort hasFocus-feil injisert av browser/webview', () => {
            vi.stubGlobal('location', { href: 'https://www.nav.no/foreldrepenger/soknad' });
            initFaro();

            const beforeSend = hentBeforeSend();

            const exceptionItem = lagExceptionItem({
                type: 'TypeError',
                value: "window.hasFocus is not a function. (In 'window.hasFocus()', 'window.hasFocus' is undefined)",
            });

            const resultat = beforeSend(exceptionItem);
            expect(resultat).toBeNull();
        });

        it('beholder legitime hasFocus-feil fra vår egen kode', () => {
            vi.stubGlobal('location', { href: 'https://www.nav.no/foreldrepenger/soknad' });
            initFaro();

            const beforeSend = hentBeforeSend();

            const exceptionItem = lagExceptionItem({
                type: 'TypeError',
                value: 'fokusHaandterer.hasFocus is not a function',
            });

            const resultat = beforeSend(exceptionItem);
            expect(resultat).toBe(exceptionItem);
        });
    });

    describe('beforeSend – adresser i feilmeldingen', () => {
        it.each([
            {
                beskrivelse: 'full adresse',
                value: 'Failed to fetch https://www.nav.no/planlegger/oppsummering?data=HEMMELIG#frag',
                forventet: 'Failed to fetch https://www.nav.no/planlegger/oppsummering',
            },
            {
                beskrivelse: 'relativ adresse i anførselstegn',
                value: 'No routes matched location "/planlegger/hvor-mye?data=HEMMELIG"',
                forventet: 'No routes matched location "/planlegger/hvor-mye"',
            },
            {
                beskrivelse: 'flere adresser',
                value: 'http://a.no/x?data=HEMMELIG og https://b.no/y#HEMMELIG',
                forventet: 'http://a.no/x og https://b.no/y',
            },
        ])('fjerner søkestreng og fragment fra $beskrivelse', ({ value, forventet }) => {
            vi.stubGlobal('location', { href: 'https://www.nav.no/planlegger' });
            initFaro();

            const resultat = hentBeforeSend()(lagExceptionItem({ type: 'Error', value })) as ExceptionItem;

            expect(resultat.payload.value).toBe(forventet);
        });

        it('rensker lange feilmeldinger med mange skråstreker på lineær tid', () => {
            vi.stubGlobal('location', { href: 'https://www.nav.no/planlegger' });
            initFaro();
            const value = '/'.repeat(50_000);

            const start = performance.now();
            const resultat = hentBeforeSend()(lagExceptionItem({ type: 'Error', value })) as ExceptionItem;

            expect(performance.now() - start).toBeLessThan(500);
            expect(resultat.payload.value).toBe(value);
        });
    });
});

function hentBeforeSend() {
    const config = vi.mocked(init).mock.calls[0]?.[0];
    expect(config?.beforeSend).toBeDefined();
    return config!.beforeSend! as (item: unknown) => unknown;
}

function lagExceptionItem({
    type,
    value,
    stacktrace,
}: {
    type: string;
    value: string;
    stacktrace?: ExceptionItem['payload']['stacktrace'];
}): ExceptionItem {
    return {
        type: 'exception',
        payload: {
            timestamp: new Date().toISOString(),
            type,
            value,
            stacktrace,
        },
        meta: TOM_META,
    };
}
