import { Action, EsDataContext } from 'appData/EsDataContext';
import { Path } from 'appData/paths';
import { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';

import preview from '../../.storybook/preview';
import { Velkommen } from './Velkommen';

const promiseAction = () => (): Promise<void> => {
    action('button-click')();
    return Promise.resolve();
};

type StoryArgs = {
    gåTilNesteSide?: (action: Action) => void;
} & ComponentProps<typeof Velkommen>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    component: Velkommen,
    render: ({ gåTilNesteSide = action('button-click'), ...rest }) => {
        return (
            <MemoryRouter initialEntries={[Path.VELKOMMEN]}>
                <EsDataContext onDispatch={gåTilNesteSide}>
                    <Velkommen {...rest} />
                </EsDataContext>
            </MemoryRouter>
        );
    },
});

export const Default = meta.story({
    args: {
        startSøknad: action('button-click'),
        mellomlagreOgNaviger: promiseAction(),
        erVelkommen: false,
    },
});
