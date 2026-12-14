import { Action, ContextDataType, FpDataContext } from 'appData/FpDataContext';
import { SøknadRoutes } from 'appData/routes';
import { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';

import { SøkersituasjonFp } from '@navikt/fp-types';
import { withQueryClient } from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { SøkersituasjonSteg } from './SøkersituasjonSteg';

const promiseAction = () => () => {
    action('button-click')();
    return Promise.resolve();
};

type StoryArgs = {
    søkersituasjon?: SøkersituasjonFp;
    gåTilNesteSide?: (action: Action) => void;
} & ComponentProps<typeof SøkersituasjonSteg>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'steps/SøkersituasjonSteg',
    component: SøkersituasjonSteg,
    decorators: [withQueryClient],
    render: ({ søkersituasjon, gåTilNesteSide = action('button-click'), ...rest }) => {
        return (
            <MemoryRouter initialEntries={[SøknadRoutes.SØKERSITUASJON]}>
                <FpDataContext
                    onDispatch={gåTilNesteSide}
                    initialState={{
                        [ContextDataType.SØKERSITUASJON]: søkersituasjon,
                    }}
                >
                    <SøkersituasjonSteg {...rest} />
                </FpDataContext>
            </MemoryRouter>
        );
    },
});

export const Mor = meta.story({
    args: {
        kjønn: 'K',
        arbeidsforhold: [],
        harRegistrertNæring: false,
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const Far = meta.story({
    args: {
        ...Mor.input.args,
        kjønn: 'M',
    },
});

export const HarMellomlagretData = meta.story({
    args: {
        ...Mor.input.args,
        søkersituasjon: {
            situasjon: 'adopsjon',
            rolle: 'mor',
        },
    },
});
