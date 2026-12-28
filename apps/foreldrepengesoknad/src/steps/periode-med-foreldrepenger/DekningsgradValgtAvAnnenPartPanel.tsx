import { CalendarIcon } from '@navikt/aksel-icons';
import { ContextDataType, useContextGetData, useContextSaveData } from 'appData/FpDataContext';
import { useResetUttaksplanData } from 'appData/useResetUttaksplanData';
import { useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { getVarighetString } from 'utils/dateUtils';
import { getAntallUkerFraStønadskvoter } from 'utils/stønadskvoterUtils';

import { BodyShort, VStack } from '@navikt/ds-react';

import { Dekningsgrad, KontoBeregningDto } from '@navikt/fp-types';
import { Infobox, StepButtons } from '@navikt/fp-ui';

type Props = {
    goToPreviousDefaultStep: () => void;
    goToNextDefaultStep: () => void;
    onAvsluttOgSlett?: () => void;
    onFortsettSenere?: () => void;
    fornavnAnnenForelder: string;
    kjønnAnnenForelder?: 'M' | 'K' | 'U';
    dekningsgrad: Dekningsgrad;
    valgtStønadskvote: KontoBeregningDto;
};

export const DekningsgradValgtAvAnnenPartPanel = ({
    goToPreviousDefaultStep,
    goToNextDefaultStep,
    fornavnAnnenForelder,
    kjønnAnnenForelder,
    dekningsgrad,
    valgtStønadskvote,
    onFortsettSenere,
    onAvsluttOgSlett,
}: Props) => {
    const intl = useIntl();
    const periodeMedForeldrepenger = useContextGetData(ContextDataType.PERIODE_MED_FORELDREPENGER);
    const oppdaterPeriodeMedForeldrepenger = useContextSaveData(ContextDataType.PERIODE_MED_FORELDREPENGER);
    const resetUttaksplanData = useResetUttaksplanData();

    const [isSubmitting, setIsSubmitting] = useState(false);

    const lagre = () => {
        setIsSubmitting(true);

        if (periodeMedForeldrepenger !== undefined && dekningsgrad !== periodeMedForeldrepenger) {
            resetUttaksplanData();
        }
        oppdaterPeriodeMedForeldrepenger(dekningsgrad);

        return goToNextDefaultStep();
    };

    const uker = getAntallUkerFraStønadskvoter(valgtStønadskvote.kontoer);
    return (
        <VStack gap="space-40">
            <Infobox
                color="blue"
                header={
                    <FormattedMessage
                        id="DekningsgradValgtAvAnnenPartPanel.Heading"
                        values={{
                            uker: getVarighetString(uker * 5, intl),
                            dekningsgrad,
                        }}
                    />
                }
                icon={<CalendarIcon height={24} width={24} color="#005B82" />}
            >
                <BodyShort>
                    {kjønnAnnenForelder === 'M' ? (
                        <FormattedMessage
                            id="DekningsgradValgtAvAnnenPartPanel.ValgtAvHans"
                            values={{
                                navn: fornavnAnnenForelder,
                            }}
                        />
                    ) : (
                        <FormattedMessage
                            id="DekningsgradValgtAvAnnenPartPanel.ValgtAvHennes"
                            values={{
                                navn: fornavnAnnenForelder,
                            }}
                        />
                    )}
                </BodyShort>
            </Infobox>
            <StepButtons
                onFortsettSenere={onFortsettSenere}
                onAvsluttOgSlett={onAvsluttOgSlett}
                isDisabledAndLoading={isSubmitting}
                nextButtonOnClick={lagre}
                goToPreviousStep={goToPreviousDefaultStep}
            />
        </VStack>
    );
};
