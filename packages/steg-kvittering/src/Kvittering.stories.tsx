import preview from '../.storybook/preview';
import { Kvittering } from './Kvittering';

const meta = preview.meta({
    component: Kvittering,
});

export const VenterPåSvar = meta.story({
    args: {
        forsendelseStatus: {
            status: 'PENDING',
        },
        pageTitle: 'Foreldrepengesøknad',
    },
});

export const KreverGoSysHandlingGåTilMinSide = meta.story({
    args: {
        forsendelseStatus: {
            status: 'MIDLERTIDIG',
        },
        pageTitle: 'Foreldrepengesøknad',
    },
});
export const JournalførtGåTilInnsyn = meta.story({
    args: {
        forsendelseStatus: {
            status: 'ENDELIG',
            saksnummer: '1',
        },
        pageTitle: 'Foreldrepengesøknad',
    },
});
