import preview from '../../../.storybook/preview';
import { Dokument } from './Dokument';

const meta = preview.meta({
    title: 'Dokument',
    component: Dokument,
});

export const Default = meta.story({
    args: {
        dokument: {
            type: 'UTGÅENDE_DOKUMENT',
            dokumentId: '1',
            journalpostId: '2',
            saksnummer: '12234',
            mottatt: new Date().toISOString(),
            tittel: 'Dette er en tittel',
        },
    },
});

export const UtenTittel = meta.story({
    args: {
        dokument: {
            type: 'UTGÅENDE_DOKUMENT',
            dokumentId: '1',
            journalpostId: '2',
            saksnummer: '12234',
            mottatt: new Date().toISOString(),
        },
    },
});
