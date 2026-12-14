import { FpEllerEsRoutes } from 'appData/routes';
import { MemoryRouter } from 'react-router';

import { DEFAULT_SATSER } from '@navikt/fp-constants';

import preview from '../../../.storybook/preview';
import { SituasjonSide } from './SituasjonSide';

const meta = preview.meta({
    title: 'fpEllerEs/SituasjonSide',
    component: SituasjonSide,
    render: (props) => {
        return (
            <MemoryRouter initialEntries={[FpEllerEsRoutes.SITUASJON]}>
                <SituasjonSide {...props} />
            </MemoryRouter>
        );
    },
});

export const Default = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        setFpEllerEsSituasjon: () => {},
    },
});
