import React from 'react';
import { FormattedMessage } from 'react-intl';

import { BodyShort, VStack } from '@navikt/ds-react';

import { useStegSidetittel } from '../../sidetittel/Sidetittel';
import { ProgressStep, ProgressStepper } from '../progress-stepper/ProgressStepper';

interface StepProps<TYPE> {
    steps: Array<ProgressStep<TYPE>>;
    children: React.ReactNode;
    onStepChange?: (id: TYPE) => void;
    hideHeader?: boolean;
    someFieldsOptional?: boolean;
    noFieldsRequired?: boolean;
}

export const Step = <TYPE extends string>({
    steps,
    onStepChange,
    children,
    hideHeader,
    someFieldsOptional = false,
    noFieldsRequired = false,
}: StepProps<TYPE>) => {
    const currentStepIndex = steps.findIndex((s) => s.isSelected);
    if (currentStepIndex === -1) {
        throw new Error('Ingen valgte steg funnet');
    }

    const title = steps[currentStepIndex]!.label;

    useStegSidetittel(title, currentStepIndex + 1, steps.length);

    return (
        <VStack gap="space-24">
            <div role="presentation">
                {/* Søknadene sender brukeren til mellomlagret steg ved oppstart, så en ny fane ville ikke landet på steget det ble klikket på */}
                <ProgressStepper
                    steps={steps}
                    hideHeader={hideHeader}
                    onStepChange={onStepChange}
                    navigerVedModifikatorklikk
                />
            </div>
            {!noFieldsRequired && (
                <BodyShort>
                    {someFieldsOptional ? (
                        <FormattedMessage id="Step.HarValgfrieFelt" />
                    ) : (
                        <FormattedMessage id="Step.HarObligatoriskeFelt" />
                    )}
                </BodyShort>
            )}
            <section aria-label={`Steg ${currentStepIndex + 1} av ${steps.length}:  ${title}`}>
                <VStack gap="space-16">{children}</VStack>
            </section>
        </VStack>
    );
};
