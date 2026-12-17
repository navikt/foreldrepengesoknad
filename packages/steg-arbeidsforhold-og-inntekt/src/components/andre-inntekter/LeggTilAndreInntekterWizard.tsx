import { ExclamationmarkTriangleIcon, PersonEnvelopeIcon } from '@navikt/aksel-icons';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { FormattedMessage, useIntl } from 'react-intl';

import {
    BodyShort,
    ErrorMessage,
    Heading,
    InfoCard,
    Label,
    Radio,
    RadioGroup,
    ReadMore,
    VStack,
} from '@navikt/ds-react';

import { ErrorSummaryHookForm, RhfForm, RhfRadioGroup } from '@navikt/fp-form-hooks';
import { EgenNæringForm } from '@navikt/fp-steg-egen-naering';
import type { AppName, NæringDto } from '@navikt/fp-types';

import { AndreInntekterFormValues, AndreInntektskilder, erFerdigUtfylt } from '../../types/AndreInntektskilder.ts';
import { EtterlønnEllerSluttvederlagPanel } from './EtterlønnEllerSluttvederlagPanel.tsx';
import { FørstegangstjenestePanel } from './FørstegangstjenestePanel.tsx';
import { JobbIUtlandetPanel } from './JobbIUtlandetPanel.tsx';
import { LeggTilAndreInntekterButton } from './LeggTilAndreInntekterButton.tsx';
import { WizardNavigator } from './WizardNavigator.tsx';

type WizardStep = 'START' | 'VELG_INNTEKTSTYPE' | 'EGEN_NÆRING' | 'FISKER' | 'ANNEN_INNTEKT';

type Inntektstype = 'EGEN_NÆRING' | 'FISKER' | 'ANNEN_INNTEKT';

interface InnerProps {
    appOrigin: AppName;
    harRegistrertNæring?: boolean;
    harEgenNæring?: boolean;
    onSaveEgenNæring?: (egenNæring: NæringDto) => void;
    onSaveAndreInntekt?: (annenInntekt: AndreInntektskilder) => void;
    onErÅpenChange?: (erÅpen: boolean) => void;
}

interface Props extends InnerProps {
    id?: string;
    feilmelding?: string;
}

interface EgenNæringWizardFormProps {
    appOrigin: AppName;
    onSubmit: (egenNæring: NæringDto) => void;
    onAbort: () => void;
    onBack: () => void;
}

export const LeggTilAndreInntekterWizard = ({
    id,
    feilmelding,
    appOrigin,
    harRegistrertNæring = false,
    harEgenNæring = false,
    onSaveEgenNæring,
    onSaveAndreInntekt,
    onErÅpenChange,
}: Props) => {
    return (
        <div
            id={id}
            // Feillenken kan flytte fokus hit uten at veiviseren blir et ekstra stopp i Tab-rekkefølgen.
            tabIndex={-1}
            className={`rounded-xl border bg-ax-bg-input py-4 px-5 ${
                feilmelding ? 'border-2 border-ax-border-danger' : 'border-dashed border-ax-border-neutral'
            }`}
        >
            <VStack gap="space-16">
                {feilmelding && <ErrorMessage showIcon>{feilmelding}</ErrorMessage>}
                <LeggTilAndreInntekterWizardInner
                    appOrigin={appOrigin}
                    harRegistrertNæring={harRegistrertNæring}
                    harEgenNæring={harEgenNæring}
                    onSaveEgenNæring={onSaveEgenNæring}
                    onSaveAndreInntekt={onSaveAndreInntekt}
                    onErÅpenChange={onErÅpenChange}
                />
            </VStack>
        </div>
    );
};

const EgenNæringWizardForm = ({ appOrigin, onSubmit, onAbort, onBack }: EgenNæringWizardFormProps) => {
    return (
        <>
            <Heading level="2" size="small">
                <FormattedMessage id="LeggTilAndreInntekterWizard.tittel" />
            </Heading>
            <EgenNæringForm
                appOrigin={appOrigin}
                fixedRegistrertINorge
                onSubmit={onSubmit}
                renderActions={() => <WizardNavigator isLastStep submit onCancel={onAbort} onBack={onBack} />}
            />
        </>
    );
};

const LeggTilAndreInntekterWizardInner = ({
    appOrigin,
    harRegistrertNæring = false,
    harEgenNæring = false,
    onSaveEgenNæring,
    onSaveAndreInntekt,
    onErÅpenChange,
}: InnerProps) => {
    const intl = useIntl();
    const [step, setStep] = useState<WizardStep>('START');
    const inntektstypeForm = useForm<{ inntektstype: Inntektstype | '' }>({
        defaultValues: { inntektstype: '' },
    });
    const harNæring = harRegistrertNæring || harEgenNæring;

    const avsluttWizard = () => {
        inntektstypeForm.reset();
        setStep('START');
        onErÅpenChange?.(false);
    };

    if (step === 'START') {
        return (
            <LeggTilAndreInntekterButton
                onClick={() => {
                    setStep('VELG_INNTEKTSTYPE');
                    onErÅpenChange?.(true);
                }}
            />
        );
    }

    if (step === 'VELG_INNTEKTSTYPE') {
        return (
            <RhfForm
                formMethods={inntektstypeForm}
                onSubmit={({ inntektstype }) => {
                    if (inntektstype) {
                        setStep(inntektstype);
                    }
                }}
            >
                <VStack gap="space-40">
                    <Heading level="2" size="small">
                        <FormattedMessage id="LeggTilAndreInntekterWizard.tittel" />
                    </Heading>
                    <RhfRadioGroup
                        name="inntektstype"
                        control={inntektstypeForm.control}
                        label={intl.formatMessage({ id: 'LeggTilAndreInntekterWizard.velgInntektstype.legend' })}
                        description={intl.formatMessage({
                            id: 'LeggTilAndreInntekterWizard.velgInntektstype.description',
                        })}
                        validate={[
                            (inntektstype) =>
                                inntektstype
                                    ? null
                                    : intl.formatMessage({
                                          id: 'LeggTilAndreInntekterWizard.velgInntektstype.påkrevd',
                                      }),
                        ]}
                    >
                        <Radio value="EGEN_NÆRING">
                            <FormattedMessage id="LeggTilAndreInntekterWizard.egenNæring.label" />
                        </Radio>
                        <Radio
                            value="FISKER"
                            description={intl.formatMessage({
                                id: 'LeggTilAndreInntekterWizard.fisker.description',
                            })}
                        >
                            <FormattedMessage id="LeggTilAndreInntekterWizard.fisker.label" />
                        </Radio>
                        <Radio
                            value="ANNEN_INNTEKT"
                            description={
                                appOrigin === 'svangerskapspengesoknad'
                                    ? intl.formatMessage({
                                          id: 'LeggTilAndreInntekterWizard.annenInntekt.descriptionSvp',
                                      })
                                    : intl.formatMessage({
                                          id: 'LeggTilAndreInntekterWizard.annenInntekt.descriptionFp',
                                      })
                            }
                        >
                            <FormattedMessage id="LeggTilAndreInntekterWizard.annenInntekt.label" />
                        </Radio>
                    </RhfRadioGroup>
                    <VStack gap="space-12">
                        <ReadMore
                            variant="moderate"
                            header={intl.formatMessage({ id: 'LeggTilAndreInntekterWizard.aktivInntekt.header' })}
                        >
                            <BodyShort>
                                <FormattedMessage id="LeggTilAndreInntekterWizard.aktivInntekt.content" />
                            </BodyShort>
                        </ReadMore>
                        <ReadMore
                            variant="moderate"
                            header={intl.formatMessage({ id: 'LeggTilAndreInntekterWizard.savnerInntekt.header' })}
                        >
                            <BodyShort>
                                <FormattedMessage id="LeggTilAndreInntekterWizard.savnerInntekt.content" />
                            </BodyShort>
                        </ReadMore>
                    </VStack>
                    <WizardNavigator isLastStep={false} submit onCancel={avsluttWizard} />
                </VStack>
            </RhfForm>
        );
    }

    if (step === 'FISKER') {
        return (
            <FiskerForm
                appOrigin={appOrigin}
                harNæring={harNæring}
                onAbort={avsluttWizard}
                onBack={() => setStep('VELG_INNTEKTSTYPE')}
                onComplete={avsluttWizard}
                onSaveEgenNæring={onSaveEgenNæring}
            />
        );
    }

    if (step === 'ANNEN_INNTEKT') {
        return (
            <AnnenInntektForm
                appOrigin={appOrigin}
                harNæring={harNæring}
                onAbort={avsluttWizard}
                onBack={() => setStep('VELG_INNTEKTSTYPE')}
                onSubmit={(annenInntekt) => {
                    onSaveAndreInntekt?.(annenInntekt);
                    avsluttWizard();
                }}
                onSubmitEgenNæring={(egenNæring) => {
                    onSaveEgenNæring?.(egenNæring);
                    avsluttWizard();
                }}
            />
        );
    }

    if (step === 'EGEN_NÆRING' && harNæring) {
        return (
            <VStack gap="space-40">
                <Heading level="2" size="small">
                    <FormattedMessage id="LeggTilAndreInntekterWizard.tittel" />
                </Heading>
                <AlleredeRegistrertNæringInfoCard />
                <WizardNavigator
                    isLastStep
                    isConfirmation
                    onCancel={avsluttWizard}
                    onBack={() => setStep('VELG_INNTEKTSTYPE')}
                    onNext={avsluttWizard}
                />
            </VStack>
        );
    }

    if (step === 'EGEN_NÆRING') {
        return (
            <EgenNæringWizardForm
                appOrigin={appOrigin}
                onSubmit={(egenNæring) => {
                    onSaveEgenNæring?.(egenNæring);
                    avsluttWizard();
                }}
                onAbort={avsluttWizard}
                onBack={() => setStep('VELG_INNTEKTSTYPE')}
            />
        );
    }

    return null;
};

interface WizardBranchFormProps {
    onAbort: () => void;
    onBack: () => void;
    onComplete: () => void;
}

interface FiskerFormProps extends WizardBranchFormProps {
    appOrigin: AppName;
    harNæring: boolean;
    onSaveEgenNæring?: (egenNæring: NæringDto) => void;
}

interface FiskerNæringProps {
    appOrigin: AppName;
    harNæring: boolean;
    onAbort: () => void;
    onBack: () => void;
    onComplete: () => void;
    onSubmit: (egenNæring: NæringDto) => void;
}

type FiskerValg = 'lott' | 'hyre' | 'lott_og_hyre' | 'egen_båt';

type FiskerStep = 'VELG_ORDNING' | 'VIS_INFORMASJON';

const FiskerForm = ({ appOrigin, harNæring, onAbort, onBack, onComplete, onSaveEgenNæring }: FiskerFormProps) => {
    const intl = useIntl();
    const [fiskerValg, setFiskerValg] = useState<FiskerValg>();
    const [step, setStep] = useState<FiskerStep>('VELG_ORDNING');

    if (step === 'VELG_ORDNING') {
        return (
            <VStack gap="space-40">
                <Heading level="2" size="small">
                    <FormattedMessage id="LeggTilAndreInntekterWizard.tittel" />
                </Heading>
                <RadioGroup
                    legend={intl.formatMessage({ id: 'LeggTilAndreInntekterWizard.fiskerForm.legend' })}
                    value={fiskerValg ?? ''}
                    onChange={setFiskerValg}
                >
                    <Radio value="lott">
                        <FormattedMessage id="LeggTilAndreInntekterWizard.fiskerForm.lott" />
                    </Radio>
                    <Radio value="hyre">
                        <FormattedMessage id="LeggTilAndreInntekterWizard.fiskerForm.hyre" />
                    </Radio>
                    <Radio value="lott_og_hyre">
                        <FormattedMessage id="LeggTilAndreInntekterWizard.fiskerForm.lottOgHyre" />
                    </Radio>
                    <Radio value="egen_båt">
                        <FormattedMessage id="LeggTilAndreInntekterWizard.fiskerForm.egenBåt" />
                    </Radio>
                </RadioGroup>
                <WizardNavigator
                    isLastStep={false}
                    isNextDisabled={!fiskerValg}
                    onCancel={onAbort}
                    onBack={onBack}
                    onNext={() => setStep('VIS_INFORMASJON')}
                />
            </VStack>
        );
    }

    if (fiskerValg === 'hyre') {
        return (
            <VStack gap="space-40">
                <Heading level="2" size="small">
                    <FormattedMessage id="LeggTilAndreInntekterWizard.tittel" />
                </Heading>
                <HyreInntekt />
                <WizardNavigator
                    isLastStep={false}
                    onCancel={onAbort}
                    onBack={() => setStep('VELG_ORDNING')}
                    onNext={onComplete}
                />
            </VStack>
        );
    }

    const fiskerNæringProps: FiskerNæringProps = {
        appOrigin,
        harNæring,
        onAbort,
        onBack: () => setStep('VELG_ORDNING'),
        onComplete,
        onSubmit: (egenNæring) => {
            onSaveEgenNæring?.(egenNæring);
            onComplete();
        },
    };

    return (
        <VStack gap="space-40">
            <Heading level="2" size="small">
                <FormattedMessage id="LeggTilAndreInntekterWizard.tittel" />
            </Heading>
            {fiskerValg === 'lott' && <LottInntekt {...fiskerNæringProps} />}
            {fiskerValg === 'lott_og_hyre' && <LottOgHyreInntekt {...fiskerNæringProps} />}
            {fiskerValg === 'egen_båt' && <EgenBåtInntekt {...fiskerNæringProps} />}
        </VStack>
    );
};

const FiskerEgenNæringForm = ({ appOrigin, harNæring, onSubmit, onAbort, onBack, onComplete }: FiskerNæringProps) => {
    if (harNæring) {
        return (
            <>
                <AlleredeRegistrertNæringInfoCard />
                <WizardNavigator isLastStep isConfirmation onCancel={onAbort} onBack={onBack} onNext={onComplete} />
            </>
        );
    }
    return (
        <EgenNæringForm
            fixedNæringstype="FISKE"
            fixedRegistrertINorge
            appOrigin={appOrigin}
            onSubmit={onSubmit}
            renderActions={() => <WizardNavigator isLastStep submit onCancel={onAbort} onBack={onBack} />}
        />
    );
};

const AlleredeRegistrertNæringInfoCard = () => (
    <InfoCard data-color="info">
        <InfoCard.Header icon={<PersonEnvelopeIcon aria-hidden />}>
            <InfoCard.Title>
                <FormattedMessage id="LeggTilAndreInntekterWizard.alleredeRegistrertNæring.title" />
            </InfoCard.Title>
        </InfoCard.Header>
        <InfoCard.Content>
            <FormattedMessage id="LeggTilAndreInntekterWizard.alleredeRegistrertNæring.content" />
        </InfoCard.Content>
    </InfoCard>
);

const LottInntekt = (props: FiskerNæringProps) => {
    return (
        <>
            <Label>
                <FormattedMessage id="LeggTilAndreInntekterWizard.lott.label" />
            </Label>
            {!props.harNæring && (
                <InfoCard data-color="info">
                    <InfoCard.Header icon={<PersonEnvelopeIcon aria-hidden />}>
                        <InfoCard.Title>
                            <FormattedMessage id="LeggTilAndreInntekterWizard.duErSelvstendigNæringsdrivende.title" />
                        </InfoCard.Title>
                    </InfoCard.Header>
                    <InfoCard.Content>
                        <FormattedMessage id="LeggTilAndreInntekterWizard.lott.content" />
                    </InfoCard.Content>
                </InfoCard>
            )}
            <FiskerEgenNæringForm {...props} />
        </>
    );
};

const HyreInntekt = () => {
    return (
        <InfoCard data-color="warning">
            <InfoCard.Header icon={<ExclamationmarkTriangleIcon aria-hidden />}>
                <InfoCard.Title>
                    <FormattedMessage id="LeggTilAndreInntekterWizard.hyre.title" />
                </InfoCard.Title>
            </InfoCard.Header>
            <InfoCard.Content>
                <VStack gap="space-16">
                    <BodyShort>
                        <FormattedMessage id="LeggTilAndreInntekterWizard.hyre.content1" />
                    </BodyShort>
                    <BodyShort>
                        <FormattedMessage id="LeggTilAndreInntekterWizard.hyre.content2" />
                    </BodyShort>
                </VStack>
            </InfoCard.Content>
        </InfoCard>
    );
};

const LottOgHyreInntekt = (props: FiskerNæringProps) => {
    return (
        <>
            <Label>
                <FormattedMessage id="LeggTilAndreInntekterWizard.lottOgHyre.label" />
            </Label>
            <InfoCard data-color="info">
                <InfoCard.Header icon={<PersonEnvelopeIcon aria-hidden />}>
                    <InfoCard.Title>
                        <FormattedMessage id="LeggTilAndreInntekterWizard.lottOgHyre.title" />
                    </InfoCard.Title>
                </InfoCard.Header>
                <InfoCard.Content>
                    <VStack gap="space-16">
                        <BodyShort>
                            <FormattedMessage id="LeggTilAndreInntekterWizard.lottOgHyre.content1" />
                        </BodyShort>
                        <BodyShort>
                            <FormattedMessage id="LeggTilAndreInntekterWizard.lottOgHyre.content2" />
                        </BodyShort>
                    </VStack>
                </InfoCard.Content>
            </InfoCard>
            <FiskerEgenNæringForm {...props} />
        </>
    );
};

const EgenBåtInntekt = (props: FiskerNæringProps) => {
    return (
        <>
            <Label>
                <FormattedMessage id="LeggTilAndreInntekterWizard.egenBåt.label" />
            </Label>
            {!props.harNæring && (
                <InfoCard data-color="info">
                    <InfoCard.Header icon={<PersonEnvelopeIcon aria-hidden />}>
                        <InfoCard.Title>
                            <FormattedMessage id="LeggTilAndreInntekterWizard.duErSelvstendigNæringsdrivende.title" />
                        </InfoCard.Title>
                    </InfoCard.Header>
                    <InfoCard.Content>
                        <FormattedMessage id="LeggTilAndreInntekterWizard.egenBåt.content" />
                    </InfoCard.Content>
                </InfoCard>
            )}
            <FiskerEgenNæringForm {...props} />
        </>
    );
};

interface AnnenInntektFormProps {
    appOrigin: AppName;
    harNæring: boolean;
    onAbort: () => void;
    onBack?: () => void;
    onSubmit: (annenInntekt: AndreInntektskilder) => void;
    onSubmitEgenNæring: (egenNæring: NæringDto) => void;
}

type AnnenInntektValg =
    'JOBB_I_UTLANDET' | 'NÆRING_I_UTLANDET' | 'ETTERLØNN_SLUTTPAKKE' | 'MILITÆR_ELLER_SIVILTJENESTE';

type AnnenInntektStep = 'VELG_INNTEKTSTYPE' | 'FYLL_UT_INNTEKT';

const AnnenInntektForm = ({
    appOrigin,
    harNæring,
    onAbort,
    onBack,
    onSubmit,
    onSubmitEgenNæring,
}: AnnenInntektFormProps) => {
    const intl = useIntl();
    const [step, setStep] = useState<AnnenInntektStep>('VELG_INNTEKTSTYPE');
    const inntektstypeForm = useForm<{ inntektstype: AnnenInntektValg | '' }>({
        defaultValues: { inntektstype: '' },
    });
    const valgtInntektstype = inntektstypeForm.watch('inntektstype');
    const formMethods = useForm<AndreInntekterFormValues>({
        defaultValues: { andreInntektskilder: [{ type: undefined }] },
        shouldUnregister: true,
    });
    const inntektskilde = formMethods.watch('andreInntektskilder.0') ?? { type: undefined };

    const lagreInntektskilde = (values: AndreInntekterFormValues) => {
        const ferdigInntektskilde = values.andreInntektskilder.find(erFerdigUtfylt);
        if (ferdigInntektskilde) {
            onSubmit(ferdigInntektskilde);
        }
    };

    if (step === 'VELG_INNTEKTSTYPE') {
        return (
            <RhfForm formMethods={inntektstypeForm} onSubmit={() => setStep('FYLL_UT_INNTEKT')}>
                <VStack gap="space-40">
                    <Heading level="2" size="small">
                        <FormattedMessage id="LeggTilAndreInntekterWizard.tittel" />
                    </Heading>
                    <RhfRadioGroup
                        name="inntektstype"
                        control={inntektstypeForm.control}
                        label={intl.formatMessage({ id: 'LeggTilAndreInntekterWizard.annenInntektForm.legend' })}
                        validate={[
                            (inntektstype) =>
                                inntektstype
                                    ? null
                                    : intl.formatMessage({
                                          id: 'LeggTilAndreInntekterWizard.annenInntektForm.påkrevd',
                                      }),
                        ]}
                        onChange={(type) =>
                            formMethods.setValue('andreInntektskilder.0', {
                                type: type && type !== 'NÆRING_I_UTLANDET' ? type : undefined,
                            })
                        }
                    >
                        <Radio value="JOBB_I_UTLANDET">
                            <FormattedMessage id="LeggTilAndreInntekterWizard.jobbIUtlandet.label" />
                        </Radio>
                        {!harNæring && (
                            <Radio value="NÆRING_I_UTLANDET">
                                <FormattedMessage id="LeggTilAndreInntekterWizard.næringIUtlandet.label" />
                            </Radio>
                        )}
                        {appOrigin !== 'svangerskapspengesoknad' && (
                            <>
                                <Radio value="ETTERLØNN_SLUTTPAKKE">
                                    <FormattedMessage id="LeggTilAndreInntekterWizard.etterlønn.label" />
                                </Radio>
                                <Radio value="MILITÆR_ELLER_SIVILTJENESTE">
                                    <FormattedMessage id="LeggTilAndreInntekterWizard.førstegangstjeneste.label" />
                                </Radio>
                            </>
                        )}
                    </RhfRadioGroup>
                    <WizardNavigator isLastStep={false} submit onCancel={onAbort} onBack={onBack} />
                </VStack>
            </RhfForm>
        );
    }

    const gåTilbakeTilInntektstype = () => setStep('VELG_INNTEKTSTYPE');
    const overskrift = (
        <Heading level="2" size="small">
            <FormattedMessage id="LeggTilAndreInntekterWizard.tittel" />
        </Heading>
    );

    if (valgtInntektstype === 'NÆRING_I_UTLANDET') {
        return (
            <VStack gap="space-40">
                {overskrift}
                <EgenNæringForm
                    appOrigin={appOrigin}
                    fixedRegistrertINorge={false}
                    onSubmit={onSubmitEgenNæring}
                    renderActions={() => (
                        <WizardNavigator isLastStep submit onCancel={onAbort} onBack={gåTilbakeTilInntektstype} />
                    )}
                />
            </VStack>
        );
    }

    return (
        <RhfForm formMethods={formMethods} onSubmit={lagreInntektskilde}>
            <VStack gap="space-40">
                {overskrift}
                <ErrorSummaryHookForm />
                {inntektskilde.type === 'JOBB_I_UTLANDET' && (
                    <JobbIUtlandetPanel index={0} inntektskilde={inntektskilde} />
                )}
                {inntektskilde.type === 'ETTERLØNN_SLUTTPAKKE' && (
                    <EtterlønnEllerSluttvederlagPanel index={0} inntektskilde={inntektskilde} />
                )}
                {inntektskilde.type === 'MILITÆR_ELLER_SIVILTJENESTE' && (
                    <FørstegangstjenestePanel index={0} inntektskilde={inntektskilde} />
                )}
                <WizardNavigator
                    isLastStep
                    submit
                    isNextDisabled={!inntektskilde.type}
                    onCancel={onAbort}
                    onBack={gåTilbakeTilInntektstype}
                />
            </VStack>
        </RhfForm>
    );
};
