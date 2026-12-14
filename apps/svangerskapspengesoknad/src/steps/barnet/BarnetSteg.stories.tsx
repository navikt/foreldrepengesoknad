import { Action, SvpDataContext } from 'appData/SvpDataContext';
import { SøknadRoute } from 'appData/routes';
import { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';

import preview from '../../../.storybook/preview';
import { BarnetSteg } from './BarnetSteg';

const promiseAction = () => () => {
    action('button-click')();
    return Promise.resolve();
};

type StoryArgs = {
    gåTilNesteSide?: (action: Action) => void;
} & ComponentProps<typeof BarnetSteg>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'steps/BarnetSteg',
    component: BarnetSteg,
    render: ({ gåTilNesteSide = action('button-click'), ...rest }) => {
        return (
            <MemoryRouter initialEntries={[SøknadRoute.BARNET]}>
                <SvpDataContext onDispatch={gåTilNesteSide}>
                    <BarnetSteg {...rest} />
                </SvpDataContext>
            </MemoryRouter>
        );
    },
});

export const Default = meta.story({
    args: {
        arbeidsforhold: [],
        harRegistrertNæring: false,
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: () => action('button-click'),
    },
});
