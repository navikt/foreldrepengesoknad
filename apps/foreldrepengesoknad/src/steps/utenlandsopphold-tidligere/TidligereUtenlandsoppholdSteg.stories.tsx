import { Action, ContextDataType, FpDataContext } from 'appData/FpDataContext';
import { SøknadRoutes } from 'appData/routes';
import { HttpResponse } from 'msw';
import { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';

import { Utenlandsopphold } from '@navikt/fp-types';
import { withQueryClient } from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { mockHttp } from '../../../mock/mockHttp.ts';
import { TidligereUtenlandsoppholdSteg } from './TidligereUtenlandsoppholdSteg';

const promiseAction = () => () => {
    action('button-click')();
    return Promise.resolve();
};

const defaultUtenlandsopphold = {
    skalBoUtenforNorgeNeste12Mnd: false,
    harBoddUtenforNorgeSiste12Mnd: true,
};

type StoryArgs = {
    utenlandsopphold?: Utenlandsopphold;
    gåTilNesteSide?: (action: Action) => void;
} & ComponentProps<typeof TidligereUtenlandsoppholdSteg>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'steps/TidligereUtenlandsoppholdSteg',
    component: TidligereUtenlandsoppholdSteg,
    decorators: [withQueryClient],

    beforeEach({ msw }) {
        msw.use(mockHttp.post('mellomlagring', () => new HttpResponse(null, { status: 200 })));
    },

    render: ({ gåTilNesteSide = action('button-click'), utenlandsopphold = defaultUtenlandsopphold, ...rest }) => {
        return (
            <MemoryRouter initialEntries={[SøknadRoutes.TIDLIGERE_UTENLANDSOPPHOLD]}>
                <FpDataContext
                    onDispatch={gåTilNesteSide}
                    initialState={{
                        [ContextDataType.UTENLANDSOPPHOLD]: utenlandsopphold,
                    }}
                >
                    <TidligereUtenlandsoppholdSteg {...rest} />
                </FpDataContext>
            </MemoryRouter>
        );
    },
});

export const Default = meta.story({
    args: {
        arbeidsforhold: [],
        harRegistrertNæring: false,
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});
