import { FormattedMessage, type IntlShape, useIntl } from 'react-intl';

import { Button, HStack } from '@navikt/ds-react';

interface FellesProps {
    isLastStep: boolean;
    isNextDisabled?: boolean;
    isConfirmation?: boolean;
    onCancel: () => void;
    onBack?: () => void;
}

type Props = FellesProps & ({ submit: true; onNext?: never } | { submit?: false; onNext: () => void });

export const WizardNavigator = ({
    isLastStep,
    isNextDisabled = false,
    isConfirmation = false,
    onCancel,
    onNext,
    onBack,
    submit,
}: Props) => {
    const intl = useIntl();

    return (
        <HStack justify="space-between" gap="space-16">
            <Button type="button" variant="tertiary" onClick={onCancel}>
                <FormattedMessage id="WizardNavigator.Avbryt" />
            </Button>
            <HStack gap="space-16">
                {onBack && (
                    <Button type="button" variant="secondary" onClick={onBack}>
                        <FormattedMessage id="WizardNavigator.Tilbake" />
                    </Button>
                )}
                <Button type={submit ? 'submit' : 'button'} disabled={isNextDisabled} onClick={onNext}>
                    {getNextLabel(intl, isLastStep, isConfirmation)}
                </Button>
            </HStack>
        </HStack>
    );
};

const getNextLabel = (intl: IntlShape, isLastStep: boolean, isConfirmation: boolean) => {
    if (isConfirmation) {
        return intl.formatMessage({ id: 'WizardNavigator.Ok' });
    }
    return isLastStep
        ? intl.formatMessage({ id: 'WizardNavigator.LeggTil' })
        : intl.formatMessage({ id: 'WizardNavigator.Fortsett' });
};
