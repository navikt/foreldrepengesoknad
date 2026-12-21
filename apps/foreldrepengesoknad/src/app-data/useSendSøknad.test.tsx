import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import { API_URLS } from 'api/queries';
import { SøknadRoutes } from 'appData/routes';
import ky, { HTTPError, NetworkError, ResponsePromise, TimeoutError } from 'ky';
import { ReactNode } from 'react';
import { MemoryRouter, useLocation } from 'react-router';
import { AndreInntektskilder } from 'types/AndreInntektskilder';
import { AnnenForelder } from 'types/AnnenForelder';
import { VedleggDataType } from 'types/VedleggDataType';

import { AttachmentType, BarnType, Skjemanummer } from '@navikt/fp-constants';
import { ApiError } from '@navikt/fp-observability';
import {
    AnnenInntektDto,
    Barn,
    EksternArbeidsforholdDto_fpoversikt,
    EndringssøknadForeldrepengerDto,
    ForeldrepengesøknadDto,
    FpPersonopplysningerDto_fpoversikt,
    FpSak_fpoversikt,
    FpSoknadProblemDetails,
    Frilans,
    NæringDto,
    SelvstendigNæringDto_fpoversikt,
    SøkerDto,
    SøkersituasjonFp,
    UtenlandsoppholdPeriode,
    UttakPeriodeDto,
} from '@navikt/fp-types';
import { IntlProvider } from '@navikt/fp-ui';

import nbMessages from '../intl/nb_NO.json';
import { ContextDataType, FpDataContext } from './FpDataContext';
import { useSendSøknad } from './useSendSøknad';

const queryClient = new QueryClient({
    defaultOptions: {
        queries: {
            retry: false,
        },
    },
});

const DEFAULT_SØKER_INFO = {
    arbeidsforhold: [
        {
            arbeidsgiverId: '9903232324',
            arbeidsgiverIdType: 'ikke-orgnr',
            arbeidsgiverNavn: 'Sykehuset i Vestfold',
            fom: '2018-06-25T00:00:00.000Z',
            stillingsprosent: 80,
        },
        {
            arbeidsgiverId: '990322244',
            arbeidsgiverIdType: 'orgnr',
            arbeidsgiverNavn: 'Omsorgspartner Vestfold AS',
            fom: '2017-04-05T00:00:00.000Z',
            stillingsprosent: 100,
        },
    ],
    barn: [],
    erGift: false,
    fnr: '02343434',
    fødselsdato: '1989-08-30',
    frilansoppdrag: [],
    kjønn: 'K',
    navn: {
        etternavn: 'Oravakangas',
        fornavn: 'Erlinga-Mask',
    },
    selvstendigNæring: [],
} satisfies FpPersonopplysningerDto_fpoversikt;

const MESSAGES_GROUPED_BY_LOCALE = {
    nb: nbMessages,
};

const SØKERSITUASJON = {
    situasjon: 'fødsel',
    rolle: 'mor',
} satisfies SøkersituasjonFp;

const BARNET = {
    antallBarn: 1,
    fødselsdatoer: ['2024-01-01'],
    type: BarnType.FØDT,
} satisfies Barn;

const ANNEN_FORELDER = {
    kanIkkeOppgis: false,
    fornavn: 'Espen',
    etternavn: 'Utvikler',
    fnr: '1223232',
    erAleneOmOmsorg: false,
} satisfies AnnenForelder;

const TIDLIGERE_UTENLANDSOPPHOLD = [
    {
        fom: '2023-01-01',
        tom: '2023-10-01',
        landkode: 'SWE',
    },
] satisfies UtenlandsoppholdPeriode[];
const SENERE_UTENLANDSOPPHOLD = [
    {
        fom: '2025-01-01',
        tom: '2025-10-01',
        landkode: 'SWE',
    },
] satisfies UtenlandsoppholdPeriode[];

const FRILANS = {
    oppstart: '2024-01-01',
} satisfies Frilans;

const EGEN_NÆRING = {
    næringstype: 'FISKE',
    fom: '2023-01-01',
    tom: '2023-10-01',
    næringsinntekt: 100_000,
    navnPåNæringen: 'Fiskeriet',
    registrertINorge: true,
    hattVarigEndringAvNæringsinntektSiste4Kalenderår: true,
    varigEndringDato: '2024-01-01',
    varigEndringInntektEtterEndring: 10_000,
    varigEndringBeskrivelse: 'Beskrivelse av endring',
} satisfies NæringDto;

const ANDRE_INNTEKTSKILDER = [
    {
        type: 'ETTERLØNN_SLUTTPAKKE',
        fom: '2023-01-01',
        tom: '2024-01-01',
    } satisfies AndreInntektskilder,
    {
        type: 'JOBB_I_UTLANDET',
        fom: '2023-02-01',
        arbeidsgiverNavn: 'MUFC',
        land: 'GBR',
        pågående: true,
    } satisfies AndreInntektskilder,
];

const VEDLEGG = {
    [Skjemanummer.ETTERLØNN_ELLER_SLUTTVEDERLAG]: [
        {
            id: '1',
            file: {} as File,
            filename: 'hello.png',
            filesize: 5,
            innsendingsType: 'LASTET_OPP',
            pending: false,
            skjemanummer: Skjemanummer.ETTERLØNN_ELLER_SLUTTVEDERLAG,
            type: AttachmentType.ANNEN_INNTEKT,
            uploaded: true,
            uuid: 'uuid-test',
        },
    ],
} satisfies VedleggDataType;

const UTTAKSPLAN_PERIODE = {
    fom: '2024-01-01',
    tom: '2024-10-10',
    søker: {
        forelder: 'MOR',
        kontoType: 'MØDREKVOTE',
        flerbarnsdager: false,
    },
} satisfies UttakPeriodeDto;

const UTTAKSPLAN_METADATA = {
    ønskerJustertUttakVedFødsel: true,
};

// Perioden brukeren fjerner i endringssøknaden — var eneste periode i det gjeldende vedtaket
const EKSISTERENDE_PERIODE = {
    fom: '2024-01-02',
    tom: '2024-01-02',
    søker: {
        forelder: 'MOR',
        utsettelseÅrsak: 'FRI',
        flerbarnsdager: false,
    },
} satisfies UttakPeriodeDto;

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

const EXPECTED_SØKER_INFO = {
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
} satisfies SøkerDto;

// Utledes fra testdataene over slik at forventningen ikke dupliserer dem som strengliteraler
const EXPECTED_SØKER_INFO_MED_FORELAGTE_AKTIVITETER = {
    ...EXPECTED_SØKER_INFO,
    frilansoppdrag: FORELAGT_FRILANSOPPDRAG.map((fo) => ({ navn: fo.arbeidsgiverNavn, fom: fo.fom })),
    selvstendigNæring: FORELAGT_SELVSTENDIG_NÆRING.map((sn) => ({
        navn: sn.navn,
        organisasjonsnummer: sn.organisasjonsnummer,
        næringstype: sn.næringstype,
    })),
} satisfies SøkerDto;

const saker = [
    {
        dekningsgrad: 'HUNDRE',
        familiehendelse: {
            fødselsdato: '2024-01-01',
            antallBarn: 1,
        },
        gjeldendeVedtak: {
            perioder: [
                {
                    fom: EKSISTERENDE_PERIODE.fom,
                    tom: EKSISTERENDE_PERIODE.tom,
                    ...EKSISTERENDE_PERIODE.søker,
                },
            ],
        },
        harAnnenForelderTilsvarendeRettEØS: false,
        gjelderAdopsjon: false,
        kanSøkeOmEndring: true,
        morUføretrygd: false,
        rettighetType: 'BEGGE_RETT',
        sakAvsluttet: false,
        sakTilhørerMor: true,
        saksnummer: '1',
        ønskerJustertUttakVedFødsel: false,
        oppdatertTidspunkt: '2022-05-06',
        åpenBehandling: undefined,
        annenPart: { fnr: '123456789' },
        barn: [{ fnr: '987654321' }],
        forelder: 'MOR',
    },
] satisfies FpSak_fpoversikt[];

const getWrapper =
    (
        uttaksplan: UttakPeriodeDto[] = [UTTAKSPLAN_PERIODE],
        opprinneligePerioder: UttakPeriodeDto[] = [EKSISTERENDE_PERIODE],
    ) =>
    ({ children }: { children: ReactNode }) => (
        <IntlProvider locale="nb" messagesGroupedByLocale={MESSAGES_GROUPED_BY_LOCALE}>
            <QueryClientProvider client={queryClient}>
                <MemoryRouter>
                    <FpDataContext
                        initialState={{
                            [ContextDataType.SØKERSITUASJON]: SØKERSITUASJON,
                            [ContextDataType.OM_BARNET]: BARNET,
                            [ContextDataType.ANNEN_FORELDER]: ANNEN_FORELDER,
                            [ContextDataType.ARBEIDSFORHOLD_OG_INNTEKT]: {
                                harJobbetSomFrilans: true,
                                harJobbetSomSelvstendigNæringsdrivende: true,
                            },
                            [ContextDataType.FRILANS]: FRILANS,
                            [ContextDataType.EGEN_NÆRING]: EGEN_NÆRING,
                            [ContextDataType.ANDRE_INNTEKTSKILDER]: ANDRE_INNTEKTSKILDER,
                            [ContextDataType.PERIODE_MED_FORELDREPENGER]: '100',
                            [ContextDataType.UTENLANDSOPPHOLD]: {
                                harBoddUtenforNorgeSiste12Mnd: true,
                                skalBoUtenforNorgeNeste12Mnd: true,
                            },
                            [ContextDataType.UTENLANDSOPPHOLD_TIDLIGERE]: TIDLIGERE_UTENLANDSOPPHOLD,
                            [ContextDataType.UTENLANDSOPPHOLD_SENERE]: SENERE_UTENLANDSOPPHOLD,
                            [ContextDataType.UTTAKSPLAN]: uttaksplan,
                            [ContextDataType.OPPRINNELIG_UTTAKSPLAN]: {
                                saksnummer: '1',
                                perioder: opprinneligePerioder,
                            },
                            [ContextDataType.VEDLEGG]: VEDLEGG,
                            [ContextDataType.VALGT_EKSISTERENDE_SAKSNR]: '1',
                            [ContextDataType.HAR_JUSTERT_UTTAK_VED_FØDSEL]: true,
                        }}
                    >
                        {children}
                    </FpDataContext>
                </MemoryRouter>
            </QueryClientProvider>
        </IntlProvider>
    );

describe('useFpSendSøknad', () => {
    afterEach(() => {
        vi.restoreAllMocks();
        vi.clearAllMocks();
        queryClient.clear();
    });

    it('skal sende inn korrekt søknad', async () => {
        const postMock = vi.spyOn(ky, 'post').mockReturnValue({
            json: () => Promise.resolve(),
        } as ResponsePromise<void>);
        const deleteMock = vi.spyOn(ky, 'delete').mockReturnValue(undefined as unknown as ResponsePromise<unknown>);

        const søkerinfo = {
            ...DEFAULT_SØKER_INFO,
            frilansoppdrag: FORELAGT_FRILANSOPPDRAG,
            selvstendigNæring: FORELAGT_SELVSTENDIG_NÆRING,
        };

        const erEndringssøknad = false;
        const { result } = renderHook(() => useSendSøknad(søkerinfo, erEndringssøknad, saker), {
            wrapper: getWrapper(),
        });

        await act(() => result.current.sendSøknad());

        expect(deleteMock).toHaveBeenCalledOnce();
        expect(postMock).toHaveBeenNthCalledWith(
            1,
            API_URLS.sendSøknad,
            expect.objectContaining({
                json: {
                    søkerinfo: EXPECTED_SØKER_INFO_MED_FORELAGTE_AKTIVITETER,
                    rolle: 'MOR',
                    språkkode: 'NB',
                    andreInntekterSiste10Mnd: [
                        {
                            fom: '2023-01-01',
                            tom: '2024-01-01',
                            type: 'ETTERLØNN_SLUTTPAKKE',
                        },
                        {
                            fom: '2023-02-01',
                            arbeidsgiverNavn: 'MUFC',
                            land: 'GBR',
                            pågående: true,
                            type: 'JOBB_I_UTLANDET',
                        } as AnnenInntektDto,
                    ],
                    frilans: {
                        oppstart: '2024-01-01',
                    },
                    egenNæring: {
                        ...EGEN_NÆRING,
                        næringstype: EGEN_NÆRING.næringstype,
                        fom: EGEN_NÆRING.fom,
                        tom: EGEN_NÆRING.tom,
                        hattVarigEndringAvNæringsinntektSiste4Kalenderår: true,
                        varigEndringDato: '2024-01-01',
                        varigEndringBeskrivelse: 'Beskrivelse av endring',
                        varigEndringInntektEtterEndring: 10_000,
                    },
                    annenForelder: {
                        type: 'norsk',
                        fnr: ANNEN_FORELDER.fnr,
                        fornavn: ANNEN_FORELDER.fornavn,
                        etternavn: ANNEN_FORELDER.etternavn,
                        rettigheter: {
                            harRettPåForeldrepenger: false,
                            erInformertOmSøknaden: undefined,
                            erAleneOmOmsorg: false,
                            harAnnenForelderOppholdtSegIEØS: undefined,
                            harAnnenForelderTilsvarendeRettEØS: undefined,
                            harMorUføretrygd: undefined,
                        },
                    },
                    barn: {
                        type: 'fødsel',
                        antallBarn: 1,
                        fødselsdato: '2024-01-01',
                    },
                    utenlandsopphold: [
                        {
                            landkode: 'SWE',
                            fom: '2023-01-01',
                            tom: '2023-10-01',
                        },
                        {
                            landkode: 'SWE',
                            fom: '2025-01-01',
                            tom: '2025-10-01',
                        },
                    ],
                    dekningsgrad: '100',
                    uttaksplan: {
                        ønskerJustertUttakVedFødsel: UTTAKSPLAN_METADATA.ønskerJustertUttakVedFødsel,
                        perioder: [UTTAKSPLAN_PERIODE],
                    },
                    vedlegg: VEDLEGG[Skjemanummer.ETTERLØNN_ELLER_SLUTTVEDERLAG],
                } satisfies ForeldrepengesøknadDto,
            }),
        );
    });

    it('skal sende inn korrekt endringssøknad', async () => {
        const postMock = vi.spyOn(ky, 'post').mockReturnValue({
            json: () => Promise.resolve(),
        } as ResponsePromise<void>);
        const deleteMock = vi.spyOn(ky, 'delete').mockReturnValue(undefined as unknown as ResponsePromise<unknown>);

        const erEndringssøknad = true;
        const { result } = renderHook(() => useSendSøknad(DEFAULT_SØKER_INFO, erEndringssøknad, saker), {
            wrapper: getWrapper(),
        });

        await act(() => result.current.sendSøknad());

        expect(deleteMock).toHaveBeenCalledOnce();
        expect(postMock).toHaveBeenNthCalledWith(
            1,
            API_URLS.endreSøknad,
            expect.objectContaining({
                json: {
                    søkerinfo: EXPECTED_SØKER_INFO,
                    saksnummer: '1',
                    rolle: 'MOR',
                    språkkode: 'NB',
                    annenForelder: {
                        type: 'norsk',
                        fnr: ANNEN_FORELDER.fnr,
                        fornavn: ANNEN_FORELDER.fornavn,
                        etternavn: ANNEN_FORELDER.etternavn,
                        rettigheter: {
                            harRettPåForeldrepenger: false,
                            erInformertOmSøknaden: undefined,
                            erAleneOmOmsorg: false,
                            harAnnenForelderOppholdtSegIEØS: undefined,
                            harAnnenForelderTilsvarendeRettEØS: undefined,
                            harMorUføretrygd: undefined,
                        },
                    },
                    barn: {
                        type: 'fødsel',
                        antallBarn: 1,
                        fødselsdato: '2024-01-01',
                    },
                    endringsdato: '2024-01-01',
                    uttaksplan: {
                        ønskerJustertUttakVedFødsel: UTTAKSPLAN_METADATA.ønskerJustertUttakVedFødsel,
                        perioder: [UTTAKSPLAN_PERIODE],
                    },
                    vedlegg: VEDLEGG[Skjemanummer.ETTERLØNN_ELLER_SLUTTVEDERLAG],
                } satisfies EndringssøknadForeldrepengerDto,
            }),
        );
    });

    it.each([
        ['ingen perioder', []],
        [
            'bare perioder for den andre forelderen',
            [
                {
                    fom: UTTAKSPLAN_PERIODE.fom,
                    tom: UTTAKSPLAN_PERIODE.tom,
                    annenPart: { forelder: 'FAR_MEDMOR', kontoType: 'FEDREKVOTE', flerbarnsdager: false },
                },
            ],
        ],
        ['bare utsettelse', [{ ...EKSISTERENDE_PERIODE, fom: '2024-01-01', tom: '2024-10-10' }]],
    ] satisfies Array<[string, UttakPeriodeDto[]]>)(
        'skal ikke sende inn søknad når søkeren har %s',
        async (_beskrivelse, uttaksplan) => {
            const postMock = vi.spyOn(ky, 'post');
            const deleteMock = vi.spyOn(ky, 'delete');

            const { result } = renderHook(() => useSendSøknad(DEFAULT_SØKER_INFO, false, saker), {
                wrapper: getWrapper(uttaksplan),
            });

            const resultat = await act(() => result.current.sendSøknad());

            expect(resultat).toBe('MANGLER_UTTAKSPERIODER');
            expect(postMock).not.toHaveBeenCalled();
            expect(deleteMock).not.toHaveBeenCalled();
        },
    );

    it('skal ikke sende inn endringssøknad når søkeren har slettet alle sine perioder', async () => {
        const postMock = vi.spyOn(ky, 'post');
        const deleteMock = vi.spyOn(ky, 'delete');

        const { result } = renderHook(() => useSendSøknad(DEFAULT_SØKER_INFO, true, saker), {
            wrapper: getWrapper([]),
        });

        const resultat = await act(() => result.current.sendSøknad());

        expect(resultat).toBe('MANGLER_UTTAKSPERIODER');
        expect(postMock).not.toHaveBeenCalled();
        expect(deleteMock).not.toHaveBeenCalled();
    });

    it('skal ikke sende inn endringssøknad når søkeren bare har uendrede, avslåtte perioder', async () => {
        const postMock = vi.spyOn(ky, 'post');
        const deleteMock = vi.spyOn(ky, 'delete');

        const avslåttPeriode = {
            ...UTTAKSPLAN_PERIODE,
            søker: {
                ...UTTAKSPLAN_PERIODE.søker,
                resultat: { innvilget: false, trekkerDager: true, trekkerMinsterett: false, årsak: 'ANNET' },
            },
        } satisfies UttakPeriodeDto;

        const { result } = renderHook(() => useSendSøknad(DEFAULT_SØKER_INFO, true, saker), {
            wrapper: getWrapper([avslåttPeriode], [avslåttPeriode]),
        });

        const resultat = await act(() => result.current.sendSøknad());

        expect(resultat).toBe('MANGLER_UTTAKSPERIODER');
        expect(postMock).not.toHaveBeenCalled();
        expect(deleteMock).not.toHaveBeenCalled();
    });

    it('skal ikke sende inn endringssøknad når endringsdato er undefined (ingen virkedagsendring i planen)', async () => {
        const postMock = vi.spyOn(ky, 'post');
        const deleteMock = vi.spyOn(ky, 'delete');

        const { result } = renderHook(() => useSendSøknad(DEFAULT_SØKER_INFO, true, saker), {
            wrapper: getWrapper([UTTAKSPLAN_PERIODE], [UTTAKSPLAN_PERIODE]),
        });

        const resultat = await act(() => result.current.sendSøknad());

        expect(resultat).toBe('MANGLER_UTTAKSPERIODER');
        expect(postMock).not.toHaveBeenCalled();
        expect(deleteMock).not.toHaveBeenCalled();
    });

    it('skal sende inn endringssøknad når søkeren har fjernet sin del av et samtidig uttak og resten er avslått', async () => {
        const postMock = vi.spyOn(ky, 'post').mockReturnValue({
            json: () => Promise.resolve(),
        } as ResponsePromise<void>);
        vi.spyOn(ky, 'delete').mockReturnValue(undefined as unknown as ResponsePromise<unknown>);

        const avslåttJanuar = {
            fom: '2024-01-01',
            tom: '2024-01-31',
            søker: {
                ...UTTAKSPLAN_PERIODE.søker,
                resultat: { innvilget: false, trekkerDager: true, trekkerMinsterett: false, årsak: 'ANNET' },
            },
        } satisfies UttakPeriodeDto;
        const farsFebruar = {
            fom: '2024-02-01',
            tom: '2024-02-29',
            annenPart: { forelder: 'FAR_MEDMOR', kontoType: 'FEDREKVOTE', samtidigUttak: 50, flerbarnsdager: false },
        } satisfies UttakPeriodeDto;
        const samtidigFebruar = {
            ...farsFebruar,
            søker: { ...UTTAKSPLAN_PERIODE.søker, samtidigUttak: 50 },
        } satisfies UttakPeriodeDto;

        const { result } = renderHook(() => useSendSøknad(DEFAULT_SØKER_INFO, true, saker), {
            wrapper: getWrapper([avslåttJanuar, farsFebruar], [avslåttJanuar, samtidigFebruar]),
        });

        const resultat = await act(() => result.current.sendSøknad());

        expect(resultat).toBe('SENDT');
        expect(postMock).toHaveBeenCalledWith(
            API_URLS.endreSøknad,
            expect.objectContaining({ json: expect.objectContaining({ endringsdato: '2024-02-01' }) }),
        );
    });

    describe('feil ved innsending', () => {
        const FEILMELDING_UTEN_CALL_ID = nbMessages['useSendSøknad.FeilVedInnsending.UtenCallId'];

        const lagHttpError = (status: number, data?: FpSoknadProblemDetails): HTTPError => {
            const error = new HTTPError(
                new Response(null, { status }),
                new Request(`https://example.com${API_URLS.sendSøknad}`),
                {} as never,
            );
            error.data = data;
            return error;
        };

        const mockInnsendingsfeil = (error: Error) => {
            const postMock = vi.spyOn(ky, 'post').mockImplementation(() => {
                throw error;
            });
            const deleteMock = vi.spyOn(ky, 'delete').mockReturnValue(undefined as unknown as ResponsePromise<unknown>);
            return { postMock, deleteMock };
        };

        const renderSendSøknad = (erEndringssøknad: boolean) =>
            renderHook(
                () => ({
                    ...useSendSøknad(DEFAULT_SØKER_INFO, erEndringssøknad, saker),
                    location: useLocation(),
                }),
                { wrapper: getWrapper() },
            );

        const sendOgFangFeil = async (sendSøknad: () => Promise<unknown>): Promise<unknown> => {
            let feil: unknown;
            await act(async () => {
                try {
                    await sendSøknad();
                } catch (error: unknown) {
                    feil = error;
                }
            });
            return feil;
        };

        describe.each([false, true])('når erEndringssøknad=%s', (erEndringssøknad) => {
            it.each([400, 404, 413, 422, 500, 501, 502, 503, 504])(
                'skal gi feil og ikke vise kvittering ved HTTP %i',
                async (status) => {
                    const { postMock, deleteMock } = mockInnsendingsfeil(lagHttpError(status));
                    const { result } = renderSendSøknad(erEndringssøknad);

                    const feil = await sendOgFangFeil(result.current.sendSøknad);

                    expect(feil).toBeInstanceOf(ApiError);
                    expect((feil as ApiError).message).toBe(FEILMELDING_UTEN_CALL_ID);
                    expect(postMock).toHaveBeenCalledOnce();
                    expect(deleteMock).not.toHaveBeenCalled();
                    expect(result.current.location.pathname).not.toBe(SøknadRoutes.KVITTERING);
                    await waitFor(() => expect(result.current.errorSendSøknad).toBe(feil));
                },
            );

            it.each([
                ['timeout', new TimeoutError(new Request(`https://example.com${API_URLS.sendSøknad}`))],
                ['nettverksfeil', new NetworkError(new Request(`https://example.com${API_URLS.sendSøknad}`))],
                ['401 (utløpt sesjon)', lagHttpError(401)],
                ['403', lagHttpError(403)],
            ])('skal gi feil og ikke vise kvittering ved %s', async (_beskrivelse, error) => {
                const { deleteMock } = mockInnsendingsfeil(error);
                const { result } = renderSendSøknad(erEndringssøknad);

                const feil = await sendOgFangFeil(result.current.sendSøknad);

                expect(feil).toBe(error);
                expect(deleteMock).not.toHaveBeenCalled();
                expect(result.current.location.pathname).not.toBe(SøknadRoutes.KVITTERING);
                await waitFor(() => expect(result.current.errorSendSøknad).toBe(error));
            });
        });

        it('skal vise de første seks tegnene i callId i feilmeldingen', async () => {
            mockInnsendingsfeil(
                lagHttpError(500, { feilkode: 'GENERELL', feilmelding: 'Noe gikk galt', callId: 'abc123def456' }),
            );
            const { result } = renderSendSøknad(false);

            const feil = await sendOgFangFeil(result.current.sendSøknad);

            expect((feil as ApiError).message).toMatch(/feil-id: abc123$/);
        });

        it('skal vise kvittering og slette mellomlagring ved 409, fordi samme søknad allerede er mottatt', async () => {
            const { deleteMock } = mockInnsendingsfeil(lagHttpError(409));
            const { result } = renderSendSøknad(false);

            const resultat = await act(() => result.current.sendSøknad());

            expect(resultat).toBe('SENDT');
            expect(deleteMock).toHaveBeenCalledOnce();
            expect(result.current.location.pathname).toBe(SøknadRoutes.KVITTERING);
        });
    });
});
