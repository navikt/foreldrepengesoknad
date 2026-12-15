import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormattedMessage, useIntl } from 'react-intl';

import { InlineMessage, VStack } from '@navikt/ds-react';

import { ErrorSummaryHookForm, RhfForm, useFeltId } from '@navikt/fp-form-hooks';
import {
    AppName,
    ArbeidsforholdOgInntekt,
    EksternArbeidsforholdDto_fpoversikt,
    NæringDto,
    SelvstendigNæringDto_fpoversikt,
} from '@navikt/fp-types';
import { ProgressStep, Step, StepButtons } from '@navikt/fp-ui';

import { LeggTilAndreInntekterWizard } from './components/andre-inntekter/LeggTilAndreInntekterWizard.tsx';
import { ArbeidsforholdInformasjon } from './components/arbeidsforhold-informasjon/ArbeidsforholdInformasjon';
import { BrukerKanIkkeSøke } from './components/bruker-kan-ikke-søke/BrukerKanIkkeSøke';
import { InfoOmArbeidIUtlandet } from './components/info-om-arbeid-i-utlandet/InfoOmArbeidIUtlandet';
import { AndreInntektskilder, AndreInntektskilderUtkast, erFerdigUtfylt } from './types/AndreInntektskilder';

const LEGG_TIL_INNTEKTSKILDE_FELT = 'leggTilInntektskilde';

interface Props<TYPE> {
    aktiveArbeidsforhold: EksternArbeidsforholdDto_fpoversikt[];
    frilansoppdrag: EksternArbeidsforholdDto_fpoversikt[];
    registrerteNæringer: SelvstendigNæringDto_fpoversikt[];
    egenNæring?: NæringDto;
    andreInntektskilder: AndreInntektskilderUtkast[];
    saveOnNext: (formValues: ArbeidsforholdOgInntekt) => void;
    saveAndreInntektskilder: (values: AndreInntektskilder[]) => void;
    saveEgenNæring?: (value?: NæringDto) => void;
    onAvsluttOgSlett: () => void;
    onFortsettSenere?: () => void;
    onStepChange?: (id: TYPE) => void;
    goToPreviousStep: () => void;
    stepConfig: Array<ProgressStep<TYPE>>;
    appOrigin: AppName;
}

export const ArbeidsforholdOgInntektPanel = <TYPE extends string>({
    aktiveArbeidsforhold,
    frilansoppdrag,
    registrerteNæringer,
    egenNæring,
    andreInntektskilder,
    saveOnNext,
    saveAndreInntektskilder,
    saveEgenNæring,
    onAvsluttOgSlett,
    onFortsettSenere,
    onStepChange,
    goToPreviousStep,
    stepConfig,
    appOrigin,
}: Props<TYPE>) => {
    const intl = useIntl();
    const [isSubmitting, setIsSubmitting] = useState(false);
    const [erWizardÅpen, setErWizardÅpen] = useState(false);

    const formMethods = useForm();
    const wizardFeltId = useFeltId(LEGG_TIL_INNTEKTSKILDE_FELT, formMethods.control);
    const wizardFeil = formMethods.formState.errors[LEGG_TIL_INNTEKTSKILDE_FELT]?.message;

    const onWizardÅpenChange = (erÅpen: boolean) => {
        setErWizardÅpen(erÅpen);
        if (!erÅpen) {
            formMethods.clearErrors(LEGG_TIL_INNTEKTSKILDE_FELT);
        }
    };

    const ferdigeAndreInntektskilder = andreInntektskilder.filter(erFerdigUtfylt);

    const hattInntektSomFrilans = frilansoppdrag.length > 0;
    const hattInntektSomNæringsdrivende = registrerteNæringer.length > 0 || egenNæring !== undefined;
    const harAnnenInntekt = ferdigeAndreInntektskilder.length > 0;
    const kanIkkeSøke =
        aktiveArbeidsforhold.length === 0 &&
        !hattInntektSomFrilans &&
        !hattInntektSomNæringsdrivende &&
        !harAnnenInntekt;

    const erSvp = appOrigin === 'svangerskapspengesoknad';

    return (
        <Step steps={stepConfig} onStepChange={onStepChange}>
            <RhfForm
                formMethods={formMethods}
                onSubmit={() => {
                    if (erWizardÅpen) {
                        formMethods.setError(LEGG_TIL_INNTEKTSKILDE_FELT, {
                            message: intl.formatMessage({ id: 'ArbeidsforholdOgInntektPanel.wizardIkkeFullført' }),
                        });
                        return;
                    }
                    setIsSubmitting(true);
                    const registrerteArbeidsforhold = {
                        harJobbetSomFrilans: hattInntektSomFrilans,
                        harJobbetSomSelvstendigNæringsdrivende: hattInntektSomNæringsdrivende,
                    };
                    saveOnNext(
                        erSvp
                            ? {
                                  ...registrerteArbeidsforhold,
                                  harHattArbeidIUtlandet: ferdigeAndreInntektskilder.some(
                                      (inntekt) => inntekt.type === 'JOBB_I_UTLANDET',
                                  ),
                              }
                            : registrerteArbeidsforhold,
                    );
                }}
            >
                <VStack gap="space-40">
                    <ErrorSummaryHookForm />
                    <InlineMessage status="info">
                        <FormattedMessage id="inntektsinformasjon.arbeidsforhold.utbetalingerFraNAV" />
                    </InlineMessage>
                    <VStack gap="space-8">
                        <ArbeidsforholdInformasjon
                            appOrigin={appOrigin}
                            arbeidsforhold={aktiveArbeidsforhold}
                            frilansoppdrag={frilansoppdrag}
                            registrerteNæringer={registrerteNæringer}
                            egenNæring={registrerteNæringer.length === 0 ? egenNæring : undefined}
                            andreInntektskilder={ferdigeAndreInntektskilder}
                            onRemoveAndreInntekt={(index) =>
                                saveAndreInntektskilder(
                                    ferdigeAndreInntektskilder.filter((_, currentIndex) => currentIndex !== index),
                                )
                            }
                            onRemoveEgenNæring={() => saveEgenNæring?.(undefined)}
                        />
                    </VStack>
                    <VStack gap="space-4">
                        <LeggTilAndreInntekterWizard
                            id={wizardFeltId}
                            feilmelding={typeof wizardFeil === 'string' ? wizardFeil : undefined}
                            onErÅpenChange={onWizardÅpenChange}
                            appOrigin={appOrigin}
                            harRegistrertNæring={registrerteNæringer.length > 0}
                            harEgenNæring={egenNæring !== undefined}
                            onSaveEgenNæring={saveEgenNæring}
                            onSaveAndreInntekt={(annenInntekt) =>
                                saveAndreInntektskilder([...ferdigeAndreInntektskilder, annenInntekt])
                            }
                        />
                        {erSvp && <InfoOmArbeidIUtlandet />}
                    </VStack>
                    {erSvp && kanIkkeSøke && <BrukerKanIkkeSøke />}
                    <StepButtons
                        onFortsettSenere={onFortsettSenere}
                        onAvsluttOgSlett={onAvsluttOgSlett}
                        isNextButtonVisible={!erSvp || (erSvp && !kanIkkeSøke)}
                        isDisabledAndLoading={isSubmitting}
                        goToPreviousStep={goToPreviousStep}
                    />
                </VStack>
            </RhfForm>
        </Step>
    );
};
