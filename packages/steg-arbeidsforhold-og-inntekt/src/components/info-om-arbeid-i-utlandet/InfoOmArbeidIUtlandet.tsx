import { FormattedMessage, useIntl } from 'react-intl';

import { BodyShort, ReadMore } from '@navikt/ds-react';

import { Events, loggUmamiEvent } from '@navikt/fp-observability';

export const InfoOmArbeidIUtlandet = () => {
    const intl = useIntl();
    return (
        <ReadMore
            onOpenChange={(open) =>
                loggUmamiEvent({
                    origin: 'svangerskapspengesoknad',
                    eventName: open ? Events.LES_MER_APNET : Events.LES_MER_LUKKET,
                    eventData: { tittel: 'InfoOmArbeidIUtlandet.apneLabel' },
                })
            }
            header={intl.formatMessage({ id: 'InfoOmArbeidIUtlandet.apneLabel' })}
        >
            <BodyShort>
                <FormattedMessage id="InfoOmArbeidIUtlandet.innhold" />
            </BodyShort>
        </ReadMore>
    );
};
