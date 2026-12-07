import { FormattedMessage } from 'react-intl';

import { BodyLong, Box, GuidePanel, List } from '@navikt/ds-react';

import { Events, loggUmamiEvent } from '@navikt/fp-observability';

export const FlereArbeidsforholdGuidePanel = () => {
    loggUmamiEvent({
        origin: 'svangerskapspengesoknad',
        eventName: Events.BESOK,
        eventData: { sidetittel: 'umyndig' },
    });

    return (
        <GuidePanel>
            <BodyLong>
                <FormattedMessage id="velgArbeid.guidepanel.tekst" />
            </BodyLong>
            <Box marginBlock="space-16" asChild>
                <List>
                    <List.Item>
                        <BodyLong>
                            <FormattedMessage id="velgArbeid.guidepanel.liste.del1" />
                        </BodyLong>
                    </List.Item>
                    <List.Item>
                        <BodyLong>
                            <FormattedMessage id="velgArbeid.guidepanel.liste.del2" />
                        </BodyLong>
                    </List.Item>
                </List>
            </Box>
        </GuidePanel>
    );
};
