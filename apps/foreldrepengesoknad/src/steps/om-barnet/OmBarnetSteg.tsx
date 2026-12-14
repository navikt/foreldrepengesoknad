import { useQuery } from '@tanstack/react-query';
import { useUttaksplanOptions } from 'api/queries';
import { ContextDataType, useContextGetData, useContextSaveData } from 'appData/FpDataContext';
import { useFpNavigator } from 'appData/useFpNavigator';
import { useResetUttaksplanData } from 'appData/useResetUttaksplanData';
import { useStepConfig } from 'appData/useStepConfig';
import dayjs from 'dayjs';
import { useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { useIntl } from 'react-intl';
import { annenForelderHarNorskFnr } from 'utils/annenForelderUtils';
import { getFamiliehendelsedato, getTermindato } from 'utils/barnUtils';
import {
    andreAugust2022ReglerGjelder,
    getEldsteRegistrerteBarn,
    getErDatoInnenEnDagFraAnnenDato,
} from 'utils/dateUtils';
import { isFarEllerMedmor } from 'utils/isFarEllerMedmor';

import { VStack } from '@navikt/ds-react';

import { ErrorSummaryHookForm, RhfForm, StepButtonsHookForm } from '@navikt/fp-form-hooks';
import {
    Barn,
    FpBarnDto_fpoversikt,
    FpPersonopplysningerDto_fpoversikt,
    Situasjon,
    Søkerrolle,
    isAdoptertBarn,
    isFødtBarn,
    isUfødtBarn,
} from '@navikt/fp-types';
import { SkjemaRotLayout, Spinner, Step } from '@navikt/fp-ui';
import { notEmpty } from '@navikt/fp-validation';

import { BarnetFormValues } from './OmBarnetFormValues';
import { ValgteRegistrerteBarn } from './ValgteRegistrerteBarn';
import { AdopsjonPanel } from './adopsjon/AdopsjonPanel';
import { FødselPanel } from './fødsel/FødselPanel';
import { getOmBarnetInitialValues, mapOmBarnetFormDataToState } from './omBarnetContextFormMapping';

const erDatoInnenforDeSiste12Ukene = (dato: string) => {
    const twelveWeeksAfterBirthday = dayjs(dato).add(12, 'weeks');
    return dayjs(twelveWeeksAfterBirthday).isAfter(dayjs(), 'day');
};

const findBarnetIRegistrerteBarn = (regBarn: FpBarnDto_fpoversikt, barnet: Barn) => {
    if (barnet && !isUfødtBarn(barnet) && barnet.fnr !== undefined && barnet.fnr.length > 0) {
        return barnet.fnr.includes(regBarn.fnr);
    }
    return false;
};

const skalViseTermindato = (
    rolle: Søkerrolle,
    fødselsdato: string | undefined,
    valgteRegistrerteBarn: FpBarnDto_fpoversikt[] | undefined,
    situasjon: Situasjon,
): boolean => {
    if (situasjon === 'adopsjon') {
        return false;
    }

    let eldsteBarnFødselsdato;

    if (valgteRegistrerteBarn !== undefined && valgteRegistrerteBarn.length > 0) {
        const eldsteBarn = getEldsteRegistrerteBarn(valgteRegistrerteBarn);

        eldsteBarnFødselsdato = eldsteBarn.fødselsdato;
    }

    if (!fødselsdato && !eldsteBarnFødselsdato) {
        return false;
    }

    const relevantFødselsdato = eldsteBarnFødselsdato ?? fødselsdato;

    if (isFarEllerMedmor(rolle)) {
        if (andreAugust2022ReglerGjelder(relevantFødselsdato!)) {
            return true;
        }
        return erDatoInnenforDeSiste12Ukene(relevantFødselsdato!);
    }
    return true;
};

type Props = {
    søkerInfo: FpPersonopplysningerDto_fpoversikt;
    søknadGjelderNyttBarn: boolean;
    mellomlagreSøknadOgNaviger: () => Promise<void>;
    avbrytSøknad: () => void;
};

export const OmBarnetSteg = (props: Props) => {
    const annenForelder = useContextGetData(ContextDataType.ANNEN_FORELDER);
    const uttaksplanOptions = useUttaksplanOptions();
    // Uten sjekken gjøres kallet på nytt når barnet lagres ved innsending, og spinneren under
    // avmonterer skjemaet før navigeringen er gjort.
    const terminDatoQuery = useQuery({
        ...uttaksplanOptions,
        enabled: uttaksplanOptions.enabled && !!annenForelder && annenForelderHarNorskFnr(annenForelder),
        select: (uttaksplan) => uttaksplan?.termindato,
    });

    if (terminDatoQuery.isLoading) {
        return <Spinner />;
    }

    return <OmBarnetStegInner {...props} termindato={terminDatoQuery.data} />;
};

const OmBarnetStegInner = ({
    søkerInfo,
    søknadGjelderNyttBarn,
    mellomlagreSøknadOgNaviger,
    avbrytSøknad,
    termindato,
}: Props & { termindato?: string }) => {
    const intl = useIntl();

    const stepConfig = useStepConfig({
        arbeidsforhold: søkerInfo.arbeidsforhold,
        harRegistrertNæring: søkerInfo.selvstendigNæring.length > 0,
    });
    const navigator = useFpNavigator({
        arbeidsforhold: søkerInfo.arbeidsforhold,
        harRegistrertNæring: søkerInfo.selvstendigNæring.length > 0,
        mellomlagreOgNaviger: mellomlagreSøknadOgNaviger,
    });

    const søkersituasjon = notEmpty(useContextGetData(ContextDataType.SØKERSITUASJON));
    const omBarnet = useContextGetData(ContextDataType.OM_BARNET);
    const adopsjonFraPlanlegger = useContextGetData(ContextDataType.ADOPSJON_FRA_PLANLEGGER);

    const oppdaterOmBarnet = useContextSaveData(ContextDataType.OM_BARNET);
    const oppdaterAdopsjonFraPlanlegger = useContextSaveData(ContextDataType.ADOPSJON_FRA_PLANLEGGER);
    const resetUttaksplanData = useResetUttaksplanData();

    const { arbeidsforhold, barn: registrerteBarn } = søkerInfo;

    const erFarEllerMedmor = isFarEllerMedmor(søkersituasjon.rolle);
    const familiehendelsesdato = omBarnet ? getFamiliehendelsedato(omBarnet) : undefined;

    const dødfødteUtenFnrMedSammeFødselsdato =
        omBarnet && isFødtBarn(omBarnet)
            ? registrerteBarn.filter(
                  (barn) =>
                      barn.fnr === undefined && getErDatoInnenEnDagFraAnnenDato(barn.fødselsdato, familiehendelsesdato),
              )
            : [];

    const valgteRegistrerteBarn =
        !søknadGjelderNyttBarn && omBarnet && !isUfødtBarn(omBarnet)
            ? [
                  ...registrerteBarn.filter((b) => findBarnetIRegistrerteBarn(b, omBarnet)),
                  ...dødfødteUtenFnrMedSammeFødselsdato,
              ]
            : undefined;

    const barnSøktOmFørMenIkkeRegistrert =
        !søknadGjelderNyttBarn && (valgteRegistrerteBarn === undefined || valgteRegistrerteBarn.length === 0);

    const onSubmit = (values: BarnetFormValues) => {
        const valgtBarn = søknadGjelderNyttBarn || barnSøktOmFørMenIkkeRegistrert ? undefined : omBarnet;

        const oppdatertBarn = mapOmBarnetFormDataToState(
            values,
            arbeidsforhold,
            søkersituasjon,
            valgtBarn,
            søkersituasjon.situasjon,
            barnSøktOmFørMenIkkeRegistrert,
        );

        const erBarnetEndret =
            omBarnet !== undefined &&
            (isUfødtBarn(omBarnet) !== isUfødtBarn(oppdatertBarn) ||
                isAdoptertBarn(omBarnet) !== isAdoptertBarn(oppdatertBarn) ||
                getFamiliehendelsedato(omBarnet) !== getFamiliehendelsedato(oppdatertBarn) ||
                omBarnet.antallBarn !== oppdatertBarn.antallBarn ||
                (getTermindato(omBarnet) !== undefined && getTermindato(omBarnet) !== getTermindato(oppdatertBarn)));
        const erAdopsjonFraPlanleggerEndret =
            omBarnet === undefined &&
            adopsjonFraPlanlegger !== undefined &&
            (adopsjonFraPlanlegger.adopsjonsdato !== getFamiliehendelsedato(oppdatertBarn) ||
                adopsjonFraPlanlegger.antallBarn !== oppdatertBarn.antallBarn);

        if (erBarnetEndret || erAdopsjonFraPlanleggerEndret) {
            resetUttaksplanData({ nullstillBarnevedlegg: erBarnetEndret });
        }

        oppdaterOmBarnet(oppdatertBarn);
        if (adopsjonFraPlanlegger !== undefined) {
            oppdaterAdopsjonFraPlanlegger(undefined);
        }

        return navigator.goToNextStep();
    };

    const defaultValues = useMemo(
        () =>
            getOmBarnetInitialValues({
                arbeidsforhold,
                søkersituasjon,
                barn: omBarnet,
                termindatoFraVedtak: termindato,
                adopsjonFraPlanlegger,
            }),
        [arbeidsforhold, omBarnet, termindato, adopsjonFraPlanlegger],
    );
    const formMethods = useForm<BarnetFormValues>({
        shouldUnregister: true,
        defaultValues,
    });

    const fødselsdatoer = formMethods.watch('fødselsdatoer');
    const skalInkludereTermindato = skalViseTermindato(
        søkersituasjon.rolle,
        fødselsdatoer && fødselsdatoer.length > 0 ? fødselsdatoer[0]!.dato : undefined,
        valgteRegistrerteBarn,
        søkersituasjon.situasjon,
    );

    return (
        <SkjemaRotLayout pageTitle={intl.formatMessage({ id: 'søknad.pageheading' })}>
            <Step steps={stepConfig} onStepChange={navigator.goToStep}>
                <RhfForm formMethods={formMethods} onSubmit={onSubmit}>
                    <VStack gap="space-40">
                        <ErrorSummaryHookForm />
                        {valgteRegistrerteBarn && valgteRegistrerteBarn.length > 0 && (
                            <ValgteRegistrerteBarn
                                valgteRegistrerteBarn={valgteRegistrerteBarn}
                                skalInkludereTermindato={skalInkludereTermindato}
                                termindatoFraTidligereSøknad={termindato}
                            />
                        )}
                        {søkersituasjon.situasjon === 'fødsel' && (
                            <FødselPanel
                                erFarEllerMedmor={erFarEllerMedmor}
                                søknadGjelderEtNyttBarn={barnSøktOmFørMenIkkeRegistrert || søknadGjelderNyttBarn}
                                søkersituasjon={søkersituasjon}
                                arbeidsforhold={arbeidsforhold}
                            />
                        )}
                        {søkersituasjon.situasjon === 'adopsjon' && (
                            <AdopsjonPanel
                                søknadGjelderEtNyttBarn={barnSøktOmFørMenIkkeRegistrert || søknadGjelderNyttBarn}
                            />
                        )}
                        <StepButtonsHookForm
                            goToPreviousStep={navigator.goToPreviousDefaultStep}
                            onAvsluttOgSlett={avbrytSøknad}
                            onFortsettSenere={navigator.fortsettSøknadSenere}
                        />
                    </VStack>
                </RhfForm>
            </Step>
        </SkjemaRotLayout>
    );
};
