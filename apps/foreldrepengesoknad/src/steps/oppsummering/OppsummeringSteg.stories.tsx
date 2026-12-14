import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { API_URLS } from 'api/queries';
import { Action, ContextDataType, FpDataContext } from 'appData/FpDataContext';
import { SøknadRoutes } from 'appData/routes';
import dayjs from 'dayjs';
import { HttpResponse, http } from 'msw';
import { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';
import { annenPartVedtak } from 'storybookData/annenPartVedtak';
import { AndreInntektskilder } from 'types/AndreInntektskilder';
import { AnnenForelder } from 'types/AnnenForelder';
import { VedleggDataType } from 'types/VedleggDataType';

import { AttachmentType, BarnType, ISO_DATE_FORMAT, Skjemanummer } from '@navikt/fp-constants';
import {
    ArbeidsforholdOgInntektFp,
    Barn,
    EksternArbeidsforholdDto_fpoversikt,
    FellesUttaksplanDto,
    FpPersonopplysningerDto_fpoversikt,
    Frilans,
    KontoBeregningDto,
    NæringDto,
    SøkersituasjonFp,
    Utenlandsopphold,
    UtenlandsoppholdPeriode,
    UttakPeriodeDto,
} from '@navikt/fp-types';

import preview from '../../../.storybook/preview';
import { OppsummeringSteg } from './OppsummeringSteg';

const promiseAction = () => () => {
    action('button-click')();
    return Promise.resolve();
};

const defaultSøkerinfoMor = {
    fnr: '02520489226',
    navn: { fornavn: 'MOR', etternavn: 'MYGG' },
    kjønn: 'K',
    fødselsdato: '1978-04-19',
    erGift: true,
    barn: [
        {
            fnr: '21091981146',
            fødselsdato: '2021-03-15',
            annenPart: {
                fnr: '08099017784',
                fødselsdato: '1985-03-12',
                navn: { fornavn: 'LEALAUS', etternavn: 'BÆREPOSE' },
            },
            navn: { fornavn: 'KLØKTIG', etternavn: 'MIDTPUNKT' },
            kjønn: 'M',
        },
    ],
    arbeidsforhold: [
        {
            arbeidsgiverId: '1',
            arbeidsgiverNavn: 'Arbeidsgiver AS',
            arbeidsgiverIdType: 'orgnr',
            fom: '2021-01-01',
            stillingsprosent: 50,
        },
    ],
    frilansoppdrag: [],
    selvstendigNæring: [],
} satisfies FpPersonopplysningerDto_fpoversikt;

const defaultSøkerinfoFar = {
    fnr: '08099017784',
    navn: { fornavn: 'FAR', etternavn: 'MYGG' },
    kjønn: 'M',
    fødselsdato: '1978-04-19',
    erGift: false,
    barn: [
        {
            fnr: '1',
            fødselsdato: '2021-03-15',
            annenPart: {
                fnr: '12038517080',
                fødselsdato: '1985-03-12',
                navn: { fornavn: 'LEALAUS', etternavn: 'BÆREPOSE' },
            },
            navn: { fornavn: 'KLØKTIG', etternavn: 'MIDTPUNKT' },
            kjønn: 'K',
        },
    ],
    arbeidsforhold: [],
    frilansoppdrag: [],
    selvstendigNæring: [],
} satisfies FpPersonopplysningerDto_fpoversikt;

const defaultBarn = {
    type: BarnType.FØDT,
    fødselsdatoer: ['2021-03-15'],
    antallBarn: 1,
} satisfies Barn;

const defaultSøkersituasjon = {
    situasjon: 'fødsel',
    rolle: 'mor',
} satisfies SøkersituasjonFp;

const defaultAnnenForelder = {
    kanIkkeOppgis: true,
} as const;

const defaultUtenlandsopphold = {
    harBoddUtenforNorgeSiste12Mnd: false,
    skalBoUtenforNorgeNeste12Mnd: false,
};

const defaultUttaksplan = [
    {
        fom: '2021-11-24',
        tom: '2021-12-14',
        søker: { forelder: 'MOR', kontoType: 'FORELDREPENGER_FØR_FØDSEL', flerbarnsdager: false },
    },
    {
        fom: '2021-12-15',
        tom: '2022-01-25',
        søker: { utsettelseÅrsak: 'SØKER_INNLAGT', forelder: 'MOR', flerbarnsdager: false },
    },
    {
        fom: '2022-03-30',
        tom: '2022-06-07',
        søker: { forelder: 'MOR', kontoType: 'FELLESPERIODE', flerbarnsdager: false },
    },
] satisfies UttakPeriodeDto[];

const defaultUttaksplanFar = [
    {
        fom: '2022-01-26',
        tom: '2022-03-14',
        søker: { forelder: 'FAR_MEDMOR', kontoType: 'FEDREKVOTE', flerbarnsdager: false },
    },
    {
        fom: '2022-03-15',
        tom: '2022-06-25',
        søker: { forelder: 'FAR_MEDMOR', kontoType: 'FELLESPERIODE', flerbarnsdager: false },
    },
] satisfies UttakPeriodeDto[];

const defaultUttaksplanFarAleneomsorg = [
    {
        fom: '2021-11-24',
        tom: '2021-12-14',
        søker: {
            forelder: 'FAR_MEDMOR',
            kontoType: 'FORELDREPENGER',
            flerbarnsdager: false,
            morsAktivitet: 'IKKE_OPPGITT',
        },
    },
    {
        fom: '2021-12-15',
        tom: '2022-06-07',
        søker: { forelder: 'FAR_MEDMOR', kontoType: 'FORELDREPENGER', flerbarnsdager: false },
    },
] satisfies UttakPeriodeDto[];

// «Bare far har rett»-scenario der far ikkje har søkt om pause i ein periode mor ikkje har rett:
// perioden blir avslått, men trekkjer likevel dagar frå kvoten, og skal difor visast som
// «Trekte dager» — ikkje med namnet på stønadskontoen.
const defaultUttaksplanFarAleneomsorgMedTaptPeriode = [
    ...defaultUttaksplanFarAleneomsorg,
    {
        fom: '2022-06-08',
        tom: '2022-06-21',
        søker: {
            forelder: 'FAR_MEDMOR',
            kontoType: 'FORELDREPENGER',
            flerbarnsdager: false,
            resultat: {
                innvilget: false,
                trekkerDager: true,
                trekkerMinsterett: false,
                årsak: 'AVSLAG_HULL_MELLOM_FORELDRENES_PERIODER',
            },
        },
    },
] satisfies UttakPeriodeDto[];

const defaultArbeidsforholdOgInntekt = {
    harJobbetSomFrilans: false,
    harJobbetSomSelvstendigNæringsdrivende: false,
} satisfies ArbeidsforholdOgInntektFp;

const defaultVedlegg = {
    [Skjemanummer.BEKREFTELSE_DELTAR_KVALIFISERINGSPROGRAM]: [],
    [Skjemanummer.DOK_DELTAKELSE_I_INTRODUKSJONSPROGRAMMET]: [],
    [Skjemanummer.DOK_INNLEGGELSE_BARN]: [],
    [Skjemanummer.DOK_INNLEGGELSE_MOR]: [],
    [Skjemanummer.DOK_INNLEGGELSE_FAR]: [],
    [Skjemanummer.DOK_SYKDOM_MOR]: [],
    [Skjemanummer.DOK_SYKDOM_FAR]: [],
    [Skjemanummer.DOK_ARBEID_MOR]: [],
    [Skjemanummer.DOK_UTDANNING_MOR]: [],
    [Skjemanummer.DOK_UTDANNING_OG_ARBEID_MOR]: [],
    [Skjemanummer.OMSORGSOVERTAKELSE]: [],
    [Skjemanummer.DOK_AV_ALENEOMSORG]: [],
    [Skjemanummer.TERMINBEKREFTELSE]: [],
    [Skjemanummer.DOK_MILITÆR_SILVIL_TJENESTE]: [],
    [Skjemanummer.ETTERLØNN_ELLER_SLUTTVEDERLAG]: [],
};

const annenForelderKariNordmann = {
    erAleneOmOmsorg: false,
    fornavn: 'Kari',
    etternavn: 'Nordmann',
    fnr: '02520489226',
    harRettPåForeldrepengerINorge: true,
    kanIkkeOppgis: false,
    erInformertOmSøknaden: true,
};

const arbeidsforholdMorJobber80Prosent = [
    {
        arbeidsgiverId: '1',
        arbeidsgiverIdType: 'orgnr',
        arbeidsgiverNavn: 'Mors Arbeidsplass AS',
        stillingsprosent: 80,
        fom: dayjs().subtract(5, 'year').format('YYYY-MM-DD'),
    },
] satisfies EksternArbeidsforholdDto_fpoversikt[];

const STØNADSKONTO_100 = {
    kontoer: [
        {
            konto: 'MØDREKVOTE',
            dager: 75,
        },
        {
            konto: 'FEDREKVOTE',
            dager: 75,
        },
        {
            konto: 'FELLESPERIODE',
            dager: 80,
        },
        {
            konto: 'FORELDREPENGER_FØR_FØDSEL',
            dager: 15,
        },
        {
            konto: 'AKTIVITETSFRI_KVOTE',
            dager: 50,
        },
        {
            konto: 'FORELDREPENGER',
            dager: 150,
        },
    ],
    minsteretter: {
        farRundtFødsel: 0,
        toTette: 0,
    },
} satisfies KontoBeregningDto;

const STØNADSKONTO_80 = {
    kontoer: [
        {
            konto: 'MØDREKVOTE',
            dager: 95,
        },
        {
            konto: 'FEDREKVOTE',
            dager: 95,
        },
        {
            konto: 'FELLESPERIODE',
            dager: 90,
        },
        {
            konto: 'FORELDREPENGER_FØR_FØDSEL',
            dager: 15,
        },
        {
            konto: 'AKTIVITETSFRI_KVOTE',
            dager: 60,
        },
        {
            konto: 'FORELDREPENGER',
            dager: 190,
        },
    ],
    minsteretter: {
        farRundtFødsel: 0,
        toTette: 0,
    },
} satisfies KontoBeregningDto;

type StoryArgs = {
    søkerinfo?: FpPersonopplysningerDto_fpoversikt;
    søkersituasjon?: SøkersituasjonFp;
    annenForelder?: AnnenForelder;
    utenlandsopphold?: Utenlandsopphold;
    utenlandsoppholdSenere?: UtenlandsoppholdPeriode[];
    utenlandsoppholdTidligere?: UtenlandsoppholdPeriode[];
    barn?: Barn;
    arbeidsforholdOgInntekt?: ArbeidsforholdOgInntektFp;
    frilans?: Frilans;
    egenNæring?: NæringDto;
    andreInntekter?: AndreInntektskilder[];
    vedlegg?: VedleggDataType;
    uttaksplan?: UttakPeriodeDto[];
    opprinneligUttaksplan?: UttakPeriodeDto[];
    manglerUttaksplan?: boolean;
    gåTilNesteSide?: (action: Action) => void;
} & ComponentProps<typeof OppsummeringSteg>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'steps/Oppsummering',
    component: OppsummeringSteg,

    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.mellomlagring, () => new HttpResponse(null, { status: 200 })),
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': STØNADSKONTO_80,
                    '100': STØNADSKONTO_100,
                }),
            ),
        );
    },

    render: ({
        søkersituasjon = defaultSøkersituasjon,
        annenForelder = defaultAnnenForelder,
        barn = defaultBarn,
        utenlandsopphold = defaultUtenlandsopphold,
        utenlandsoppholdSenere,
        utenlandsoppholdTidligere,
        arbeidsforholdOgInntekt = defaultArbeidsforholdOgInntekt,
        frilans,
        egenNæring,
        andreInntekter,
        gåTilNesteSide,
        vedlegg = defaultVedlegg,
        uttaksplan = defaultUttaksplan,
        opprinneligUttaksplan,
        manglerUttaksplan = false,
        ...rest
    }) => {
        const freshQueryClient = new QueryClient({
            defaultOptions: {
                queries: {
                    retry: false,
                },
            },
        });
        return (
            <QueryClientProvider client={freshQueryClient}>
                <MemoryRouter initialEntries={[SøknadRoutes.OPPSUMMERING]}>
                    <FpDataContext
                        onDispatch={gåTilNesteSide}
                        initialState={{
                            [ContextDataType.ARBEIDSFORHOLD_OG_INNTEKT]: arbeidsforholdOgInntekt,
                            [ContextDataType.FRILANS]: frilans,
                            [ContextDataType.EGEN_NÆRING]: egenNæring,
                            [ContextDataType.ANDRE_INNTEKTSKILDER]: andreInntekter,
                            [ContextDataType.ANNEN_FORELDER]: annenForelder,
                            [ContextDataType.SØKERSITUASJON]: søkersituasjon,
                            [ContextDataType.HAR_JUSTERT_UTTAK_VED_FØDSEL]: false,
                            [ContextDataType.OM_BARNET]: barn,
                            [ContextDataType.UTENLANDSOPPHOLD]: utenlandsopphold,
                            [ContextDataType.UTENLANDSOPPHOLD_SENERE]: utenlandsoppholdSenere,
                            [ContextDataType.UTENLANDSOPPHOLD_TIDLIGERE]: utenlandsoppholdTidligere,
                            [ContextDataType.PERIODE_MED_FORELDREPENGER]: '100',
                            [ContextDataType.UTTAKSPLAN]: manglerUttaksplan ? undefined : uttaksplan,
                            ...(opprinneligUttaksplan && {
                                [ContextDataType.VALGT_EKSISTERENDE_SAKSNR]: '1',
                                [ContextDataType.OPPRINNELIG_UTTAKSPLAN]: {
                                    saksnummer: '1',
                                    perioder: opprinneligUttaksplan,
                                },
                            }),
                            [ContextDataType.VEDLEGG]: vedlegg,
                        }}
                    >
                        <OppsummeringSteg {...rest} />
                    </FpDataContext>
                </MemoryRouter>
            </QueryClientProvider>
        );
    },
});

export const Default = meta.story({
    args: {
        erEndringssøknad: false,
        sendSøknad: () => Promise.resolve('SENDT'),
        søkerInfo: defaultSøkerinfoMor,
        avbrytSøknad: action('button-click'),
        mellomlagreSøknadOgNaviger: promiseAction(),
    },
});

export const ManglerUttaksplan = meta.story({
    args: {
        ...Default.input.args,
        manglerUttaksplan: true,
    },
});

export const ManglerUttaksperioderVedInnsending = meta.story({
    args: {
        ...Default.input.args,
        sendSøknad: () => Promise.resolve('MANGLER_UTTAKSPERIODER'),
    },
});

export const MorMedAnnenForelderUgift = meta.story({
    args: {
        ...Default.input.args,
        annenForelder: {
            erAleneOmOmsorg: false,
            fornavn: 'Espen',
            etternavn: 'Utvikler',
            fnr: '08099017784',
            harRettPåForeldrepengerINorge: true,
            kanIkkeOppgis: false,
        },
        barn: {
            type: BarnType.UFØDT,
            antallBarn: 1,
            termindato: '2025-10-01',
        },
        søkerInfo: {
            ...defaultSøkerinfoMor,
            erGift: false,
        },
    },
});

export const MorMedAleneOmsorg = meta.story({
    args: {
        ...Default.input.args,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'mor',
        },
        annenForelder: {
            erAleneOmOmsorg: true,
            fornavn: 'Ingen',
            etternavn: 'Omsorg',
            fnr: '08099017784',
            kanIkkeOppgis: false,
        },
    },
});

export const FarMedAleneOmsorg = meta.story({
    args: {
        ...Default.input.args,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        søkerInfo: {
            ...defaultSøkerinfoFar,
        },
        annenForelder: {
            erAleneOmOmsorg: true,
            fornavn: 'Ingen',
            etternavn: 'Omsorg',
            fnr: '02520489226',
            kanIkkeOppgis: false,
        },
        barn: {
            type: BarnType.UFØDT,
            antallBarn: 2,
            termindato: '2025-10-01',
        },
        uttaksplan: defaultUttaksplanFarAleneomsorg,
    },
});

export const FarMedUførMorUgift = meta.story({
    args: {
        ...Default.input.args,
        søkersituasjon: { situasjon: 'fødsel', rolle: 'far' },
        annenForelder: {
            erAleneOmOmsorg: false,
            fornavn: 'Eline',
            etternavn: 'Utvikler',
            fnr: '02520489226',
            harRettPåForeldrepengerINorge: false,
            harRettPåForeldrepengerIEØS: false,
            kanIkkeOppgis: false,
            erMorUfør: true,
        },
        søkerInfo: {
            ...defaultSøkerinfoFar,
            erGift: false,
        },
        barn: {
            type: BarnType.UFØDT,
            antallBarn: 1,
            termindato: '2025-10-01',
        },
        uttaksplan: defaultUttaksplanFarAleneomsorg,
    },
});

export const FarMedUførMorUgiftMedTaptPeriode = meta.story({
    args: {
        ...FarMedUførMorUgift.input.args,
        uttaksplan: defaultUttaksplanFarAleneomsorgMedTaptPeriode,
    },
});

export const FarMedMorSomHarRettIEØS = meta.story({
    args: {
        ...Default.input.args,
        søkersituasjon: { situasjon: 'fødsel', rolle: 'far' },
        annenForelder: {
            erAleneOmOmsorg: false,
            fornavn: 'Anne',
            etternavn: 'Forelder',
            fnr: '02520489226',
            harOppholdtSegIEØS: true,
            harRettPåForeldrepengerINorge: false,
            harRettPåForeldrepengerIEØS: true,
            kanIkkeOppgis: false,
        },
        søkerInfo: {
            ...defaultSøkerinfoFar,
        },
        uttaksplan: defaultUttaksplanFar,
    },
});

export const FarMedMorSomHarOppholdsSegIEØSMenIkkeHarRettIEØS = meta.story({
    args: {
        ...Default.input.args,
        søkersituasjon: { situasjon: 'fødsel', rolle: 'far' },
        annenForelder: {
            erAleneOmOmsorg: false,
            fornavn: 'Anne',
            etternavn: 'Forelder',
            fnr: '02520489226',
            harOppholdtSegIEØS: true,
            harRettPåForeldrepengerINorge: false,
            harRettPåForeldrepengerIEØS: false,
            kanIkkeOppgis: false,
        },
        søkerInfo: {
            ...defaultSøkerinfoFar,
        },
        uttaksplan: defaultUttaksplanFar,
    },
});

export const FarMedMorSomHarRettINorge = meta.story({
    args: {
        ...Default.input.args,
        søkersituasjon: { situasjon: 'fødsel', rolle: 'far' },
        annenForelder: {
            erAleneOmOmsorg: false,
            fornavn: 'Frida',
            etternavn: 'Norsk',
            fnr: '02520489226',
            harRettPåForeldrepengerINorge: true,
            kanIkkeOppgis: false,
        },
        søkerInfo: {
            ...defaultSøkerinfoFar,
        },
        uttaksplan: defaultUttaksplanFar,
    },
});

export const FarMedMorSomHarVedtak = meta.story({
    args: FarMedMorSomHarRettINorge.input.args,

    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.mellomlagring, () => new HttpResponse(null, { status: 200 })),
            http.post(API_URLS.uttaksplan, () => HttpResponse.json(annenPartVedtak)),
        );
    },
});

export const MorMedAdoptertBarn = meta.story({
    args: {
        ...Default.input.args,
        søkersituasjon: {
            rolle: 'mor',
            situasjon: 'adopsjon',
        },
        barn: {
            type: BarnType.ADOPTERT_STEBARN,
            antallBarn: 1,
            adopsjonsdato: '2021-10-01',
            fødselsdatoer: ['2021-01-01'],
        } satisfies Barn,
    },
});

export const MorMedUtenlandsopphold = meta.story({
    args: {
        ...Default.input.args,
        utenlandsopphold: {
            skalBoUtenforNorgeNeste12Mnd: true,
            harBoddUtenforNorgeSiste12Mnd: true,
        },
        utenlandsoppholdSenere: [
            {
                landkode: 'SWE',
                fom: dayjs().format(ISO_DATE_FORMAT),
                tom: dayjs().add(100, 'days').format(ISO_DATE_FORMAT),
            },
        ],

        utenlandsoppholdTidligere: [
            {
                landkode: 'SWE',
                fom: dayjs().subtract(10, 'months').format(ISO_DATE_FORMAT),
                tom: dayjs().subtract(1, 'days').format(ISO_DATE_FORMAT),
            },
        ],
    },
});

export const MorMedArbeidsforholdOgAndreInntekter = meta.story({
    args: {
        ...Default.input.args,
        arbeidsforholdOgInntekt: {
            harJobbetSomFrilans: true,
            harJobbetSomSelvstendigNæringsdrivende: false,
        },
        frilans: {
            oppstart: '2019-01-01',
        },
        annenForelder: {
            ...defaultAnnenForelder,
        },
        søkerInfo: {
            ...defaultSøkerinfoMor,
            arbeidsforhold: [
                {
                    arbeidsgiverId: '1',
                    arbeidsgiverIdType: 'orgnr',
                    arbeidsgiverNavn: 'Auto Joachim Bilpleie',
                    stillingsprosent: 80,
                    fom: '2015-01-01',
                },
                {
                    arbeidsgiverId: '2',
                    arbeidsgiverIdType: 'orgnr',
                    arbeidsgiverNavn: 'Taco Express',
                    stillingsprosent: 20,
                    fom: '2019-01-01',
                    tom: '2021-01-01',
                },
            ],
        },
    },
});

export const MorMedSelvstendigNæringsdrivende = meta.story({
    args: {
        ...Default.input.args,
        arbeidsforholdOgInntekt: {
            harJobbetSomFrilans: false,
            harJobbetSomSelvstendigNæringsdrivende: true,
        },
        egenNæring: {
            navnPåNæringen: 'Fiske',
            fom: '2018-01-01',
            tom: '2021-01-01',
            næringstype: 'FISKE',
            organisasjonsnummer: '123',
            næringsinntekt: 1_000_000,
            registrertINorge: true,
            harBlittYrkesaktivILøpetAvDeTreSisteFerdigliknedeÅrene: true,
            hattVarigEndringAvNæringsinntektSiste4Kalenderår: true,
        },
        annenForelder: {
            ...defaultAnnenForelder,
        },
        søkerInfo: defaultSøkerinfoMor,
    },
});

export const MorMedSelvstendigNæringsdrivendeUtenDiverse = meta.story({
    args: {
        ...Default.input.args,
        arbeidsforholdOgInntekt: {
            harJobbetSomFrilans: false,
            harJobbetSomSelvstendigNæringsdrivende: true,
        },
        egenNæring: {
            navnPåNæringen: 'Fiske',
            fom: '2018-01-01',
            tom: '2021-01-01',
            næringstype: 'FISKE',
            registrertILand: 'SWE',
            registrertINorge: false,
            harBlittYrkesaktivILøpetAvDeTreSisteFerdigliknedeÅrene: false,
            hattVarigEndringAvNæringsinntektSiste4Kalenderår: false,
        },
        annenForelder: {
            ...defaultAnnenForelder,
        },
        søkerInfo: defaultSøkerinfoMor,
    },
});

export const MorMedAndreInntekterJobbIUtlandet = meta.story({
    args: {
        ...Default.input.args,
        arbeidsforholdOgInntekt: {
            harJobbetSomFrilans: false,
            harJobbetSomSelvstendigNæringsdrivende: false,
        },
        andreInntekter: [
            {
                type: 'JOBB_I_UTLANDET',
                pågående: false,
                fom: '2018-01-01',
                tom: '2021-01-01',
                arbeidsgiverNavn: 'Statoil',
                land: 'SWE',
            },
            {
                type: 'MILITÆR_ELLER_SIVILTJENESTE',
                pågående: true,
                fom: '2022-01-01',
            },
            {
                type: 'ETTERLØNN_SLUTTPAKKE',
                fom: '2022-01-01',
                tom: '2023-01-01',
            },
        ],
        annenForelder: {
            ...defaultAnnenForelder,
        },
        søkerInfo: defaultSøkerinfoMor,
    },
});

export const MorMedAndreInntekterMilitærtjeneste = meta.story({
    args: {
        ...Default.input.args,
        arbeidsforholdOgInntekt: {
            harJobbetSomFrilans: false,
            harJobbetSomSelvstendigNæringsdrivende: false,
        },
        andreInntekter: [
            {
                type: 'MILITÆR_ELLER_SIVILTJENESTE',
                pågående: false,
                fom: '2018-01-01',
                tom: '2021-01-01',
            },
        ],
        annenForelder: {
            ...defaultAnnenForelder,
        },
        søkerInfo: defaultSøkerinfoMor,
    },
});

const FIL_INFO = {
    filesize: 1234,
    url: 'test',
    id: '1',
    file: new File(['abc'.repeat(100_000)], 'Filnavn1.jpg'),
    pending: false,
    uploaded: true,
    innsendingsType: 'LASTET_OPP',
} as const;

const FIL_INFO_UTTAK_MED_PERIODE = {
    ...FIL_INFO,
    dokumenterer: {
        type: 'UTTAK' as const,
        perioder: [
            {
                fom: '2024-01-01',
                tom: '2024-10-01',
            },
        ],
    },
};

export const VisAlleVedlegg = meta.story({
    args: {
        ...Default.input.args,
        vedlegg: {
            ...defaultVedlegg,
            [Skjemanummer.ETTERLØNN_ELLER_SLUTTVEDERLAG]: [
                {
                    ...FIL_INFO,
                    filename: 'etterlønn.pdf',
                    type: AttachmentType.ANNEN_INNTEKT,
                    skjemanummer: Skjemanummer.ETTERLØNN_ELLER_SLUTTVEDERLAG,
                    innsendingsType: 'LASTET_OPP',
                    dokumenterer: {
                        type: 'OPPTJENING',
                        perioder: [
                            {
                                fom: '2024-01-01',
                                tom: '2024-10-01',
                            },
                        ],
                    },
                },
                {
                    ...FIL_INFO,
                    filename: 'etterlønn2.pdf',
                    type: AttachmentType.ANNEN_INNTEKT,
                    innsendingsType: 'LASTET_OPP',
                    skjemanummer: Skjemanummer.ETTERLØNN_ELLER_SLUTTVEDERLAG,
                },
            ],
            [Skjemanummer.DOK_MILITÆR_SILVIL_TJENESTE]: [
                {
                    ...FIL_INFO,
                    filename: 'siviltjeneste.pdf',
                    type: AttachmentType.ANNEN_INNTEKT,
                    innsendingsType: 'LASTET_OPP',
                    skjemanummer: Skjemanummer.DOK_MILITÆR_SILVIL_TJENESTE,
                    dokumenterer: {
                        type: 'OPPTJENING',
                        perioder: [
                            {
                                fom: '2024-01-01',
                                tom: '2024-10-01',
                            },
                        ],
                    },
                },
            ],
            [Skjemanummer.OMSORGSOVERTAKELSE]: [
                {
                    ...FIL_INFO,
                    filename: 'omsorgsovertakelse.pdf',
                    type: AttachmentType.OMSORGSOVERTAKELSE,
                    skjemanummer: Skjemanummer.OMSORGSOVERTAKELSE,
                },
            ],
            [Skjemanummer.DOK_AV_ALENEOMSORG]: [
                {
                    ...FIL_INFO,
                    filename: 'aleneomsorg.pdf',
                    type: AttachmentType.ALENEOMSORG,
                    skjemanummer: Skjemanummer.DOK_AV_ALENEOMSORG,
                },
            ],
            [Skjemanummer.TERMINBEKREFTELSE]: [
                {
                    ...FIL_INFO,
                    filename: 'terminbekreftelse.pdf',
                    type: AttachmentType.TERMINBEKREFTELSE,
                    skjemanummer: Skjemanummer.TERMINBEKREFTELSE,
                },
            ],
            [Skjemanummer.DOK_DELTAKELSE_I_INTRODUKSJONSPROGRAMMET]: [
                {
                    ...FIL_INFO_UTTAK_MED_PERIODE,
                    filename: 'dok-deltakelse.pdf',
                    type: AttachmentType.MORS_AKTIVITET_DOKUMENTASJON,
                    skjemanummer: Skjemanummer.DOK_DELTAKELSE_I_INTRODUKSJONSPROGRAMMET,
                },
            ],
            [Skjemanummer.BEKREFTELSE_DELTAR_KVALIFISERINGSPROGRAM]: [
                {
                    ...FIL_INFO_UTTAK_MED_PERIODE,
                    filename: 'kvalifiseringsprogram.pdf',
                    type: AttachmentType.MORS_AKTIVITET_DOKUMENTASJON,
                    skjemanummer: Skjemanummer.BEKREFTELSE_DELTAR_KVALIFISERINGSPROGRAM,
                },
            ],
            [Skjemanummer.DOK_INNLEGGELSE_MOR]: [
                {
                    ...FIL_INFO_UTTAK_MED_PERIODE,
                    filename: 'innleggelse-mor.pdf',
                    type: AttachmentType.MORS_AKTIVITET_DOKUMENTASJON,
                    skjemanummer: Skjemanummer.DOK_INNLEGGELSE_MOR,
                },
            ],
            [Skjemanummer.DOK_INNLEGGELSE_BARN]: [
                {
                    ...FIL_INFO_UTTAK_MED_PERIODE,
                    filename: 'innleggelse-barn.pdf',
                    type: AttachmentType.MORS_AKTIVITET_DOKUMENTASJON,
                    skjemanummer: Skjemanummer.DOK_INNLEGGELSE_BARN,
                },
            ],
            [Skjemanummer.DOK_INNLEGGELSE_FAR]: [
                {
                    ...FIL_INFO_UTTAK_MED_PERIODE,
                    filename: 'innleggelse-far.pdf',
                    type: AttachmentType.MORS_AKTIVITET_DOKUMENTASJON,
                    skjemanummer: Skjemanummer.DOK_INNLEGGELSE_FAR,
                },
            ],
            [Skjemanummer.DOK_SYKDOM_MOR]: [
                {
                    ...FIL_INFO_UTTAK_MED_PERIODE,
                    filename: 'sykdom-mor.pdf',
                    type: AttachmentType.MORS_AKTIVITET_DOKUMENTASJON,
                    skjemanummer: Skjemanummer.DOK_SYKDOM_MOR,
                },
            ],
            [Skjemanummer.DOK_ARBEID_MOR]: [
                {
                    ...FIL_INFO_UTTAK_MED_PERIODE,
                    filename: 'dok-arbeid-mor.pdf',
                    type: AttachmentType.MORS_AKTIVITET_DOKUMENTASJON,
                    skjemanummer: Skjemanummer.DOK_ARBEID_MOR,
                },
            ],
            [Skjemanummer.DOK_UTDANNING_MOR]: [
                {
                    ...FIL_INFO_UTTAK_MED_PERIODE,
                    filename: 'dok-utdanning-mor.pdf',
                    type: AttachmentType.MORS_AKTIVITET_DOKUMENTASJON,
                    skjemanummer: Skjemanummer.DOK_UTDANNING_MOR,
                },
            ],
            [Skjemanummer.DOK_UTDANNING_OG_ARBEID_MOR]: [
                {
                    ...FIL_INFO_UTTAK_MED_PERIODE,
                    filename: 'dok-utdanning-og-arbeid-mor.pdf',
                    type: AttachmentType.MORS_AKTIVITET_DOKUMENTASJON,
                    skjemanummer: Skjemanummer.DOK_UTDANNING_OG_ARBEID_MOR,
                },
            ],
        },
    },
});

export const VisSendInnSenereVedlegg = meta.story({
    args: {
        ...Default.input.args,
        vedlegg: {
            ...(VisAlleVedlegg.input.args?.vedlegg &&
                Object.fromEntries(
                    Object.entries(VisAlleVedlegg.input.args.vedlegg).map((entry) => [
                        entry[0],
                        entry[1].map((value) => ({
                            ...value,
                            innsendingsType: 'SEND_SENERE',
                        })),
                    ]),
                )),
        },
    },
});

export const FarSøkerMorMåIkkeDokumentereArbeid = meta.story({
    args: {
        ...Default.input.args,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        søkerInfo: {
            ...defaultSøkerinfoFar,
            arbeidsforhold: arbeidsforholdMorJobber80Prosent,
        },
        annenForelder: annenForelderKariNordmann,
        vedlegg: {
            ...defaultVedlegg,
            [Skjemanummer.DOK_ARBEID_MOR]: [
                {
                    ...FIL_INFO_UTTAK_MED_PERIODE,
                    filename: 'dok-arbeid-mor.pdf',
                    type: AttachmentType.MORS_AKTIVITET_DOKUMENTASJON,
                    skjemanummer: Skjemanummer.DOK_ARBEID_MOR,
                    innsendingsType: 'AUTOMATISK',
                },
            ],
        },
        arbeidsforholdOgInntekt: {
            harJobbetSomFrilans: false,
            harJobbetSomSelvstendigNæringsdrivende: false,
        },
        uttaksplan: defaultUttaksplanFar,
    },

    beforeEach({ msw }) {
        msw.use(
            http.post(
                API_URLS.trengerDokumentereMorsArbeid,
                () => new HttpResponse(JSON.stringify(false), { status: 200 }),
            ),
        );
    },
});

export const FarSøkerMorMåIkkeDokumentereArbeidMåDokumenterUtdanning = meta.story({
    args: {
        ...Default.input.args,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        søkerInfo: {
            ...defaultSøkerinfoFar,
            arbeidsforhold: arbeidsforholdMorJobber80Prosent,
        },
        annenForelder: annenForelderKariNordmann,
        vedlegg: {
            ...defaultVedlegg,
            [Skjemanummer.DOK_ARBEID_MOR]: [
                {
                    ...FIL_INFO_UTTAK_MED_PERIODE,
                    filename: 'dok-arbeid-mor.pdf',
                    type: AttachmentType.MORS_AKTIVITET_DOKUMENTASJON,
                    skjemanummer: Skjemanummer.DOK_ARBEID_MOR,
                    innsendingsType: 'AUTOMATISK',
                },
            ],
            [Skjemanummer.DOK_UTDANNING_MOR]: [
                {
                    ...FIL_INFO_UTTAK_MED_PERIODE,
                    filename: 'dok-utdanning-mor.pdf',
                    type: AttachmentType.MORS_AKTIVITET_DOKUMENTASJON,
                    skjemanummer: Skjemanummer.DOK_UTDANNING_MOR,
                    innsendingsType: 'SEND_SENERE',
                },
            ],
        },
        arbeidsforholdOgInntekt: {
            harJobbetSomFrilans: false,
            harJobbetSomSelvstendigNæringsdrivende: false,
        },
        uttaksplan: defaultUttaksplanFar,
    },

    beforeEach({ msw }) {
        msw.use(
            http.post(
                API_URLS.trengerDokumentereMorsArbeid,
                () => new HttpResponse(JSON.stringify(false), { status: 200 }),
            ),
        );
    },
});

export const FarSøkerMorMåDokumentereArbeid = meta.story({
    args: {
        ...Default.input.args,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        søkerInfo: {
            ...defaultSøkerinfoFar,
            arbeidsforhold: [
                {
                    ...arbeidsforholdMorJobber80Prosent[0]!,
                    stillingsprosent: 70,
                },
            ],
        },
        annenForelder: annenForelderKariNordmann,
        vedlegg: {
            ...defaultVedlegg,
            [Skjemanummer.DOK_ARBEID_MOR]: [
                {
                    ...FIL_INFO_UTTAK_MED_PERIODE,
                    filename: 'dok-arbeid-mor.pdf',
                    type: AttachmentType.MORS_AKTIVITET_DOKUMENTASJON,
                    skjemanummer: Skjemanummer.DOK_ARBEID_MOR,
                    innsendingsType: 'SEND_SENERE',
                },
            ],
        },
        arbeidsforholdOgInntekt: {
            harJobbetSomFrilans: false,
            harJobbetSomSelvstendigNæringsdrivende: false,
        },
        uttaksplan: defaultUttaksplanFar,
    },

    beforeEach({ msw }) {
        msw.use(
            http.post(
                API_URLS.trengerDokumentereMorsArbeid,
                () => new HttpResponse(JSON.stringify(true), { status: 200 }),
            ),
        );
    },
});

export const FarErSøkerMorSøkerSamtidigUttakIFellesperiodeKreverDokumentasjon = meta.story({
    args: {
        ...Default.input.args,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        søkerInfo: {
            ...defaultSøkerinfoFar,
            arbeidsforhold: arbeidsforholdMorJobber80Prosent,
        },
        annenForelder: annenForelderKariNordmann,
        vedlegg: {
            ...defaultVedlegg,
            [Skjemanummer.DOK_ARBEID_MOR]: [
                {
                    ...FIL_INFO_UTTAK_MED_PERIODE,
                    filename: 'dok-arbeid-mor.pdf',
                    type: AttachmentType.MORS_AKTIVITET_DOKUMENTASJON,
                    skjemanummer: Skjemanummer.DOK_ARBEID_MOR,
                    innsendingsType: 'SEND_SENERE',
                },
            ],
        },
        arbeidsforholdOgInntekt: {
            harJobbetSomFrilans: false,
            harJobbetSomSelvstendigNæringsdrivende: false,
        },
    },
    // Ny render-funksjon som overskriver uttaksplanen med samtidig uttak
    render: (args) => {
        const freshQueryClient = new QueryClient({
            defaultOptions: {
                queries: {
                    retry: false,
                    staleTime: 0,
                },
            },
        });

        // Ny uttaksplan med samtidig uttak
        const uttaksplanMedSamtidigUttak = [
            ...defaultUttaksplan.slice(0, 2).map(({ fom, tom, søker }) => ({ fom, tom, annenPart: søker })), // Behold de første periodene
            {
                fom: '2022-03-30',
                tom: '2022-06-07',
                søker: { forelder: 'FAR_MEDMOR', kontoType: 'FELLESPERIODE', samtidigUttak: 50, flerbarnsdager: false },
                annenPart: { forelder: 'MOR', kontoType: 'FELLESPERIODE', samtidigUttak: 50, flerbarnsdager: false },
            } satisfies UttakPeriodeDto,
        ];

        return (
            <QueryClientProvider client={freshQueryClient}>
                <MemoryRouter initialEntries={[SøknadRoutes.OPPSUMMERING]}>
                    <FpDataContext
                        onDispatch={args.gåTilNesteSide}
                        initialState={{
                            [ContextDataType.ARBEIDSFORHOLD_OG_INNTEKT]: args.arbeidsforholdOgInntekt,
                            [ContextDataType.FRILANS]: args.frilans,
                            [ContextDataType.EGEN_NÆRING]: args.egenNæring,
                            [ContextDataType.ANDRE_INNTEKTSKILDER]: args.andreInntekter,
                            [ContextDataType.ANNEN_FORELDER]: args.annenForelder,
                            [ContextDataType.SØKERSITUASJON]: args.søkersituasjon,
                            [ContextDataType.HAR_JUSTERT_UTTAK_VED_FØDSEL]: false,
                            [ContextDataType.OM_BARNET]: args.barn || defaultBarn,
                            [ContextDataType.UTENLANDSOPPHOLD]: args.utenlandsopphold || defaultUtenlandsopphold,
                            [ContextDataType.UTENLANDSOPPHOLD_SENERE]: args.utenlandsoppholdSenere,
                            [ContextDataType.UTENLANDSOPPHOLD_TIDLIGERE]: args.utenlandsoppholdTidligere,
                            [ContextDataType.PERIODE_MED_FORELDREPENGER]: '100',
                            [ContextDataType.UTTAKSPLAN]: uttaksplanMedSamtidigUttak,
                            [ContextDataType.VEDLEGG]: args.vedlegg,
                        }}
                    >
                        <OppsummeringSteg {...args} />
                    </FpDataContext>
                </MemoryRouter>
            </QueryClientProvider>
        );
    },
});

export const FarErSøkerOgMorHarSøktUtenVedtak = meta.story({
    ...FarErSøkerMorSøkerSamtidigUttakIFellesperiodeKreverDokumentasjon.input,
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () =>
                HttpResponse.json({
                    annenPartRedigerbar: false,
                    antallBarn: 1,
                    dekningsgrad: 'HUNDRE',
                    perioder: [
                        {
                            fom: '2022-03-30',
                            tom: '2022-06-07',
                            annenPart: {
                                forelder: 'MOR',
                                kontoType: 'FELLESPERIODE',
                                samtidigUttak: 50,
                                flerbarnsdager: false,
                            },
                        },
                    ],
                } satisfies FellesUttaksplanDto),
            ),
        );
    },
});

export const ErEndringssøknad = meta.story({
    args: {
        ...Default.input.args,
        erEndringssøknad: true,
        annenForelder: {
            fornavn: 'Espen',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: true,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
    },
});

export const VisGradertPeriode = meta.story({
    args: {
        ...Default.input.args,
        annenForelder: {
            fornavn: 'Espen',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: true,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
        uttaksplan: [
            {
                fom: '2021-11-24',
                tom: '2021-12-14',
                søker: { forelder: 'MOR', kontoType: 'FORELDREPENGER_FØR_FØDSEL', flerbarnsdager: false },
            },
            {
                fom: '2021-12-15',
                tom: '2022-01-25',
                søker: {
                    forelder: 'MOR',
                    kontoType: 'MØDREKVOTE',
                    gradering: {
                        aktivitet: {
                            type: 'ORDINÆRT_ARBEID',
                            arbeidsgiver: {
                                id: '1',
                            },
                        },
                        arbeidstidprosent: 50,
                    },
                    flerbarnsdager: false,
                },
            },
        ] satisfies UttakPeriodeDto[],
    },
});

export const VisGradertOverføringsperiode = meta.story({
    args: {
        ...VisGradertPeriode.input.args,
        uttaksplan: [
            {
                fom: '2021-11-24',
                tom: '2021-12-14',
                søker: { forelder: 'MOR', kontoType: 'FORELDREPENGER_FØR_FØDSEL', flerbarnsdager: false },
            },
            {
                fom: '2021-12-15',
                tom: '2022-01-25',
                søker: { forelder: 'MOR', kontoType: 'MØDREKVOTE', flerbarnsdager: false },
            },
            {
                fom: '2022-01-26',
                tom: '2022-02-15',
                søker: {
                    forelder: 'MOR',
                    kontoType: 'FEDREKVOTE',
                    overføringÅrsak: 'SYKDOM_ANNEN_FORELDER',
                    gradering: {
                        aktivitet: {
                            type: 'ORDINÆRT_ARBEID',
                            arbeidsgiver: {
                                id: '1',
                            },
                        },
                        arbeidstidprosent: 50,
                    },
                    flerbarnsdager: false,
                },
            },
            {
                fom: '2022-02-16',
                tom: '2022-03-01',
                søker: {
                    forelder: 'MOR',
                    kontoType: 'FEDREKVOTE',
                    overføringÅrsak: 'INSTITUSJONSOPPHOLD_ANNEN_FORELDER',
                    flerbarnsdager: false,
                },
            },
        ] satisfies UttakPeriodeDto[],
    },
});

export const HarPerioderForBådeMorOgFar = meta.story({
    args: {
        ...Default.input.args,
        annenForelder: {
            fornavn: 'Espen',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: true,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
        uttaksplan: [
            {
                fom: '2021-01-26',
                tom: '2021-03-14',
                annenPart: { forelder: 'FAR_MEDMOR', kontoType: 'FEDREKVOTE', flerbarnsdager: false },
            },
            {
                fom: '2021-03-15',
                tom: '2021-11-23',
                annenPart: {
                    forelder: 'FAR_MEDMOR',
                    kontoType: 'FELLESPERIODE',
                    gradering: {
                        arbeidstidprosent: 50,
                    },
                    flerbarnsdager: false,
                },
            },
            {
                fom: '2021-11-24',
                tom: '2021-12-14',
                søker: { forelder: 'MOR', kontoType: 'FORELDREPENGER_FØR_FØDSEL', flerbarnsdager: false },
                annenPart: {
                    forelder: 'FAR_MEDMOR',
                    kontoType: 'FELLESPERIODE',
                    gradering: {
                        arbeidstidprosent: 50,
                    },
                    flerbarnsdager: false,
                },
            },
            {
                fom: '2021-12-15',
                tom: '2022-01-25',
                søker: {
                    forelder: 'MOR',
                    kontoType: 'MØDREKVOTE',
                    gradering: {
                        aktivitet: {
                            type: 'ORDINÆRT_ARBEID',
                            arbeidsgiver: {
                                id: '1',
                            },
                        },
                        arbeidstidprosent: 50,
                    },
                    flerbarnsdager: false,
                },
                annenPart: {
                    forelder: 'FAR_MEDMOR',
                    kontoType: 'FELLESPERIODE',
                    gradering: {
                        arbeidstidprosent: 50,
                    },
                    flerbarnsdager: false,
                },
            },
            {
                fom: '2022-01-26',
                tom: '2022-03-25',
                annenPart: {
                    forelder: 'FAR_MEDMOR',
                    kontoType: 'FELLESPERIODE',
                    gradering: {
                        arbeidstidprosent: 50,
                    },
                    flerbarnsdager: false,
                },
            },
        ] satisfies UttakPeriodeDto[],
    },
});

const morsPerioderIEndringssøknad = [
    {
        fom: '2021-11-24',
        tom: '2021-12-14',
        søker: { forelder: 'MOR', kontoType: 'FORELDREPENGER_FØR_FØDSEL', flerbarnsdager: false },
    },
    {
        fom: '2021-12-15',
        tom: '2022-03-29',
        søker: { forelder: 'MOR', kontoType: 'MØDREKVOTE', flerbarnsdager: false },
    },
] satisfies UttakPeriodeDto[];

const farsPeriodeIEndringssøknad = {
    fom: '2022-03-30',
    tom: '2022-05-10',
    annenPart: { forelder: 'FAR_MEDMOR', kontoType: 'FEDREKVOTE', flerbarnsdager: false },
} satisfies UttakPeriodeDto;

const opprinneligPlanIEndringssøknad = [...morsPerioderIEndringssøknad, farsPeriodeIEndringssøknad];

const EndringssøknadMedFarsPerioder = meta.story({
    args: {
        ...ErEndringssøknad.input.args,
        opprinneligUttaksplan: opprinneligPlanIEndringssøknad,
    },
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () =>
                HttpResponse.json({
                    annenPartRedigerbar: true,
                    antallBarn: 1,
                    dekningsgrad: 'HUNDRE',
                    perioder: opprinneligPlanIEndringssøknad,
                } satisfies FellesUttaksplanDto),
            ),
        );
    },
});

export const EndringssøknadMorHarLagtInnPerioderForFar = EndringssøknadMedFarsPerioder.extend({
    args: {
        uttaksplan: [
            ...opprinneligPlanIEndringssøknad,
            {
                fom: '2022-05-11',
                tom: '2022-06-07',
                annenPart: { forelder: 'FAR_MEDMOR', kontoType: 'FELLESPERIODE', flerbarnsdager: false },
            },
        ],
    },
});

export const EndringssøknadMedUendredePerioderForFar = EndringssøknadMedFarsPerioder.extend({
    args: {
        uttaksplan: [
            ...morsPerioderIEndringssøknad,
            { ...farsPeriodeIEndringssøknad, tom: '2022-04-19' },
            { ...farsPeriodeIEndringssøknad, fom: '2022-04-20' },
        ],
    },
});

export const EndringssøknadMorHarSlettetSisteDelAvUttaket = EndringssøknadMedFarsPerioder.extend({
    args: {
        uttaksplan: [
            ...morsPerioderIEndringssøknad.filter(({ søker }) => søker.kontoType !== 'MØDREKVOTE'),
            {
                fom: '2021-12-15',
                tom: '2022-02-28',
                søker: { forelder: 'MOR', kontoType: 'MØDREKVOTE', flerbarnsdager: false },
            },
            farsPeriodeIEndringssøknad,
        ],
    },
});

export const MorSøkerInnenforSøknadsfristen = Default.extend({
    args: {
        uttaksplan: [
            {
                fom: dayjs().subtract(1, 'month').startOf('month').format(ISO_DATE_FORMAT),
                tom: dayjs().add(2, 'months').format(ISO_DATE_FORMAT),
                søker: { forelder: 'MOR', kontoType: 'FELLESPERIODE', flerbarnsdager: false },
            },
        ],
    },
});
