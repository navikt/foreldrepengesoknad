import { ContextDataType, useContextGetData, useContextSaveData } from 'appData/FpDataContext';
import { SøknadRoutes } from 'appData/routes';
import { useFpNavigator } from 'appData/useFpNavigator';
import { useStepConfig } from 'appData/useStepConfig';
import { FormattedMessage } from 'react-intl';
import { Navigate } from 'react-router';

import { TidligereUtenlandsoppholdPanel } from '@navikt/fp-steg-utenlandsopphold';
import { EksternArbeidsforholdDto_fpoversikt, UtenlandsoppholdPeriode } from '@navikt/fp-types';
import { SkjemaRotLayout } from '@navikt/fp-ui';
import { notEmpty } from '@navikt/fp-validation';

type Props = {
    arbeidsforhold: EksternArbeidsforholdDto_fpoversikt[];
    harRegistrertNæring: boolean;
    mellomlagreSøknadOgNaviger: () => Promise<void>;
    avbrytSøknad: () => void;
};

export const TidligereUtenlandsoppholdSteg = ({
    arbeidsforhold,
    harRegistrertNæring,
    mellomlagreSøknadOgNaviger,
    avbrytSøknad,
}: Props) => {
    const stepConfig = useStepConfig({ arbeidsforhold, harRegistrertNæring });
    const navigator = useFpNavigator({
        arbeidsforhold,
        harRegistrertNæring,
        mellomlagreOgNaviger: mellomlagreSøknadOgNaviger,
    });

    const lagretUtenlandsopphold = useContextGetData(ContextDataType.UTENLANDSOPPHOLD);
    const tidligereUtenlandsopphold = useContextGetData(ContextDataType.UTENLANDSOPPHOLD_TIDLIGERE);
    const oppdaterTidligereUtenlandsopphold = useContextSaveData(ContextDataType.UTENLANDSOPPHOLD_TIDLIGERE);

    if (stepConfig.every((step) => step.id !== SøknadRoutes.TIDLIGERE_UTENLANDSOPPHOLD)) {
        return <Navigate to={SøknadRoutes.UTENLANDSOPPHOLD} replace />;
    }

    const utenlandsopphold = notEmpty(lagretUtenlandsopphold);

    const save = (values: UtenlandsoppholdPeriode[]) => {
        oppdaterTidligereUtenlandsopphold(values);

        const nesteSide = utenlandsopphold.skalBoUtenforNorgeNeste12Mnd
            ? SøknadRoutes.SENERE_UTENLANDSOPPHOLD
            : SøknadRoutes.ARBEID_OG_INNTEKT;
        return navigator.goToStep(nesteSide);
    };

    return (
        <SkjemaRotLayout pageTitle={<FormattedMessage id="søknad.pageheading" />}>
            <TidligereUtenlandsoppholdPanel
                tidligereUtenlandsopphold={tidligereUtenlandsopphold ?? []}
                saveOnNext={save}
                onAvsluttOgSlett={avbrytSøknad}
                onFortsettSenere={navigator.fortsettSøknadSenere}
                goToPreviousStep={navigator.goToPreviousDefaultStep}
                stepConfig={stepConfig}
                onStepChange={navigator.goToStep}
            />
        </SkjemaRotLayout>
    );
};
