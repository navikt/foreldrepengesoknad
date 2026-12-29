import { ContextDataType, useContextGetData, useContextSaveData } from 'appData/SvpDataContext';
import { SøknadRoute } from 'appData/routes';
import { useStepConfig } from 'appData/useStepConfig';
import { useSvpNavigator } from 'appData/useSvpNavigator';
import { FormattedMessage } from 'react-intl';
import { Navigate } from 'react-router';
import { getRuteVelgArbeidEllerSkjema as getRuteSkjemaEllerVelgArbeid } from 'utils/tilretteleggingUtils';

import { EgenNæringPanel } from '@navikt/fp-steg-egen-naering';
import { NæringDto, SvpPersonopplysningerDto_fpoversikt } from '@navikt/fp-types';
import { SkjemaRotLayout } from '@navikt/fp-ui';
import { notEmpty } from '@navikt/fp-validation';

type Props = {
    mellomlagreSøknadOgNaviger: () => Promise<void>;
    avbrytSøknad: () => void;
    søkerInfo: SvpPersonopplysningerDto_fpoversikt;
};

export const EgenNæringSteg = ({ mellomlagreSøknadOgNaviger, avbrytSøknad, søkerInfo }: Props) => {
    const { arbeidsforhold, selvstendigNæring: registrerteNæringer } = søkerInfo;

    const egenNæring = useContextGetData(ContextDataType.EGEN_NÆRING);
    const lagretArbeidsforholdOgInntekt = useContextGetData(ContextDataType.ARBEIDSFORHOLD_OG_INNTEKT);
    const lagretBarnet = useContextGetData(ContextDataType.OM_BARNET);

    const oppdaterEgenNæring = useContextSaveData(ContextDataType.EGEN_NÆRING);

    const harRegistrertNæring = registrerteNæringer.length > 0;
    const stepConfig = useStepConfig({ arbeidsforhold, harRegistrertNæring });
    const navigator = useSvpNavigator({
        mellomlagreOgNaviger: mellomlagreSøknadOgNaviger,
        arbeidsforhold,
        harRegistrertNæring,
    });

    if (stepConfig.every((step) => !step.isSelected)) {
        return <Navigate to={SøknadRoute.ARBEIDSFORHOLD_OG_INNTEKT} replace />;
    }

    const arbeidsforholdOgInntekt = notEmpty(lagretArbeidsforholdOgInntekt);
    const barnet = notEmpty(lagretBarnet);

    const onSubmit = (values: NæringDto) => {
        oppdaterEgenNæring({
            ...values,
            organisasjonsnummer: values.organisasjonsnummer === '' ? undefined : values.organisasjonsnummer,
        });

        const nextRoute = getRuteSkjemaEllerVelgArbeid(barnet.termindato, arbeidsforhold, arbeidsforholdOgInntekt);
        return navigator.goToStep(nextRoute);
    };

    return (
        <SkjemaRotLayout pageTitle={<FormattedMessage id="søknad.pageheading" />}>
            <EgenNæringPanel
                egenNæring={egenNæring}
                registrerteNæringer={registrerteNæringer}
                saveOnNext={onSubmit}
                onAvsluttOgSlett={avbrytSøknad}
                onFortsettSenere={navigator.fortsettSøknadSenere}
                goToPreviousStep={navigator.goToPreviousDefaultStep}
                stepConfig={stepConfig}
                appOrigin="svangerskapspengesoknad"
                onStepChange={navigator.goToStep}
            />
        </SkjemaRotLayout>
    );
};
