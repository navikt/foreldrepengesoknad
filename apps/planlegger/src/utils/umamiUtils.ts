import { Events, loggUmamiEvent } from '@navikt/fp-observability';

export const loggExpansionCardOpen = (tittel: string) => (open: boolean) => {
    if (open) {
        loggUmamiEvent({
            origin: 'planlegger',
            eventName: Events.UTVIDBART_KORT_APNET,
            eventData: { tittel },
        });
    }
};

export const loggExpansionCardToggle = (tittel: string) => (open: boolean) => {
    loggUmamiEvent({
        origin: 'planlegger',
        eventName: open ? Events.UTVIDBART_KORT_APNET : Events.UTVIDBART_KORT_LUKKET,
        eventData: { tittel },
    });
};
