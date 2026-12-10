import { MemoryRouter } from 'react-router';
import { saker } from 'storybookData/saker/saker';

import preview from '../../../.storybook/preview';
import { HarSaker } from './HarSaker';

const meta = preview.meta({
    title: 'HarSaker',
    component: HarSaker,
    render: (props) => {
        return (
            <MemoryRouter>
                <HarSaker {...props} />
            </MemoryRouter>
        );
    },
});

export const Default = meta.story({
    args: {
        harMinstEttArbeidsforhold: false,
        grupperteSaker: [
            {
                antallBarn: 1,
                familiehendelsedato: '2023-01-02',
                type: 'fødsel',
                saker: saker.foreldrepenger.map((fp) => ({ ...fp, ytelse: 'FORELDREPENGER' })),
                ytelse: 'FORELDREPENGER',
                barn: undefined,
            },
        ],
    },
});
