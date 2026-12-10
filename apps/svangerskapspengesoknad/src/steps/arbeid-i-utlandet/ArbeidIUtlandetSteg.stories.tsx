import { Action, ContextDataType, SvpDataContext } from 'appData/SvpDataContext';
import { SøknadRoute } from 'appData/routes';
import { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';

import { EksternArbeidsforholdDto_fpoversikt } from '@navikt/fp-types';

import preview from '../../../.storybook/preview';
import { ArbeidIUtlandetSteg } from './ArbeidIUtlandetSteg';

const promiseAction = () => () => {
    action('button-click')();
    return Promise.resolve();
};

const DEFAULT_ARBEIDSFORHOLD = [
    {
        arbeidsgiverId: '995090910',
        arbeidsgiverIdType: 'orgnr',
        arbeidsgiverNavn: 'Re Kommune',
        fom: '2018-06-01T00:00:00.000Z',
        stillingsprosent: 0,
    },
] satisfies EksternArbeidsforholdDto_fpoversikt[];

type StoryArgs = {
    gåTilNesteSide?: (action: Action) => void;
} & ComponentProps<typeof ArbeidIUtlandetSteg>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'steps/ArbeidIUtlandetSteg',
    component: ArbeidIUtlandetSteg,
    render: ({ gåTilNesteSide = action('button-click'), ...rest }) => {
        return (
            <MemoryRouter initialEntries={[SøknadRoute.ARBEID_I_UTLANDET]}>
                <SvpDataContext
                    onDispatch={gåTilNesteSide}
                    initialState={{
                        [ContextDataType.ARBEIDSFORHOLD_OG_INNTEKT]: {
                            harHattArbeidIUtlandet: true,
                            harJobbetSomFrilans: false,
                            harJobbetSomSelvstendigNæringsdrivende: false,
                        },
                        [ContextDataType.OM_BARNET]: {
                            erBarnetFødt: false,
                            termindato: '2024-02-18',
                            fødselsdato: '2024-02-18',
                        },
                    }}
                >
                    <ArbeidIUtlandetSteg {...rest} />
                </SvpDataContext>
            </MemoryRouter>
        );
    },
});

export const Default = meta.story({
    args: {
        arbeidsforhold: DEFAULT_ARBEIDSFORHOLD,
        harRegistrertNæring: false,
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: () => action('button-click'),
    },
});
