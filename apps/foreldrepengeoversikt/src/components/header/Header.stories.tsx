import { MemoryRouter, Route, Routes } from 'react-router';
import { saker } from 'storybookData/saker/saker';

import { withQueryClient } from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { OversiktRoutes } from '../../routes/routes';
import { DinSakHeader } from './Header';

const meta = preview.meta({
    title: 'DinSakHeader',
    component: DinSakHeader,
    decorators: [withQueryClient],
    render: (params) => {
        return (
            <MemoryRouter initialEntries={[`/${OversiktRoutes.DIN_PLAN}/352011079`]}>
                <Routes>
                    <Route element={<DinSakHeader {...params} />} path={`/${OversiktRoutes.DIN_PLAN}/:saksnummer`} />
                </Routes>
            </MemoryRouter>
        );
    },
});

export const DefaultDinSakHeader = meta.story({
    args: {
        sak: {
            ...saker.foreldrepenger[0]!,
            ytelse: 'FORELDREPENGER',
        },
    },
});
