import { MouseEvent, useState } from 'react';
import { useIntl } from 'react-intl';

import { FormProgress, Heading, VStack } from '@navikt/ds-react';

import { useFokusVedNavigasjon } from '../../fokus/useFokusVedNavigasjon';

export type ProgressStep<TYPE> = {
    id: TYPE;
    label: string;
    isSelected: boolean;
    href?: string;
};

export const lagStegHref = (basename: string, path: string) => (basename === '/' ? path : `${basename}${path}`);

const erVanligKlikk = (event: MouseEvent) =>
    event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

interface ProgressStepperProps<TYPE> {
    steps: Array<ProgressStep<TYPE>>;
    onStepChange?: (id: TYPE) => void;
    hideHeader?: boolean;
}

export const ProgressStepper = <TYPE extends string>({
    steps,
    onStepChange,
    hideHeader = false,
}: ProgressStepperProps<TYPE>) => {
    const intl = useIntl();

    const currentStepIndex = steps.findIndex((s) => s.isSelected);
    const [activeStep, setActiveStep] = useState(currentStepIndex + 1);
    const overskriftRef = useFokusVedNavigasjon<HTMLHeadingElement>(steps[currentStepIndex]?.id);

    if (currentStepIndex === -1) {
        throw new Error('No selected step in step-config');
    }

    return (
        <VStack gap="space-16">
            {!hideHeader && (
                <Heading ref={overskriftRef} size="large" level="2">
                    {steps[currentStepIndex]!.label}
                </Heading>
            )}
            <FormProgress
                totalSteps={steps.length}
                activeStep={activeStep}
                interactiveSteps={!!onStepChange}
                translations={{
                    hideAllSteps: intl.formatMessage({ id: 'ProgressStepper.HideSteps' }),
                    showAllSteps: intl.formatMessage({ id: 'ProgressStepper.ShowSteps' }),
                    step: intl.messages['ProgressStepper.StepCounter'] as string,
                }}
            >
                {steps.map((step, index) => {
                    if (!onStepChange || index >= currentStepIndex) {
                        return (
                            <FormProgress.Step key={step.id} interactive={false}>
                                {step.label}
                            </FormProgress.Step>
                        );
                    }
                    return (
                        <FormProgress.Step
                            key={step.id}
                            as={step.href ? 'a' : 'button'}
                            href={step.href}
                            type={step.href ? undefined : 'button'}
                            onClick={(event: MouseEvent) => {
                                // Ctrl/Cmd/Shift-klikk skal opne steget i ny fane/nytt vindauge og ikkje navigere i appen
                                if (step.href && !erVanligKlikk(event)) {
                                    return;
                                }
                                event.preventDefault();
                                setActiveStep(index + 1);
                                onStepChange(step.id);
                            }}
                        >
                            {step.label}
                        </FormProgress.Step>
                    );
                })}
            </FormProgress>
        </VStack>
    );
};
