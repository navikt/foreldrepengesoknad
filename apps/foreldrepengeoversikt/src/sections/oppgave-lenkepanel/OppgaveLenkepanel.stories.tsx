import { MemoryRouter } from 'react-router';

import preview from '../../../.storybook/preview';
import { OppgaveLenkepanel } from './OppgaveLenkepanel';

const meta = preview.meta({
    title: 'OppgaveLenkepanel',
    component: OppgaveLenkepanel,
    render: (props) => {
        return (
            <MemoryRouter>
                <OppgaveLenkepanel {...props} />
            </MemoryRouter>
        );
    },
});

export const Default = meta.story({
    args: {
        tittel: 'Tittel',
        minidialogInnslag: {
            opprettet: '2024-01-01',
            saksnummer: '1',
        },
    },
});
