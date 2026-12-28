import { Action, ContextDataType, SvpDataContext } from 'appData/SvpDataContext';
import { SøknadRoute, TILRETTELEGGING_PARAM, addTilretteleggingIdToRoute } from 'appData/routes';
import dayjs from 'dayjs';
import { ComponentProps } from 'react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { action } from 'storybook/actions';
import {
    DelivisTilretteleggingPeriodeType,
    DelvisTilrettelegging,
    IngenTilrettelegging,
    PeriodeMedVariasjon,
    TilOgMedDatoType,
} from 'types/Tilrettelegging';

import { ISO_DATE_FORMAT } from '@navikt/fp-constants';
import { EGEN_NÆRING_ID } from '@navikt/fp-steg-egen-naering';
import { EksternArbeidsforholdDto_fpoversikt, FRILANS_ID, Frilans, NæringDto } from '@navikt/fp-types';

import preview from '../../../.storybook/preview';
import { TilretteleggingSteg } from './TilretteleggingSteg';

const promiseAction = () => () => {
    action('button-click')();
    return Promise.resolve();
};

const VALGT_TILRETTELEGGING_ID = '990322244';
const ANNEN_TILRETTELEGGING_ID = '975326209';

const DEFAULT_ARBEIDSFORHOLD = [
    {
        arbeidsgiverId: ANNEN_TILRETTELEGGING_ID,
        arbeidsgiverIdType: 'orgnr',
        arbeidsgiverNavn: 'Sykehuset i Vestfold',
        fom: '2018-04-09T00:00:00.000Z',
        stillingsprosent: 0,
        tom: '2018-09-09T00:00:00.000Z',
    },

    {
        arbeidsgiverId: VALGT_TILRETTELEGGING_ID,
        arbeidsgiverIdType: 'orgnr',
        arbeidsgiverNavn: 'Omsorgspartner Vestfold AS',
        fom: '2017-04-05T00:00:00.000Z',
        stillingsprosent: 100,
    },
] satisfies EksternArbeidsforholdDto_fpoversikt[];

type StoryArgs = {
    gåTilNesteSide?: (action: Action) => void;
    frilans?: Frilans;
    egenNæring?: NæringDto;
    valgteArbeidsforhold?: string[];
    valgtTilretteleggingId: string;
    tilrettelegginger?: Record<string, DelvisTilrettelegging | IngenTilrettelegging>;
    tilretteleggingerPerioder?: Record<string, PeriodeMedVariasjon[]>;
} & ComponentProps<typeof TilretteleggingSteg>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'steps/TilretteleggingSteg',
    component: TilretteleggingSteg,
    render: ({
        gåTilNesteSide = action('button-click'),
        frilans,
        egenNæring,
        valgteArbeidsforhold,
        valgtTilretteleggingId,
        tilrettelegginger,
        tilretteleggingerPerioder,
        ...rest
    }) => {
        return (
            <MemoryRouter
                initialEntries={[addTilretteleggingIdToRoute(SøknadRoute.TILRETTELEGGING, valgtTilretteleggingId)]}
            >
                <SvpDataContext
                    onDispatch={gåTilNesteSide}
                    initialState={{
                        [ContextDataType.FRILANS]: frilans,
                        [ContextDataType.EGEN_NÆRING]: egenNæring,
                        [ContextDataType.VALGTE_ARBEIDSFORHOLD]: valgteArbeidsforhold,
                        [ContextDataType.TILRETTELEGGINGER]: tilrettelegginger,
                        [ContextDataType.TILRETTELEGGINGER_PERIODER]: tilretteleggingerPerioder,
                        [ContextDataType.ARBEIDSFORHOLD_OG_INNTEKT]: {
                            harHattArbeidIUtlandet: false,
                            harJobbetSomFrilans: !!frilans,
                            harJobbetSomSelvstendigNæringsdrivende: !!egenNæring,
                        },
                        [ContextDataType.OM_BARNET]: {
                            erBarnetFødt: false,
                            termindato: dayjs().add(45, 'days').format(ISO_DATE_FORMAT),
                            fødselsdato: dayjs().add(45, 'days').format(ISO_DATE_FORMAT),
                        },
                    }}
                >
                    <Routes>
                        <Route
                            element={<TilretteleggingSteg {...rest} />}
                            path={`/${SøknadRoute.TILRETTELEGGING}/${TILRETTELEGGING_PARAM}`}
                        />
                    </Routes>
                </SvpDataContext>
            </MemoryRouter>
        );
    },
});

export const ForArbeidsforhold = meta.story({
    args: {
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: () => action('button-click'),
        arbeidsforhold: DEFAULT_ARBEIDSFORHOLD,
        harRegistrertNæring: false,
        valgtTilretteleggingId: VALGT_TILRETTELEGGING_ID,
    },
});

export const ForArbeidsforholdMedFlereTilrettelegginger = meta.story({
    args: {
        ...ForArbeidsforhold.input.args,
        valgteArbeidsforhold: [VALGT_TILRETTELEGGING_ID, ANNEN_TILRETTELEGGING_ID],
    },
});

export const ForArbeidsforholdMedUtfyltTilrettelegging = meta.story({
    args: {
        ...ForArbeidsforhold.input.args,
        tilrettelegginger: {
            [VALGT_TILRETTELEGGING_ID]: {
                type: 'delvis',
                delvisTilretteleggingPeriodeType: DelivisTilretteleggingPeriodeType.SAMMME_PERIODE_FREM_TIL_TERMIN,
                behovForTilretteleggingFom: dayjs().format(ISO_DATE_FORMAT),
                enPeriodeMedTilretteleggingFom: dayjs().add(10, 'days').format(ISO_DATE_FORMAT),
                enPeriodeMedTilretteleggingStillingsprosent: '50',
                enPeriodeMedTilretteleggingTomType: TilOgMedDatoType.SISTE_DAG_MED_SVP,
            } satisfies DelvisTilrettelegging,
        },
    },
});

export const Frilanser = meta.story({
    args: {
        ...ForArbeidsforhold.input.args,
        arbeidsforhold: [],
        valgtTilretteleggingId: FRILANS_ID,
        frilans: {
            oppstart: '2024-01-01',
        },
    },
});

export const FrilanserMedFlereTilrettelegginger = meta.story({
    args: {
        ...Frilanser.input.args,
        valgteArbeidsforhold: [FRILANS_ID, VALGT_TILRETTELEGGING_ID],
    },
});

export const SelvstendigNæring = meta.story({
    args: {
        ...ForArbeidsforhold.input.args,
        arbeidsforhold: [],
        valgtTilretteleggingId: EGEN_NÆRING_ID,
        egenNæring: {
            fom: '2024-01-01',
            tom: '2024-10-01',
            registrertINorge: true,
            næringstype: 'FISKE',
        },
    },
});

export const SelvstendigNæringMedFlereTilrettelegginger = meta.story({
    args: {
        ...SelvstendigNæring.input.args,
        valgteArbeidsforhold: [EGEN_NÆRING_ID, VALGT_TILRETTELEGGING_ID],
    },
});
