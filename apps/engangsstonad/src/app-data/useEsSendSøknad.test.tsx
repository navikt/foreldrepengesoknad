import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { API_URLS } from 'appData/queries';
import ky, { HTTPError, type KyResponse } from 'ky';
import { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { Dokumentasjon } from 'types/Dokumentasjon';

import { AttachmentType, Skjemanummer } from '@navikt/fp-constants';
import { ApiError } from '@navikt/fp-observability';
import {
    BarnDto,
    EngangsstønadDto,
    EsPersonopplysningerDto_fpoversikt,
    UtenlandsoppholdPeriode,
} from '@navikt/fp-types';
import { IntlProvider } from '@navikt/fp-ui';

import nbMessages from '../intl/messages/nb_NO.json';
import { ContextDataType, EsDataContext } from './EsDataContext';
import { useEsSendSøknad } from './useEsSendSøknad';

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            retry: false,
        },
    },
});

const MESSAGES_GROUPED_BY_LOCALE = {
    nb: nbMessages,
};

const DOKUMENTASJON = {
    vedlegg: [
        {
            id: '1',
            file: {} as File,
            filename: 'hello.png',
            filesize: 5,
            pending: false,
            skjemanummer: Skjemanummer.TERMINBEKREFTELSE,
            type: AttachmentType.TERMINBEKREFTELSE,
            uploaded: true,
            url: 'test.com',
            innsendingsType: 'LASTET_OPP',
            uuid: 'uuid-test',
        } as const,
    ],
};

const TIDLIGERE_UTENLANDSOPPHOLD: UtenlandsoppholdPeriode[] = [
    {
        fom: '2023-01-01',
        tom: '2023-10-01',
        landkode: 'SWE',
    },
];
const SENERE_UTENLANDSOPPHOLD: UtenlandsoppholdPeriode[] = [
    {
        fom: '2025-01-01',
        tom: '2025-10-01',
        landkode: 'SWE',
    },
];

const DEFAULT_PERSONINFO = {
    fnr: '11111111111',
    navn: {
        fornavn: 'Henrikke',
        etternavn: 'Ibsen',
    },
    kjønn: 'K',
    fødselsdato: '1979-01-28',
} satisfies EsPersonopplysningerDto_fpoversikt;

const FORVENTET_SØKERINFO = {
    fnr: DEFAULT_PERSONINFO.fnr,
    navn: DEFAULT_PERSONINFO.navn,
};
const FORVENTET_SPRÅKKODE: EngangsstønadDto['språkkode'] = 'NB';
const FORVENTET_UTENLANDSOPPHOLD = [...TIDLIGERE_UTENLANDSOPPHOLD, ...SENERE_UTENLANDSOPPHOLD];
const FORVENTET_VEDLEGG = [
    {
        ...DOKUMENTASJON.vedlegg[0]!,
        dokumenterer: {
            type: 'BARN',
        },
    },
] satisfies EngangsstønadDto['vedlegg'];
const FELLES_FORVENTET_PAYLOAD = {
    søkerinfo: FORVENTET_SØKERINFO,
    språkkode: FORVENTET_SPRÅKKODE,
    utenlandsopphold: FORVENTET_UTENLANDSOPPHOLD,
};

const captureError = async (promise: Promise<unknown>): Promise<unknown> => {
    try {
        await promise;
    } catch (error: unknown) {
        return error;
    }

    throw new Error('Forventet at innsendingen feilet');
};

const getWrapper =
    (barnet: BarnDto, dokumentasjon?: Dokumentasjon) =>
    ({ children }: { children: ReactNode }) => (
        <IntlProvider locale="nb" messagesGroupedByLocale={MESSAGES_GROUPED_BY_LOCALE}>
            <QueryClientProvider client={queryClient}>
                <MemoryRouter>
                    <EsDataContext
                        initialState={{
                            [ContextDataType.OM_BARNET]: barnet,
                            [ContextDataType.DOKUMENTASJON]: dokumentasjon,
                            [ContextDataType.UTENLANDSOPPHOLD_TIDLIGERE]: TIDLIGERE_UTENLANDSOPPHOLD,
                            [ContextDataType.UTENLANDSOPPHOLD_SENERE]: SENERE_UTENLANDSOPPHOLD,
                        }}
                    >
                        {children}
                    </EsDataContext>
                </MemoryRouter>
            </QueryClientProvider>
        </IntlProvider>
    );

describe('useEsSendSøknad', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        vi.clearAllMocks();
    });

    it('skal sende inn korrekt data ved adopsjon', async () => {
        const postMock = vi.spyOn(ky, 'post').mockResolvedValue({} as unknown as KyResponse);
        const deleteMock = vi.spyOn(ky, 'delete').mockResolvedValue({} as unknown as KyResponse);

        const omBarnetAdopsjon: BarnDto = {
            type: 'adopsjon',
            adopsjonsdato: '2024-01-02',
            antallBarn: 1,
            fødselsdatoer: ['2024-01-01'],
            adopsjonAvEktefellesBarn: true,
        };

        const { result } = renderHook(() => useEsSendSøknad(DEFAULT_PERSONINFO), {
            wrapper: getWrapper(omBarnetAdopsjon, DOKUMENTASJON),
        });

        await act(() => result.current.sendSøknad());

        expect(postMock).toHaveBeenNthCalledWith(
            1,
            API_URLS.sendSøknad,
            expect.objectContaining({
                json: {
                    ...FELLES_FORVENTET_PAYLOAD,
                    barn: {
                        type: 'adopsjon',
                        adopsjonAvEktefellesBarn: true,
                        adopsjonsdato: '2024-01-02',
                        antallBarn: 1,
                        fødselsdatoer: ['2024-01-01'],
                    },
                    vedlegg: FORVENTET_VEDLEGG,
                } satisfies EngangsstønadDto,
            }),
        );
        expect(deleteMock).toHaveBeenCalledExactlyOnceWith(API_URLS.mellomlagring);
    });

    it('skal sende inn korrekt data når barnet er født', async () => {
        const postMock = vi.spyOn(ky, 'post').mockResolvedValue({} as unknown as KyResponse);
        const deleteMock = vi.spyOn(ky, 'delete').mockResolvedValue({} as unknown as KyResponse);

        const omBarnetErFødt: BarnDto = {
            type: 'fødsel',
            antallBarn: 1,
            fødselsdato: '2024-01-01',
            termindato: '2024-01-01',
        };
        const { result } = renderHook(() => useEsSendSøknad(DEFAULT_PERSONINFO), {
            wrapper: getWrapper(omBarnetErFødt),
        });

        await act(() => result.current.sendSøknad());

        expect(postMock).toHaveBeenNthCalledWith(
            1,
            API_URLS.sendSøknad,
            expect.objectContaining({
                json: {
                    ...FELLES_FORVENTET_PAYLOAD,
                    barn: {
                        type: 'fødsel',
                        fødselsdato: '2024-01-01',
                        termindato: '2024-01-01',
                        antallBarn: 1,
                    },
                    vedlegg: [],
                } satisfies EngangsstønadDto,
            }),
        );
        expect(deleteMock).toHaveBeenCalledExactlyOnceWith(API_URLS.mellomlagring);
    });

    it('skal sende inn korrekt data når en venter på fødsel', async () => {
        const postMock = vi.spyOn(ky, 'post').mockResolvedValue({} as unknown as KyResponse);
        const deleteMock = vi.spyOn(ky, 'delete').mockResolvedValue({} as unknown as KyResponse);

        const omBarnetVenterPåFødsel: BarnDto = {
            type: 'termin',
            antallBarn: 1,
            termindato: '2024-01-01',
        };

        const { result } = renderHook(() => useEsSendSøknad(DEFAULT_PERSONINFO), {
            wrapper: getWrapper(omBarnetVenterPåFødsel, { ...DOKUMENTASJON, terminbekreftelsedato: '2024-01-01' }),
        });

        await act(() => result.current.sendSøknad());

        expect(postMock).toHaveBeenNthCalledWith(
            1,
            API_URLS.sendSøknad,
            expect.objectContaining({
                json: {
                    ...FELLES_FORVENTET_PAYLOAD,
                    barn: {
                        type: 'termin',
                        antallBarn: 1,
                        terminbekreftelseDato: '2024-01-01',
                        termindato: '2024-01-01',
                    },
                    vedlegg: FORVENTET_VEDLEGG,
                } satisfies EngangsstønadDto,
            }),
        );
        expect(deleteMock).toHaveBeenCalledExactlyOnceWith(API_URLS.mellomlagring);
    });

    it.each([401, 403])('skal sende videre HTTP-feil med status %i', async (status) => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            Response.json(
                { callId: 'abc123' },
                {
                    status,
                    headers: { 'Content-Type': 'application/json' },
                },
            ),
        );
        let feilFraKy: unknown;
        const post = ky.post;
        vi.spyOn(ky, 'post').mockImplementation((...args) => {
            const request = post(...args);
            void request.then(undefined, (error: unknown) => {
                feilFraKy = error;
            });
            return request;
        });
        const barnet: BarnDto = {
            type: 'fødsel',
            antallBarn: 1,
            fødselsdato: '2024-01-01',
            termindato: '2024-01-01',
        };
        const { result } = renderHook(() => useEsSendSøknad(DEFAULT_PERSONINFO), {
            wrapper: getWrapper(barnet),
        });

        const feil = await captureError(result.current.sendSøknad());

        expect(feil).toBeInstanceOf(HTTPError);
        expect(feil).not.toBeInstanceOf(ApiError);
        expect(feil).toBe(feilFraKy);
        expect(feil).toMatchObject({ response: { status }, data: { callId: 'abc123' } });
    });

    it('skal begrense feil-id til seks tegn i meldingen for andre HTTP-feil', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            Response.json(
                { callId: 'abcdef-ghijkl' },
                {
                    status: 500,
                    headers: { 'Content-Type': 'application/json' },
                },
            ),
        );
        const barnet: BarnDto = {
            type: 'fødsel',
            antallBarn: 1,
            fødselsdato: '2024-01-01',
            termindato: '2024-01-01',
        };
        const { result } = renderHook(() => useEsSendSøknad(DEFAULT_PERSONINFO), {
            wrapper: getWrapper(barnet),
        });

        const feil = await captureError(result.current.sendSøknad());

        expect(feil).toBeInstanceOf(ApiError);
        expect(feil).toMatchObject({
            message:
                'Det har oppstått et problem med innsending av søknaden. Vennligst prøv igjen senere. Hvis problemet vedvarer, kontakt oss og oppgi feil-id: abcdef',
        });
    });

    it('skal bruke standardmelding for HTTP-feil uten feil-id', async () => {
        vi.spyOn(globalThis, 'fetch').mockResolvedValue(
            Response.json(
                {},
                {
                    status: 500,
                    headers: { 'Content-Type': 'application/json' },
                },
            ),
        );
        const barnet: BarnDto = {
            type: 'fødsel',
            antallBarn: 1,
            fødselsdato: '2024-01-01',
            termindato: '2024-01-01',
        };
        const { result } = renderHook(() => useEsSendSøknad(DEFAULT_PERSONINFO), {
            wrapper: getWrapper(barnet),
        });

        const feil = await captureError(result.current.sendSøknad());

        expect(feil).toBeInstanceOf(ApiError);
        expect(feil).toMatchObject({
            message:
                'Det har oppstått et problem med innsending av søknaden. Vennligst prøv igjen senere. Hvis problemet vedvarer, ta kontakt med oss.',
        });
    });

    it('skal ikke slette mellomlagring når innsending feiler', async () => {
        vi.spyOn(ky, 'post').mockRejectedValue(new Error('Feil ved innsending'));
        const deleteMock = vi.spyOn(ky, 'delete').mockResolvedValue({} as unknown as KyResponse);
        const barnet: BarnDto = {
            type: 'fødsel',
            antallBarn: 1,
            fødselsdato: '2024-01-01',
            termindato: '2024-01-01',
        };
        const { result } = renderHook(() => useEsSendSøknad(DEFAULT_PERSONINFO), {
            wrapper: getWrapper(barnet),
        });

        await expect(result.current.sendSøknad()).rejects.toThrow('Feil ved innsending');

        expect(deleteMock).not.toHaveBeenCalled();
    });

    it('skal ikke sende termin-barn uten terminbekreftelse', async () => {
        const postMock = vi.spyOn(ky, 'post').mockResolvedValue({} as unknown as KyResponse);
        const barnet: BarnDto = {
            type: 'termin',
            antallBarn: 1,
            termindato: '2024-01-01',
        };
        const { result } = renderHook(() => useEsSendSøknad(DEFAULT_PERSONINFO), {
            wrapper: getWrapper(barnet),
        });

        await expect(result.current.sendSøknad()).rejects.toThrow(
            'Det er feil i data om barnet: mangler terminbekreftelse for termin-barn',
        );

        expect(postMock).not.toHaveBeenCalled();
    });
});
