import { Action, ContextDataType, SvpDataContext } from 'appData/SvpDataContext';
import { SøknadRoute } from 'appData/routes';
import dayjs from 'dayjs';
import { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';
import { ArbeidIUtlandetType } from 'types/ArbeidIUtlandet';
import { AvtaltFeriePerArbeidsgiver } from 'types/AvtaltFerie';
import { DelivisTilretteleggingPeriodeType, TilOgMedDatoType } from 'types/Tilrettelegging';

import { AttachmentType, ISO_DATE_FORMAT, Skjemanummer } from '@navikt/fp-constants';
import { EGEN_NÆRING_ID } from '@navikt/fp-steg-egen-naering';
import { FRILANS_ID, SvpPersonopplysningerDto_fpoversikt } from '@navikt/fp-types';

import preview from '../../../.storybook/preview';
import { OppsummeringSteg } from './OppsummeringSteg';

const ARBEIDSFORHOLD_ID = '990322244';
const ANNEN_ARBEIDSFORHOLD_ID = '975326209';
const TREDJE_ARBEIDSFORHOLD_ID = '995090910';

const DEFAULT_SØKERINFO = {
    arbeidsforhold: [
        {
            arbeidsgiverId: '975326209',
            arbeidsgiverIdType: 'orgnr',
            arbeidsgiverNavn: 'Sykehuset i Vestfold',
            fom: '2014-05-22T00:00:00.000Z',
            stillingsprosent: 32.63,
            tom: '2019-05-31T00:00:00.000Z',
        },
        {
            arbeidsgiverId: '975326209',
            arbeidsgiverIdType: 'orgnr',
            arbeidsgiverNavn: 'Sykehuset i Vestfold',
            fom: '2018-04-09T00:00:00.000Z',
            stillingsprosent: 0,
            tom: '2018-09-09T00:00:00.000Z',
        },
        {
            arbeidsgiverId: '975326209',
            arbeidsgiverIdType: 'orgnr',
            arbeidsgiverNavn: 'Sykehuset i Vestfold',
            fom: '2018-06-25T00:00:00.000Z',
            stillingsprosent: 80,
            tom: '2018-08-05T00:00:00.000Z',
        },
        {
            arbeidsgiverId: ANNEN_ARBEIDSFORHOLD_ID,
            arbeidsgiverIdType: 'orgnr',
            arbeidsgiverNavn: 'Sykehuset i Vestfold',
            fom: '2019-06-01T00:00:00.000Z',
            stillingsprosent: 85.09,
        },
        {
            arbeidsgiverId: ARBEIDSFORHOLD_ID,
            arbeidsgiverIdType: 'orgnr',
            arbeidsgiverNavn: 'Omsorgspartner Vestfold AS',
            fom: '2017-04-05T00:00:00.000Z',
            stillingsprosent: 100,
        },
        {
            arbeidsgiverId: TREDJE_ARBEIDSFORHOLD_ID,
            arbeidsgiverIdType: 'orgnr',
            arbeidsgiverNavn: 'Re Kommune',
            fom: '2018-06-01T00:00:00.000Z',
            stillingsprosent: 0,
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

const promiseAction = () => () => {
    action('button-click')();
    return Promise.resolve();
};

type StoryArgs = {
    gåTilNesteSide?: (action: Action) => void;
} & ComponentProps<typeof OppsummeringSteg>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'steps/OppsummeringSteg',
    component: OppsummeringSteg,
    render: ({ gåTilNesteSide = action('button-click'), ...rest }) => {
        return (
            <MemoryRouter initialEntries={[SøknadRoute.OPPSUMMERING]}>
                <SvpDataContext
                    onDispatch={gåTilNesteSide}
                    initialState={{
                        [ContextDataType.TILRETTELEGGINGER]: {
                            [ARBEIDSFORHOLD_ID]: {
                                type: 'ingen',
                                behovForTilretteleggingFom: '2024-01-01',
                                enPeriodeMedTilretteleggingTomType: TilOgMedDatoType.SISTE_DAG_MED_SVP,
                                enPeriodeMedTilretteleggingFom: '2024-01-01',
                            },
                            [ANNEN_ARBEIDSFORHOLD_ID]: {
                                type: 'delvis',
                                enPeriodeMedTilretteleggingStillingsprosent: '50',
                                behovForTilretteleggingFom: '2024-01-01',
                                enPeriodeMedTilretteleggingTomType: TilOgMedDatoType.SISTE_DAG_MED_SVP,
                                enPeriodeMedTilretteleggingFom: '2024-01-01',
                                delvisTilretteleggingPeriodeType:
                                    DelivisTilretteleggingPeriodeType.SAMMME_PERIODE_FREM_TIL_TERMIN,
                            },
                            [TREDJE_ARBEIDSFORHOLD_ID]: {
                                type: 'delvis',
                                behovForTilretteleggingFom: '2024-01-01',
                                enPeriodeMedTilretteleggingTomType: TilOgMedDatoType.SISTE_DAG_MED_SVP,
                                delvisTilretteleggingPeriodeType: DelivisTilretteleggingPeriodeType.VARIERTE_PERIODER,
                            },
                            [EGEN_NÆRING_ID]: {
                                type: 'delvis',
                                behovForTilretteleggingFom: '2024-01-01',
                                enPeriodeMedTilretteleggingTomType: TilOgMedDatoType.SISTE_DAG_MED_SVP,
                                enPeriodeMedTilretteleggingFom: '2024-01-01',
                                delvisTilretteleggingPeriodeType:
                                    DelivisTilretteleggingPeriodeType.SAMMME_PERIODE_FREM_TIL_TERMIN,
                            },
                            [FRILANS_ID]: {
                                type: 'delvis',
                                behovForTilretteleggingFom: '2024-01-01',
                                enPeriodeMedTilretteleggingTomType: TilOgMedDatoType.SISTE_DAG_MED_SVP,
                                enPeriodeMedTilretteleggingFom: '2024-01-01',
                                delvisTilretteleggingPeriodeType:
                                    DelivisTilretteleggingPeriodeType.SAMMME_PERIODE_FREM_TIL_TERMIN,
                            },
                        },
                        [ContextDataType.TILRETTELEGGINGER_VEDLEGG]: {
                            [ARBEIDSFORHOLD_ID]: [
                                {
                                    id: 'V134300149934973076055420920289127108',
                                    file: {} as File,
                                    filename: 'vedlegg – Kopi (7).png',
                                    filesize: 7477,
                                    uploaded: true,
                                    innsendingsType: 'LASTET_OPP',
                                    pending: false,
                                    type: AttachmentType.TILRETTELEGGING,
                                    skjemanummer: Skjemanummer.SKJEMA_FOR_TILRETTELEGGING_OG_OMPLASSERING,
                                    uuid: 'Created',
                                },
                            ],
                        },
                        [ContextDataType.TILRETTELEGGINGER_PERIODER]: {
                            [TREDJE_ARBEIDSFORHOLD_ID]: [
                                {
                                    fom: '2024-01-01',
                                    tom: '2024-02-28',
                                    stillingsprosent: '50',
                                    tomType: TilOgMedDatoType.VALGFRI_DATO,
                                },
                                {
                                    fom: '2024-03-01',
                                    tom: '2024-03-31',
                                    stillingsprosent: '100',
                                    tomType: TilOgMedDatoType.VALGFRI_DATO,
                                },
                                {
                                    fom: '2024-04-01',
                                    tom: '2024-04-30',
                                    stillingsprosent: '0',
                                    tomType: TilOgMedDatoType.VALGFRI_DATO,
                                },
                                {
                                    fom: '2024-05-01',
                                    tom: '2024-06-30',
                                    stillingsprosent: '20',
                                    tomType: TilOgMedDatoType.VALGFRI_DATO,
                                },
                                {
                                    fom: '2024-07-01',
                                    stillingsprosent: '0',
                                    tomType: TilOgMedDatoType.SISTE_DAG_MED_SVP,
                                },
                            ],
                        },
                        [ContextDataType.ARBEIDSFORHOLD_OG_INNTEKT]: {
                            harHattArbeidIUtlandet: true,
                            harJobbetSomFrilans: true,
                            harJobbetSomSelvstendigNæringsdrivende: true,
                        },
                        [ContextDataType.OM_BARNET]: {
                            erBarnetFødt: false,
                            termindato: '2024-10-18',
                            fødselsdato: '2024-10-18',
                        },
                        [ContextDataType.UTENLANDSOPPHOLD]: {
                            skalBoUtenforNorgeNeste12Mnd: false,
                            harBoddUtenforNorgeSiste12Mnd: false,
                        },
                        [ContextDataType.ARBEID_I_UTLANDET]: {
                            arbeidIUtlandet: [
                                {
                                    type: ArbeidIUtlandetType.JOBB_I_UTLANDET,
                                    arbeidsgiverNavn: 'MUFC',
                                    fom: '2024-01-01',
                                    land: 'SWE',
                                    pågående: true,
                                    tom: '',
                                },
                            ],
                        },
                        [ContextDataType.FERIE]: {
                            [ARBEIDSFORHOLD_ID]: {
                                skalHaFerie: true,
                                feriePerioder: [
                                    {
                                        arbeidsforhold: {
                                            type: 'virksomhet',
                                            id: ARBEIDSFORHOLD_ID,
                                        },
                                        fom: '2024-09-10',
                                        tom: '2024-10-10',
                                    },
                                ],
                            },
                        } satisfies AvtaltFeriePerArbeidsgiver,
                        [ContextDataType.FRILANS]: {
                            tom: '2023-06-01',
                            oppstart: '2023-01-01',
                        },
                        [ContextDataType.VALGTE_ARBEIDSFORHOLD]: [ARBEIDSFORHOLD_ID],
                        [ContextDataType.EGEN_NÆRING]: {
                            navnPåNæringen: 'Skitt fiske',
                            fom: dayjs().subtract(5, 'years').format(ISO_DATE_FORMAT),
                            tom: '',
                            næringstype: 'FISKE',
                            registrertINorge: true,
                            næringsinntekt: 700_000,
                            organisasjonsnummer: '12132323',
                            hattVarigEndringAvNæringsinntektSiste4Kalenderår: true,
                            varigEndringDato: '2024-01-01',
                            varigEndringInntektEtterEndring: 500_000,
                        },
                    }}
                >
                    <OppsummeringSteg {...rest} />
                </SvpDataContext>
            </MemoryRouter>
        );
    },
});

export const Default = meta.story({
    args: {
        sendSøknad: () => Promise.resolve(),
        søkerInfo: DEFAULT_SØKERINFO,
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: () => action('button-click'),
    },
});
