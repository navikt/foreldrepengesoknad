import { HvorMyeRoutes } from 'appData/routes';
import { MemoryRouter } from 'react-router';

import { DEFAULT_SATSER } from '@navikt/fp-constants';

import preview from '../../../.storybook/preview';
import { ArbeidssituasjonSide } from './ArbeidssituasjonSide';

const meta = preview.meta({
    title: 'hvorMye/ArbeidssituasjonSide',
    component: ArbeidssituasjonSide,
    render: (props) => {
        return (
            <MemoryRouter initialEntries={[HvorMyeRoutes.ARBEIDSSITUASJON]}>
                <ArbeidssituasjonSide {...props} />
            </MemoryRouter>
        );
    },
});

export const Default = meta.story({
    args: {
        setArbeidssituasjon: () => {},
        arbeidssituasjon: undefined,
        satser: DEFAULT_SATSER,
    },
});
