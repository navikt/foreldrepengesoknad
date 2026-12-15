import { Action, ContextDataType, EsDataContext } from 'appData/EsDataContext';
import { Path } from 'appData/paths';
import { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';

import preview from '../../../.storybook/preview';
import { UtenlandsoppholdSteg } from './UtenlandsoppholdSteg';

const promiseAction = () => () => {
    action('button-click')();
    return Promise.resolve();
};

type StoryArgs = {
    gåTilNesteSide?: (action: Action) => void;
} & ComponentProps<typeof UtenlandsoppholdSteg>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'steg/UtenlandsoppholdSteg',
    component: UtenlandsoppholdSteg,
    render: ({ gåTilNesteSide = action('button-click'), mellomlagreOgNaviger }) => {
        return (
            <MemoryRouter initialEntries={[Path.UTENLANDSOPPHOLD]}>
                <EsDataContext
                    onDispatch={gåTilNesteSide}
                    initialState={{
                        [ContextDataType.SØKERSITUASJON]: { situasjon: 'fødsel' },
                    }}
                >
                    <UtenlandsoppholdSteg mellomlagreOgNaviger={mellomlagreOgNaviger} />
                </EsDataContext>
            </MemoryRouter>
        );
    },
});

export const Default = meta.story({
    args: {
        mellomlagreOgNaviger: promiseAction(),
    },
});
