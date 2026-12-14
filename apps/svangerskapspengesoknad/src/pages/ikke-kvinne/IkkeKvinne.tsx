import { ArrowRightIcon } from '@navikt/aksel-icons';
import { FormattedMessage } from 'react-intl';

import { Button, GuidePanel, HStack, Heading, VStack } from '@navikt/ds-react';

import { links } from '@navikt/fp-constants';
import { Events, loggUmamiEvent } from '@navikt/fp-observability';
import { SkjemaRotLayout } from '@navikt/fp-ui';

export const IkkeKvinne = () => {
    loggUmamiEvent({
        origin: 'svangerskapspengesoknad',
        eventName: Events.BESOK,
        eventData: { sidetittel: 'ikkeKvinne' },
    });

    return (
        <SkjemaRotLayout pageTitle={<FormattedMessage id="søknad.pageheading" />}>
            <VStack gap="space-40">
                <GuidePanel poster>
                    <VStack gap="space-16">
                        <Heading level="2" size="small">
                            <FormattedMessage id="IkkeKvinne.tittel" />
                        </Heading>
                        <FormattedMessage id="IkkeKvinne.tekst" />
                    </VStack>
                </GuidePanel>

                <HStack justify="center">
                    <Button as="a" icon={<ArrowRightIcon aria-hidden />} iconPosition="right" href={links.nav}>
                        <FormattedMessage id="IkkeKvinne.knappetekst" />
                    </Button>
                </HStack>
            </VStack>
        </SkjemaRotLayout>
    );
};
