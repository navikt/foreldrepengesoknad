import { Action, SvpDataContext } from 'appData/SvpDataContext';
import { API_URLS } from 'appData/queries';
import { HttpResponse, http } from 'msw';
import { ComponentProps } from 'react';
import { action } from 'storybook/actions';
import { ingenSaker, saker } from 'storybookData/saker/saker';

import { withQueryClient } from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { Forside } from './Forside';

const promiseAction = () => () => {
    action('button-click')();
    return Promise.resolve();
};

type StoryArgs = {
    gåTilNesteSide?: (action: Action) => void;
} & ComponentProps<typeof Forside>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'pages/Forside',
    component: Forside,
    decorators: [withQueryClient],
    render: ({ gåTilNesteSide = action('button-click'), ...rest }) => {
        return (
            <SvpDataContext onDispatch={gåTilNesteSide}>
                <Forside {...rest} />
            </SvpDataContext>
        );
    },
});

export const Default = meta.story({
    args: {
        setHarGodkjentVilkår: action('button-click'),
        mellomlagreSøknadOgNaviger: promiseAction(),
        harGodkjentVilkår: false,
    },

    beforeEach({ msw }) {
        msw.use(http.get(API_URLS.saker, () => HttpResponse.json(ingenSaker)));
    },
});

export const MedEksisterendeSøknad = meta.story({
    args: {
        setHarGodkjentVilkår: action('button-click'),
        mellomlagreSøknadOgNaviger: promiseAction(),
        harGodkjentVilkår: false,
    },

    beforeEach({ msw }) {
        msw.use(http.get(API_URLS.saker, () => HttpResponse.json(saker)));
    },
});
