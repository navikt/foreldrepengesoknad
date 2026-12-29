import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import { API_URLS } from 'appData/queries';
import ky, { HTTPError, ResponsePromise } from 'ky';
import { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { ArbeidIUtlandet, ArbeidIUtlandetType } from 'types/ArbeidIUtlandet';
import { AvtaltFeriePerArbeidsgiver } from 'types/AvtaltFerie';
import {
    DelivisTilretteleggingPeriodeType,
    DelvisTilrettelegging,
    IngenTilrettelegging,
    PeriodeMedVariasjon,
    TilOgMedDatoType,
} from 'types/Tilrettelegging';

import { AttachmentType, Skjemanummer } from '@navikt/fp-constants';
import { ApiError } from '@navikt/fp-observability';
import { EGEN_NÆRING_ID } from '@navikt/fp-steg-egen-naering';
import {
    Attachment,
    AvtaltFerieDto,
    EksternArbeidsforholdDto_fpoversikt,
    FRILANS_ID,
    NæringDto,
    SelvstendigNæringDto_fpoversikt,
    SvangerskapspengesøknadDto,
    SvpPersonopplysningerDto_fpoversikt,
    UtenlandsoppholdPeriode,
} from '@navikt/fp-types';
import { IntlProvider } from '@navikt/fp-ui';

import nbMessages from '../intl/nb_NO.json';
import { ContextDataType, SvpDataContext } from './SvpDataContext';
import { useSendSøknad } from './useSendSøknad';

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

const ARBEIDSGIVER_ID = '990322244';
const ANNEN_ARBEIDSGIVER_ID = '9903232324';

const DEFAULT_SØKER_INFO = {
    arbeidsforhold: [
        {
            arbeidsgiverId: ANNEN_ARBEIDSGIVER_ID,
            arbeidsgiverIdType: 'ikke-orgnr',
            arbeidsgiverNavn: 'Sykehuset i Vestfold',
            fom: '2018-06-25T00:00:00.000Z',
            stillingsprosent: 80,
        },
        {
            arbeidsgiverId: ARBEIDSGIVER_ID,
            arbeidsgiverIdType: 'orgnr',
            arbeidsgiverNavn: 'Omsorgspartner Vestfold AS',
            fom: '2017-04-05T00:00:00.000Z',
            stillingsprosent: 100,
        },
    ],
    fnr: '1',
    fødselsdato: '1989-08-30',
    kjønn: 'K',
    navn: {
        etternavn: 'Oravakangas',
        fornavn: 'Erlinga-Mask',
    },
    frilansoppdrag: [],
    selvstendigNæring: [],
} satisfies SvpPersonopplysningerDto_fpoversikt;

const BARNET = {
    erBarnetFødt: true,
    fødselsdato: '2024-11-01',
    termindato: '2024-11-02',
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

const FRILANS = {
    oppstart: '2024-01-01',
};

const INGEN_FERIE = [] satisfies AvtaltFerieDto[];

const EGEN_NÆRING = {
    næringstype: 'FISKE',
    fom: '2023-01-01',
    tom: '2023-10-01',
    næringsinntekt: 100_000,
    navnPåNæringen: 'Fiskeriet',
    registrertINorge: true,
} satisfies NæringDto;

const VEDLEGG = {
    id: '1',
    file: {} as File,
    filename: 'hello.png',
    filesize: 5,
    pending: false,
    skjemanummer: Skjemanummer.TERMINBEKREFTELSE,
    type: AttachmentType.TERMINBEKREFTELSE,
    uploaded: true,
    uuid: 'uuid-test',
    innsendingsType: 'LASTET_OPP',
} satisfies Attachment;

const ARBEID_I_UTLANDET = {
    arbeidIUtlandet: [
        {
            type: ArbeidIUtlandetType.JOBB_I_UTLANDET,
            fom: '2023-10-10',
            tom: undefined,
            pågående: true,
            arbeidsgiverNavn: 'MUFC',
            land: 'GBR',
        },
    ],
} satisfies ArbeidIUtlandet;

const FORELAGT_FRILANSOPPDRAG = [
    {
        arbeidsgiverId: '12345678910',
        arbeidsgiverIdType: 'fnr',
        arbeidsgiverNavn: 'Ola Nordmann',
        fom: '2024-03-01',
        stillingsprosent: 0,
    },
] satisfies EksternArbeidsforholdDto_fpoversikt[];

const FORELAGT_SELVSTENDIG_NÆRING = [
    {
        navn: 'Sagene Fiskeri',
        organisasjonsnummer: '974760673',
        næringstype: 'FISKE',
    },
] satisfies SelvstendigNæringDto_fpoversikt[];

const getWrapper =
    (
        tilrettelegginger: Record<string, DelvisTilrettelegging | IngenTilrettelegging>,
        tilretteleggingerVedlegg: Record<string, Attachment[]>,
        {
            tilretteleggingerPerioder,
            ferie,
        }: {
            tilretteleggingerPerioder?: Record<string, PeriodeMedVariasjon[]>;
            ferie?: AvtaltFeriePerArbeidsgiver;
        } = {},
    ) =>
    ({ children }: { children: ReactNode }) => (
        <IntlProvider locale="nb" messagesGroupedByLocale={MESSAGES_GROUPED_BY_LOCALE}>
            <QueryClientProvider client={queryClient}>
                <MemoryRouter>
                    <SvpDataContext
                        initialState={{
                            [ContextDataType.OM_BARNET]: BARNET,
                            [ContextDataType.FRILANS]: FRILANS,
                            [ContextDataType.EGEN_NÆRING]: EGEN_NÆRING,
                            [ContextDataType.ARBEID_I_UTLANDET]: ARBEID_I_UTLANDET,
                            [ContextDataType.TILRETTELEGGINGER]: tilrettelegginger,
                            [ContextDataType.TILRETTELEGGINGER_PERIODER]: tilretteleggingerPerioder,
                            [ContextDataType.TILRETTELEGGINGER_VEDLEGG]: tilretteleggingerVedlegg,
                            [ContextDataType.FERIE]: ferie,
                            [ContextDataType.UTENLANDSOPPHOLD_TIDLIGERE]: TIDLIGERE_UTENLANDSOPPHOLD,
                            [ContextDataType.UTENLANDSOPPHOLD_SENERE]: SENERE_UTENLANDSOPPHOLD,
                        }}
                    >
                        {children}
                    </SvpDataContext>
                </MemoryRouter>
            </QueryClientProvider>
        </IntlProvider>
    );

describe('useSendSøknad', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        vi.clearAllMocks();
        vi.unstubAllGlobals();
        queryClient.clear();
    });

    it.each([401, 403])('skal kaste videre samme HTTP-feil ved status %s', async (status) => {
        const feilData = { callId: 'abc123456789' };
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(feilData, { status })));
        const deleteMock = vi.spyOn(ky, 'delete');
        const { result } = renderHook(() => useSendSøknad(DEFAULT_SØKER_INFO), {
            wrapper: getWrapper({}, {}),
        });

        let kastetFeil: unknown;
        await act(async () => {
            try {
                await result.current.sendSøknad();
            } catch (error: unknown) {
                kastetFeil = error;
            }
        });

        expect(kastetFeil).toBeInstanceOf(HTTPError);
        expect(kastetFeil).not.toBeInstanceOf(ApiError);
        expect(kastetFeil).toMatchObject({ data: feilData });
        expect(deleteMock).not.toHaveBeenCalled();
    });

    it('skal forkorte en lang feil-id i meldingen for andre HTTP-feil', async () => {
        const feilData = { callId: 'abc123456789' };
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json(feilData, { status: 500 })));
        const { result } = renderHook(() => useSendSøknad(DEFAULT_SØKER_INFO), {
            wrapper: getWrapper({}, {}),
        });

        let kastetFeil: unknown;
        await act(async () => {
            try {
                await result.current.sendSøknad();
            } catch (error: unknown) {
                kastetFeil = error;
            }
        });

        expect(kastetFeil).toBeInstanceOf(ApiError);
        expect(kastetFeil).toMatchObject({
            message:
                'Det har oppstått et problem med innsending av søknaden. Vennligst prøv igjen senere. Hvis problemet vedvarer, kontakt oss og oppgi feil-id: abc123',
        });
    });

    it('skal bruke standardmeldingen når HTTP-feilen ikke har feil-id', async () => {
        vi.stubGlobal('fetch', vi.fn().mockResolvedValue(Response.json({ title: 'Ukjent feil' }, { status: 500 })));
        const { result } = renderHook(() => useSendSøknad(DEFAULT_SØKER_INFO), {
            wrapper: getWrapper({}, {}),
        });

        let kastetFeil: unknown;
        await act(async () => {
            try {
                await result.current.sendSøknad();
            } catch (error: unknown) {
                kastetFeil = error;
            }
        });

        expect(kastetFeil).toBeInstanceOf(ApiError);
        expect(kastetFeil).toMatchObject({
            message:
                'Det har oppstått et problem med innsending av søknaden. Vennligst prøv igjen senere. Hvis problemet vedvarer, ta kontakt med oss.',
        });
    });

    it('skal sende inn tilrettelegging for to arbeidsforhold', async () => {
        const postMock = vi.spyOn(ky, 'post').mockReturnValue({
            json: () => Promise.resolve(),
        } as ResponsePromise<void>);
        const deleteMock = vi.spyOn(ky, 'delete').mockReturnValue(undefined as unknown as ResponsePromise<unknown>);

        const tilrettelegginger = {
            [ARBEIDSGIVER_ID]: {
                behovForTilretteleggingFom: '2024-05-10',
                type: 'delvis',
                delvisTilretteleggingPeriodeType: DelivisTilretteleggingPeriodeType.SAMMME_PERIODE_FREM_TIL_TERMIN,
                enPeriodeMedTilretteleggingTomType: TilOgMedDatoType.SISTE_DAG_MED_SVP,
                enPeriodeMedTilretteleggingStillingsprosent: '50',
                enPeriodeMedTilretteleggingFom: '2024-05-10',
            } satisfies DelvisTilrettelegging,
            [ANNEN_ARBEIDSGIVER_ID]: {
                behovForTilretteleggingFom: '2024-09-10',
                type: 'ingen',
                enPeriodeMedTilretteleggingTomType: TilOgMedDatoType.VALGFRI_DATO,
                enPeriodeMedTilretteleggingFom: '2024-09-10',
                enPeriodeMedTilretteleggingTilbakeIJobbDato: '2024-10-10',
            } satisfies IngenTilrettelegging,
        };

        const tilretteleggingerVedlegg = {
            [ARBEIDSGIVER_ID]: [VEDLEGG],
            [ANNEN_ARBEIDSGIVER_ID]: [VEDLEGG],
        };

        const ferie = {
            [ARBEIDSGIVER_ID]: {
                skalHaFerie: true,
                feriePerioder: [
                    {
                        arbeidsforhold: {
                            type: 'virksomhet',
                            id: ARBEIDSGIVER_ID,
                        },
                        fom: '2024-09-10',
                        tom: '2024-10-10',
                    },
                ],
            },
        } satisfies AvtaltFeriePerArbeidsgiver;

        const { result } = renderHook(() => useSendSøknad(DEFAULT_SØKER_INFO), {
            wrapper: getWrapper(tilrettelegginger, tilretteleggingerVedlegg, { ferie }),
        });

        await act(() => result.current.sendSøknad());

        expect(deleteMock).toHaveBeenCalledOnce();
        expect(postMock).toHaveBeenNthCalledWith(
            1,
            API_URLS.sendSøknad,
            expect.objectContaining({
                json: {
                    søkerinfo: {
                        fnr: DEFAULT_SØKER_INFO.fnr,
                        navn: DEFAULT_SØKER_INFO.navn,
                        arbeidsforhold: DEFAULT_SØKER_INFO.arbeidsforhold.map((af) => ({
                            navn: af.arbeidsgiverNavn,
                            orgnummer: af.arbeidsgiverId,
                            stillingsprosent: af.stillingsprosent,
                            fom: af.fom,
                        })),
                        frilansoppdrag: [],
                        selvstendigNæring: [],
                    },
                    språkkode: 'NB',
                    barn: BARNET,
                    frilans: FRILANS,
                    avtaltFerie: ferie[ARBEIDSGIVER_ID].feriePerioder,
                    egenNæring: EGEN_NÆRING,
                    andreInntekterSiste10Mnd: ARBEID_I_UTLANDET.arbeidIUtlandet,
                    utenlandsopphold: [...TIDLIGERE_UTENLANDSOPPHOLD, ...SENERE_UTENLANDSOPPHOLD],
                    tilretteleggingsbehov: [
                        {
                            arbeidsforhold: {
                                id: ARBEIDSGIVER_ID,
                                type: 'virksomhet',
                            },
                            behovForTilretteleggingFom: '2024-05-10',
                            tilrettelegginger: [
                                {
                                    fom: '2024-05-10',
                                    // @ts-expect-error -- Har alltid sendt med ekstra data
                                    tom: '2024-10-11',
                                    stillingsprosent: 50,
                                    type: 'delvis',
                                },
                            ],
                            risikofaktorer: undefined,
                            tilretteleggingstiltak: undefined,
                        },
                        {
                            arbeidsforhold: {
                                id: ANNEN_ARBEIDSGIVER_ID,
                                type: 'privat',
                            },
                            behovForTilretteleggingFom: '2024-09-10',
                            tilrettelegginger: [
                                {
                                    fom: '2024-09-10',
                                    // @ts-expect-error -- Har alltid sendt med ekstra data
                                    tom: '2024-10-09',
                                    stillingsprosent: 0,
                                    type: 'ingen',
                                },
                                {
                                    fom: '2024-10-10',
                                    // @ts-expect-error -- Har alltid sendt med ekstra data
                                    tom: '2024-10-11',
                                    stillingsprosent: 80,
                                    type: 'hel',
                                },
                            ],
                            risikofaktorer: undefined,
                            tilretteleggingstiltak: undefined,
                        },
                    ],
                    vedlegg: [
                        {
                            ...VEDLEGG,
                            dokumenterer: {
                                arbeidsforhold: {
                                    id: ARBEIDSGIVER_ID,
                                    type: 'virksomhet',
                                },
                                type: 'TILRETTELEGGING',
                            },
                        },
                        {
                            ...VEDLEGG,
                            dokumenterer: {
                                arbeidsforhold: {
                                    id: ANNEN_ARBEIDSGIVER_ID,
                                    type: 'privat',
                                },
                                type: 'TILRETTELEGGING',
                            },
                        },
                    ],
                } satisfies SvangerskapspengesøknadDto,
            }),
        );
    });

    it('skal sende inn tilrettelegging for næring og frilans', async () => {
        const postMock = vi.spyOn(ky, 'post').mockReturnValue({
            json: () => Promise.resolve(),
        } as ResponsePromise<void>);
        const deleteMock = vi.spyOn(ky, 'delete').mockReturnValue(undefined as unknown as ResponsePromise<unknown>);

        const søkerinfo = {
            ...DEFAULT_SØKER_INFO,
            frilansoppdrag: FORELAGT_FRILANSOPPDRAG,
            selvstendigNæring: FORELAGT_SELVSTENDIG_NÆRING,
        };

        const tilrettelegginger = {
            [EGEN_NÆRING_ID]: {
                behovForTilretteleggingFom: '2024-05-10',
                type: 'delvis',
                delvisTilretteleggingPeriodeType: DelivisTilretteleggingPeriodeType.SAMMME_PERIODE_FREM_TIL_TERMIN,
                enPeriodeMedTilretteleggingTomType: TilOgMedDatoType.SISTE_DAG_MED_SVP,
                enPeriodeMedTilretteleggingStillingsprosent: '50',
                enPeriodeMedTilretteleggingFom: '2024-05-10',
            } satisfies DelvisTilrettelegging,
            [FRILANS_ID]: {
                behovForTilretteleggingFom: '2024-09-10',
                type: 'ingen',
                enPeriodeMedTilretteleggingTomType: TilOgMedDatoType.SISTE_DAG_MED_SVP,
                enPeriodeMedTilretteleggingFom: '2024-09-10',
                risikofaktorer: 'Dette er en risikofaktor',
                tilretteleggingstiltak: 'Dette er et tiltak',
            } satisfies IngenTilrettelegging,
        };

        const tilretteleggingerVedlegg = {
            [EGEN_NÆRING_ID]: [VEDLEGG],
            [FRILANS_ID]: [VEDLEGG],
        };

        const { result } = renderHook(() => useSendSøknad(søkerinfo), {
            wrapper: getWrapper(tilrettelegginger, tilretteleggingerVedlegg),
        });

        await act(() => result.current.sendSøknad());

        expect(deleteMock).toHaveBeenCalledOnce();
        expect(postMock).toHaveBeenNthCalledWith(
            1,
            API_URLS.sendSøknad,
            expect.objectContaining({
                json: {
                    søkerinfo: {
                        fnr: DEFAULT_SØKER_INFO.fnr,
                        navn: DEFAULT_SØKER_INFO.navn,
                        arbeidsforhold: DEFAULT_SØKER_INFO.arbeidsforhold.map((af) => ({
                            navn: af.arbeidsgiverNavn,
                            orgnummer: af.arbeidsgiverId,
                            stillingsprosent: af.stillingsprosent,
                            fom: af.fom,
                        })),
                        frilansoppdrag: FORELAGT_FRILANSOPPDRAG.map((fo) => ({
                            navn: fo.arbeidsgiverNavn,
                            fom: fo.fom,
                        })),
                        selvstendigNæring: FORELAGT_SELVSTENDIG_NÆRING.map((sn) => ({
                            navn: sn.navn,
                            organisasjonsnummer: sn.organisasjonsnummer,
                            næringstype: sn.næringstype,
                        })),
                    },
                    språkkode: 'NB',
                    barn: BARNET,
                    frilans: FRILANS,
                    avtaltFerie: INGEN_FERIE,
                    egenNæring: EGEN_NÆRING,
                    andreInntekterSiste10Mnd: ARBEID_I_UTLANDET.arbeidIUtlandet,
                    utenlandsopphold: [...TIDLIGERE_UTENLANDSOPPHOLD, ...SENERE_UTENLANDSOPPHOLD],
                    tilretteleggingsbehov: [
                        {
                            arbeidsforhold: {
                                id: EGEN_NÆRING_ID,
                                type: 'selvstendig',
                            },
                            behovForTilretteleggingFom: '2024-05-10',
                            tilrettelegginger: [
                                {
                                    fom: '2024-05-10',
                                    // @ts-expect-error -- Har alltid sendt med ekstra data
                                    tom: '2024-10-11',
                                    stillingsprosent: 50,
                                    type: 'delvis',
                                },
                            ],
                            risikofaktorer: undefined,
                            tilretteleggingstiltak: undefined,
                        },
                        {
                            arbeidsforhold: {
                                id: FRILANS_ID,
                                type: 'frilanser',
                            },
                            behovForTilretteleggingFom: '2024-09-10',
                            tilrettelegginger: [
                                {
                                    fom: '2024-09-10',
                                    // @ts-expect-error -- Har alltid sendt med ekstra data
                                    tom: '2024-10-11',
                                    stillingsprosent: 0,
                                    type: 'ingen',
                                },
                            ],
                            risikofaktorer: 'Dette er en risikofaktor',
                            tilretteleggingstiltak: 'Dette er et tiltak',
                        },
                    ],
                    vedlegg: [
                        {
                            ...VEDLEGG,
                            dokumenterer: {
                                arbeidsforhold: {
                                    id: EGEN_NÆRING_ID,
                                    type: 'selvstendig',
                                },
                                type: 'TILRETTELEGGING',
                            },
                        },
                        {
                            ...VEDLEGG,
                            dokumenterer: {
                                arbeidsforhold: {
                                    id: FRILANS_ID,
                                    type: 'frilanser',
                                },
                                type: 'TILRETTELEGGING',
                            },
                        },
                    ],
                } satisfies SvangerskapspengesøknadDto,
            }),
        );
    });

    it('skal sende inn tilrettelegging med mange perioder', async () => {
        const postMock = vi.spyOn(ky, 'post').mockReturnValue({
            json: () => Promise.resolve(),
        } as ResponsePromise<void>);
        const deleteMock = vi.spyOn(ky, 'delete').mockReturnValue(undefined as unknown as ResponsePromise<unknown>);

        const tilrettelegginger = {
            [ARBEIDSGIVER_ID]: {
                behovForTilretteleggingFom: '2024-05-10',
                type: 'delvis',
                delvisTilretteleggingPeriodeType: DelivisTilretteleggingPeriodeType.VARIERTE_PERIODER,
                enPeriodeMedTilretteleggingTomType: TilOgMedDatoType.SISTE_DAG_MED_SVP,
            } satisfies DelvisTilrettelegging,
        };

        const tilretteleggingPerioder = {
            [ARBEIDSGIVER_ID]: [
                {
                    tomType: TilOgMedDatoType.VALGFRI_DATO,
                    fom: '2024-05-10',
                    tom: '2024-06-01',
                    stillingsprosent: '50',
                },
                {
                    tomType: TilOgMedDatoType.VALGFRI_DATO,
                    fom: '2024-06-02',
                    tom: '2024-08-01',
                    stillingsprosent: '0',
                },
                {
                    tomType: TilOgMedDatoType.VALGFRI_DATO,
                    fom: '2024-08-02',
                    tom: '2024-09-25',
                    stillingsprosent: '70',
                },
            ] satisfies PeriodeMedVariasjon[],
        };

        const tilretteleggingerVedlegg = {
            [ARBEIDSGIVER_ID]: [VEDLEGG],
        };

        const { result } = renderHook(() => useSendSøknad(DEFAULT_SØKER_INFO), {
            wrapper: getWrapper(tilrettelegginger, tilretteleggingerVedlegg, {
                tilretteleggingerPerioder: tilretteleggingPerioder,
            }),
        });

        await act(() => result.current.sendSøknad());

        expect(deleteMock).toHaveBeenCalledOnce();
        expect(postMock).toHaveBeenNthCalledWith(
            1,
            API_URLS.sendSøknad,
            expect.objectContaining({
                json: {
                    søkerinfo: {
                        fnr: DEFAULT_SØKER_INFO.fnr,
                        navn: DEFAULT_SØKER_INFO.navn,
                        arbeidsforhold: DEFAULT_SØKER_INFO.arbeidsforhold.map((af) => ({
                            navn: af.arbeidsgiverNavn,
                            orgnummer: af.arbeidsgiverId,
                            stillingsprosent: af.stillingsprosent,
                            fom: af.fom,
                        })),
                        frilansoppdrag: [],
                        selvstendigNæring: [],
                    },
                    språkkode: 'NB',
                    barn: BARNET,
                    frilans: FRILANS,
                    avtaltFerie: INGEN_FERIE,
                    egenNæring: EGEN_NÆRING,
                    andreInntekterSiste10Mnd: ARBEID_I_UTLANDET.arbeidIUtlandet,
                    utenlandsopphold: [...TIDLIGERE_UTENLANDSOPPHOLD, ...SENERE_UTENLANDSOPPHOLD],
                    tilretteleggingsbehov: [
                        {
                            arbeidsforhold: {
                                id: ARBEIDSGIVER_ID,
                                type: 'virksomhet',
                            },
                            behovForTilretteleggingFom: '2024-05-10',
                            tilrettelegginger: [
                                {
                                    fom: '2024-05-10',
                                    // @ts-expect-error -- Har alltid sendt med ekstra data
                                    tom: '2024-06-01',
                                    stillingsprosent: 50,
                                    type: 'delvis',
                                },
                                {
                                    fom: '2024-06-02',
                                    // @ts-expect-error -- Har alltid sendt med ekstra data
                                    tom: '2024-08-01',
                                    stillingsprosent: 0,
                                    type: 'ingen',
                                },
                                {
                                    fom: '2024-08-02',
                                    // @ts-expect-error -- Har alltid sendt med ekstra data
                                    tom: '2024-09-25',
                                    stillingsprosent: 70,
                                    type: 'delvis',
                                },
                                {
                                    fom: '2024-09-26',
                                    // @ts-expect-error -- Har alltid sendt med ekstra data
                                    tom: '2024-10-11',
                                    stillingsprosent: 100,
                                    type: 'hel',
                                },
                            ],
                            risikofaktorer: undefined,
                            tilretteleggingstiltak: undefined,
                        },
                    ],
                    vedlegg: [
                        {
                            ...VEDLEGG,
                            dokumenterer: {
                                arbeidsforhold: {
                                    id: ARBEIDSGIVER_ID,
                                    type: 'virksomhet',
                                },
                                type: 'TILRETTELEGGING',
                            },
                        },
                    ],
                } satisfies SvangerskapspengesøknadDto,
            }),
        );
    });
});
