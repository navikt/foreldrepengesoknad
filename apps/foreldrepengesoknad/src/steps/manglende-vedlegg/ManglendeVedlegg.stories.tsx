import { API_URLS } from 'api/queries';
import { Action, ContextDataType, FpDataContext } from 'appData/FpDataContext';
import { SøknadRoutes } from 'appData/routes';
import dayjs from 'dayjs';
import { HttpResponse, delay, http } from 'msw';
import { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';
import { AndreInntektskilder } from 'types/AndreInntektskilder';
import { AnnenForelder } from 'types/AnnenForelder';
import { VedleggDataType } from 'types/VedleggDataType';

import { AttachmentType, BarnType, Skjemanummer } from '@navikt/fp-constants';
import {
    ArbeidsforholdOgInntektFp,
    Barn,
    FpPersonopplysningerDto_fpoversikt,
    Situasjon,
    UttakPeriodeDto,
} from '@navikt/fp-types';
import { withQueryClient } from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { ManglendeVedlegg } from './ManglendeVedlegg';

const promiseAction = () => () => {
    action('button-click')();
    return Promise.resolve();
};

const defaultSøkerinfo = {
    fnr: '1',
    navn: {
        fornavn: 'TALENTFULL',
        etternavn: 'MYGG',
    },
    kjønn: 'K',
    fødselsdato: '1978-04-19',
    erGift: false,
    barn: [
        {
            fnr: '21091981146',
            fødselsdato: '2021-03-15',
            annenPart: {
                fnr: '12038517080',
                fødselsdato: '1985-03-12',
                navn: { fornavn: 'LEALAUS', etternavn: 'BÆREPOSE' },
            },
            navn: { fornavn: 'KLØKTIG', etternavn: 'MIDTPUNKT' },
            kjønn: 'M',
        },
        {
            fnr: '31091981146',
            fødselsdato: '2022-08-02',
            annenPart: {
                fnr: '12038517080',
                fødselsdato: '1985-03-12',
                navn: { fornavn: 'LEALAUS', etternavn: 'BÆREPOSE' },
            },
            navn: { fornavn: 'SNILT', etternavn: 'MIDTPUNKT' },
            kjønn: 'M',
        },
        {
            fnr: '31091981147',
            fødselsdato: '2022-08-02',
            annenPart: {
                fnr: '12038517080',
                fødselsdato: '1985-03-12',
                navn: { fornavn: 'LEALAUS', etternavn: 'BÆREPOSE' },
            },
            navn: { fornavn: 'LYST', etternavn: 'MIDTPUNKT' },
            kjønn: 'M',
        },
    ],
    arbeidsforhold: [],
    frilansoppdrag: [],
    selvstendigNæring: [],
} satisfies FpPersonopplysningerDto_fpoversikt;

const defaultAnnenForelder = {
    fornavn: 'Eline',
    etternavn: 'Hagen',
    kanIkkeOppgis: false,
    fnr: '21091981144',
    erAleneOmOmsorg: false,
} satisfies AnnenForelder;

const defaultBarn = {
    antallBarn: 1,
    type: BarnType.FØDT,
    fødselsdatoer: ['2024-01-01'],
} satisfies Barn;

const defaultArbeidsforholdOgInntekt = {
    harJobbetSomFrilans: false,
    harJobbetSomSelvstendigNæringsdrivende: false,
};

const defaultSøkerinfoFar = {
    fnr: '08099017784',
    navn: { fornavn: 'FAR', etternavn: 'MYGG' },
    kjønn: 'M',
    fødselsdato: '1978-04-19',
    erGift: true,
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

type StoryArgs = {
    rolle?: 'mor' | 'far' | 'medmor';
    situasjon?: Situasjon;
    annenForelder?: AnnenForelder;
    barn?: Barn;
    uttaksplan?: UttakPeriodeDto[];
    arbeidsforholdOgInntekt?: ArbeidsforholdOgInntektFp;
    annenInntekt?: AndreInntektskilder[];
    vedlegg?: VedleggDataType;
    gåTilNesteSide?: (action: Action) => void;
} & ComponentProps<typeof ManglendeVedlegg>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'steps/ManglendeVedlegg',
    component: ManglendeVedlegg,
    decorators: [withQueryClient],

    beforeEach({ msw }) {
        msw.use(
            http.post(
                API_URLS.sendVedlegg,
                () =>
                    new HttpResponse(JSON.stringify('uuid-test'), {
                        status: 200,
                    }),
            ),
        );
    },

    render: ({
        rolle = 'mor',
        situasjon = 'fødsel',
        uttaksplan = [],
        annenForelder = defaultAnnenForelder,
        barn = defaultBarn,
        arbeidsforholdOgInntekt = defaultArbeidsforholdOgInntekt,
        annenInntekt,
        vedlegg,
        gåTilNesteSide = action('button-click'),
        ...rest
    }) => {
        return (
            <MemoryRouter initialEntries={[SøknadRoutes.DOKUMENTASJON]}>
                <FpDataContext
                    onDispatch={gåTilNesteSide}
                    initialState={{
                        [ContextDataType.UTTAKSPLAN]: uttaksplan,
                        [ContextDataType.ANNEN_FORELDER]: annenForelder,
                        [ContextDataType.OM_BARNET]: barn,
                        [ContextDataType.ARBEIDSFORHOLD_OG_INNTEKT]: arbeidsforholdOgInntekt,
                        [ContextDataType.ANDRE_INNTEKTSKILDER]: annenInntekt,
                        [ContextDataType.VEDLEGG]: vedlegg,
                        [ContextDataType.SØKERSITUASJON]: {
                            rolle,
                            situasjon,
                        },
                    }}
                >
                    <ManglendeVedlegg {...rest} />
                </FpDataContext>
            </MemoryRouter>
        );
    },
});

const arbeidsforholdMorJobber80Prosent = [
    {
        arbeidsgiverId: '1',
        arbeidsgiverIdType: 'orgnr',
        arbeidsgiverNavn: 'Mors Arbeidsplass AS',
        stillingsprosent: 80,
        fom: dayjs().subtract(5, 'year').format('YYYY-MM-DD'),
    },
];

export const Termindatodokumentasjon = meta.story({
    args: {
        søkerInfo: defaultSøkerinfo,
        barn: {
            antallBarn: 1,
            type: BarnType.UFØDT,
            termindato: '2024-01-01',
        },
        erEndringssøknad: false,
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const Omsorgsovertakelsedokumentasjon = meta.story({
    args: {
        ...Termindatodokumentasjon.input.args,
        situasjon: 'adopsjon',
        barn: {
            antallBarn: 1,
            type: BarnType.ADOPTERT_ANNET_BARN,
            adopsjonsdato: '2023-01-01',
            adoptertIUtlandet: false,
            fødselsdatoer: ['2022-01-01'],
        },
    },
});

export const Aleneomsorgdokumentasjon = meta.story({
    args: {
        søkerInfo: defaultSøkerinfo,
        annenForelder: {
            ...defaultAnnenForelder,
            erAleneOmOmsorg: true,
            datoForAleneomsorg: '2024-01-01',
        },
        erEndringssøknad: false,
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const HarAndreInntektskilderMilitærtjeneste = meta.story({
    args: {
        søkerInfo: defaultSøkerinfo,
        arbeidsforholdOgInntekt: {
            harJobbetSomFrilans: false,
            harJobbetSomSelvstendigNæringsdrivende: false,
        },
        annenInntekt: [
            {
                fom: '2024-01-01',
                tom: '2024-04-01',
                pågående: false,
                type: 'MILITÆR_ELLER_SIVILTJENESTE',
            },
            {
                fom: '2024-05-01',
                pågående: true,
                type: 'MILITÆR_ELLER_SIVILTJENESTE',
            },
        ],
        erEndringssøknad: false,
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const HarAndreInntektskilderEtterlønn = meta.story({
    args: {
        søkerInfo: defaultSøkerinfo,
        arbeidsforholdOgInntekt: {
            harJobbetSomFrilans: false,
            harJobbetSomSelvstendigNæringsdrivende: false,
        },
        annenInntekt: [
            {
                fom: '2024-01-01',
                tom: '2024-04-01',
                type: 'ETTERLØNN_SLUTTPAKKE',
            },
            {
                fom: '2024-05-01',
                tom: '2024-07-01',
                type: 'ETTERLØNN_SLUTTPAKKE',
            },
        ],
        erEndringssøknad: false,
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const FarSøkerMorJobberMerEnn75ProsentMåIkkeDokumentereArbeid = meta.story({
    args: {
        søkerInfo: {
            ...defaultSøkerinfoFar,
            arbeidsforhold: arbeidsforholdMorJobber80Prosent,
        },
        rolle: 'far',
        barn: {
            antallBarn: 1,
            type: BarnType.FØDT,
            termindato: dayjs().subtract(4, 'month').format('YYYY-MM-DD'),
            fødselsdatoer: [dayjs().subtract(4, 'month').format('YYYY-MM-DD')],
        },
        erEndringssøknad: false,
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
        uttaksplan: [
            {
                fom: dayjs().add(10, 'month').startOf('month').add(3, 'day').format('YYYY-MM-DD'),
                tom: dayjs().add(10, 'month').startOf('month').add(16, 'day').format('YYYY-MM-DD'),
                søker: { forelder: 'FAR_MEDMOR', kontoType: 'FEDREKVOTE', samtidigUttak: 100, flerbarnsdager: false },
            },
            {
                fom: dayjs().add(11, 'month').startOf('month').add(17, 'day').format('YYYY-MM-DD'),
                tom: dayjs().add(11, 'month').startOf('month').add(24, 'day').format('YYYY-MM-DD'),
                søker: {
                    forelder: 'FAR_MEDMOR',
                    kontoType: 'FELLESPERIODE',
                    morsAktivitet: 'ARBEID',
                    flerbarnsdager: false,
                },
            },
        ],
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

export const FarSøkerMorJobberMindreEnn75ProsentMåDokumentereArbeid = meta.story({
    args: {
        søkerInfo: {
            ...defaultSøkerinfoFar,
            arbeidsforhold: [
                {
                    ...arbeidsforholdMorJobber80Prosent[0]!,
                    stillingsprosent: 70,
                },
            ],
        },
        rolle: 'far',
        barn: {
            antallBarn: 1,
            type: BarnType.FØDT,
            termindato: dayjs().subtract(4, 'month').format('YYYY-MM-DD'),
            fødselsdatoer: [dayjs().subtract(4, 'month').format('YYYY-MM-DD')],
        },
        erEndringssøknad: false,
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
        uttaksplan: [
            {
                fom: dayjs().add(10, 'month').startOf('month').add(3, 'day').format('YYYY-MM-DD'),
                tom: dayjs().add(10, 'month').startOf('month').add(16, 'day').format('YYYY-MM-DD'),
                søker: { forelder: 'FAR_MEDMOR', kontoType: 'FEDREKVOTE', samtidigUttak: 100, flerbarnsdager: false },
            },
            {
                fom: dayjs().add(11, 'month').startOf('month').add(17, 'day').format('YYYY-MM-DD'),
                tom: dayjs().add(11, 'month').startOf('month').add(24, 'day').format('YYYY-MM-DD'),
                søker: {
                    forelder: 'FAR_MEDMOR',
                    kontoType: 'FELLESPERIODE',
                    morsAktivitet: 'ARBEID',
                    flerbarnsdager: false,
                },
            },
        ],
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

export const MorsArbeidMedTregOpplasting = meta.story({
    args: FarSøkerMorJobberMindreEnn75ProsentMåDokumentereArbeid.input.args,
    beforeEach({ msw }) {
        msw.use(
            http.post(
                API_URLS.trengerDokumentereMorsArbeid,
                () => new HttpResponse(JSON.stringify(true), { status: 200 }),
            ),
            http.post(API_URLS.sendVedlegg, async () => {
                await delay(1000);
                return new HttpResponse(JSON.stringify('uuid-test'), { status: 200 });
            }),
        );
    },
});

export const FarSøkerMorMåIkkeDokumentereArbeidMåDokumenterUtdanning = meta.story({
    args: {
        søkerInfo: defaultSøkerinfoFar,
        rolle: 'far',
        barn: {
            antallBarn: 1,
            type: BarnType.FØDT,
            termindato: dayjs().subtract(4, 'month').format('YYYY-MM-DD'),
            fødselsdatoer: [dayjs().subtract(4, 'month').format('YYYY-MM-DD')],
        },
        erEndringssøknad: false,
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
        uttaksplan: [
            {
                fom: dayjs().add(11, 'month').startOf('month').add(17, 'day').format('YYYY-MM-DD'),
                tom: dayjs().add(11, 'month').startOf('month').add(24, 'day').format('YYYY-MM-DD'),
                søker: {
                    forelder: 'FAR_MEDMOR',
                    kontoType: 'FELLESPERIODE',
                    morsAktivitet: 'UTDANNING',
                    flerbarnsdager: false,
                },
            },
        ],
    },

    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.trengerDokumentereMorsArbeid, () => {
                return HttpResponse.json(true);
            }),
        );
    },
});

export const BareFarHarRettSøkerMorJobberMerEnn75ProsentMåIkkeDokumentereArbeid = meta.story({
    args: {
        søkerInfo: {
            ...defaultSøkerinfoFar,
        },
        rolle: 'far',
        barn: {
            antallBarn: 1,
            type: BarnType.FØDT,
            termindato: dayjs().subtract(4, 'month').format('YYYY-MM-DD'),
            fødselsdatoer: [dayjs().subtract(4, 'month').format('YYYY-MM-DD')],
        },
        erEndringssøknad: false,
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
        uttaksplan: [
            {
                fom: '2025-01-01',
                tom: '2025-02-01',
                søker: {
                    forelder: 'FAR_MEDMOR',
                    kontoType: 'FORELDREPENGER',
                    morsAktivitet: 'ARBEID',
                    flerbarnsdager: false,
                },
            },
            {
                fom: '2026-01-01',
                tom: '2026-02-01',
                søker: {
                    forelder: 'FAR_MEDMOR',
                    utsettelseÅrsak: 'FRI',
                    morsAktivitet: 'ARBEID',
                    flerbarnsdager: false,
                },
            },
        ],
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

export const FarTarUtFedrekvoteEtterFødselUtenSamtidigMåDokumentereMorsSykdomEllerInnleggelse = meta.story({
    args: {
        søkerInfo: {
            ...defaultSøkerinfoFar,
        },
        rolle: 'far',
        barn: {
            antallBarn: 1,
            type: BarnType.FØDT,
            termindato: '2026-01-21',
            fødselsdatoer: ['2026-01-21'],
        },
        erEndringssøknad: false,
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
        uttaksplan: [
            {
                fom: '2026-01-28',
                tom: '2026-01-28',
                søker: { forelder: 'FAR_MEDMOR', kontoType: 'FEDREKVOTE', flerbarnsdager: false },
            },
        ],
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

export const FarTarUtFedrekvoteFørTerminUtenSamtidigMåIkkeDokumentereMorsSykdomEllerInnleggelse = meta.story({
    args: {
        ...FarTarUtFedrekvoteEtterFødselUtenSamtidigMåDokumentereMorsSykdomEllerInnleggelse.input.args,
        barn: {
            antallBarn: 1,
            type: BarnType.UFØDT,
            termindato: dayjs().add(1, 'week').format('YYYY-MM-DD'),
        },
        uttaksplan: [
            {
                fom: dayjs().add(1, 'week').format('YYYY-MM-DD'),
                tom: dayjs().add(1, 'week').format('YYYY-MM-DD'),
                søker: {
                    forelder: 'FAR_MEDMOR',
                    kontoType: 'FEDREKVOTE',
                    flerbarnsdager: false,
                },
            },
        ],
    },
});

// Regresjonstest: uttaksplanen krev ikkje dokumentasjon, men det ligg framleis eit manuelt
// opplasta vedlegg i context (t.d. etter at brukaren endra planen). Steget skal då framleis
// vere synleg slik at «Endre svar» frå oppsummeringa ikkje navigerer til eit steg utanfor
// steglista og kastar «Ingen valgte steg funnet».
export const KreverIngenDokumentasjonMenHarOpplastetVedlegg = meta.story({
    args: {
        søkerInfo: defaultSøkerinfo,
        erEndringssøknad: false,
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
        uttaksplan: [],
        vedlegg: {
            [Skjemanummer.DOK_INNLEGGELSE_MOR]: [
                {
                    id: '1',
                    filename: 'innleggelse.pdf',
                    filesize: 1234,
                    file: new File([], 'innleggelse.pdf'),
                    pending: false,
                    uploaded: true,
                    type: AttachmentType.MORS_AKTIVITET_DOKUMENTASJON,
                    skjemanummer: Skjemanummer.DOK_INNLEGGELSE_MOR,
                    innsendingsType: 'LASTET_OPP',
                },
            ],
        },
    },
});
