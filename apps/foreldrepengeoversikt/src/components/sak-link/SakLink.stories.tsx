import { MemoryRouter } from 'react-router';
import { saker } from 'storybookData/saker/saker';

import preview from '../../../.storybook/preview';
import { SakLink } from './SakLink';

const meta = preview.meta({
    title: 'SakLink',
    component: SakLink,
    render: (props) => {
        return (
            <MemoryRouter>
                <SakLink {...props} />
            </MemoryRouter>
        );
    },
});

export const Default = meta.story({
    args: {
        harMinstEttArbeidsforhold: true,
        sak: {
            ...saker.foreldrepenger[0]!,
            ytelse: 'FORELDREPENGER',
        },
    },
});
