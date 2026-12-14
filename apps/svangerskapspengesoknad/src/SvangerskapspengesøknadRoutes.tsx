import { ContextDataType } from 'appData/SvpDataContext';
import { SøknadRoute, TILRETTELEGGING_PARAM } from 'appData/routes';
import { useAvbrytSøknad } from 'appData/useAvbrytSøknad';
import { SvpMellomlagretData, useMellomlagreSøknad } from 'appData/useMellomlagreSøknad';
import { useSendSøknad } from 'appData/useSendSøknad';
import { useStepConfig } from 'appData/useStepConfig';
import { ReactNode, useEffect, useState } from 'react';
import { FormattedMessage } from 'react-intl';
import { Navigate, Route, Routes, useNavigate } from 'react-router';

import { LocalAlert, VStack } from '@navikt/ds-react';

import { EksternArbeidsforholdDto_fpoversikt, SvpPersonopplysningerDto_fpoversikt } from '@navikt/fp-types';
import { ErrorPage } from '@navikt/fp-ui';

import { Forside } from './pages/forside/Forside';
import { KvitteringPage } from './pages/kvittering/KvitteringPage';
import { ArbeidIUtlandetSteg } from './steps/arbeid-i-utlandet/ArbeidIUtlandetSteg';
import { ArbeidsforholdOgInntektSteg } from './steps/arbeidsforhold-og-inntekt/ArbeidsforholdOgInntektSteg';
import { BarnetSteg } from './steps/barnet/BarnetSteg';
import { EgenNæringSteg } from './steps/egen-næring/EgenNæringSteg';
import { FerieSteg } from './steps/ferie/FerieSteg';
import { FrilansSteg } from './steps/frilans/FrilansSteg';
import { OppsummeringSteg } from './steps/oppsummering/OppsummeringSteg';
import { PerioderSteg } from './steps/perioder/PerioderSteg';
import { SkjemaSteg } from './steps/skjema/SkjemaSteg';
import { TilretteleggingSteg } from './steps/tilrettelegging/TilretteleggingSteg';
import { SenereUtenlandsoppholdSteg } from './steps/utenlandsopphold-senere/SenereUtenlandsoppholdSteg';
import { TidligereUtenlandsoppholdSteg } from './steps/utenlandsopphold-tidligere/TidligereUtenlandsoppholdSteg';
import { UtenlandsoppholdSteg } from './steps/utenlandsopphold/UtenlandsoppholdSteg';
import { VelgArbeidSteg } from './steps/velg-arbeidsforhold/VelgArbeidSteg';

// Stabil ref-callback: fokus settes bare når feilmeldingen monteres. key gir ny montering ved hver nye feil.
const fokuser = (element: HTMLDivElement | null) => element?.focus();

export const ApiErrorHandler = ({ error }: { error: Error }) => {
    return (
        <ErrorPage
            appName="svangerskapspengesoknad"
            errorMessage={error.message}
            retryCallback={() => location.reload()}
        />
    );
};

const GyldigTilretteleggingRute = ({
    arbeidsforhold,
    harRegistrertNæring,
    children,
}: {
    arbeidsforhold: EksternArbeidsforholdDto_fpoversikt[];
    harRegistrertNæring: boolean;
    children: ReactNode;
}) => {
    const stepConfig = useStepConfig({ arbeidsforhold, harRegistrertNæring });
    if (stepConfig.every((step) => !step.isSelected)) {
        return <Navigate to={SøknadRoute.ARBEIDSFORHOLD_OG_INNTEKT} replace />;
    }
    return children;
};

const renderSøknadRoutes = (
    harGodkjentVilkår: boolean,
    søkerInfo: SvpPersonopplysningerDto_fpoversikt,
    mellomlagreSøknadOgNaviger: () => Promise<void>,
    avbrytSøknad: () => void,
    sendSøknad: () => Promise<void>,
) => {
    if (!harGodkjentVilkår) {
        return <Route path="*" element={<Navigate to={SøknadRoute.FORSIDE} />} />;
    }

    const harRegistrertNæring = søkerInfo.selvstendigNæring.length > 0;

    return (
        <>
            <Route
                path={SøknadRoute.BARNET}
                element={
                    <BarnetSteg
                        arbeidsforhold={søkerInfo.arbeidsforhold}
                        harRegistrertNæring={harRegistrertNæring}
                        mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
                        avbrytSøknad={avbrytSøknad}
                    />
                }
            />
            <Route
                path={SøknadRoute.UTENLANDSOPPHOLD}
                element={
                    <UtenlandsoppholdSteg
                        arbeidsforhold={søkerInfo.arbeidsforhold}
                        harRegistrertNæring={harRegistrertNæring}
                        mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
                        avbrytSøknad={avbrytSøknad}
                    />
                }
            />
            <Route
                path={SøknadRoute.HAR_BODD_I_UTLANDET}
                element={
                    <TidligereUtenlandsoppholdSteg
                        arbeidsforhold={søkerInfo.arbeidsforhold}
                        harRegistrertNæring={harRegistrertNæring}
                        mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
                        avbrytSøknad={avbrytSøknad}
                    />
                }
            />
            <Route
                path={SøknadRoute.SKAL_BO_I_UTLANDET}
                element={
                    <SenereUtenlandsoppholdSteg
                        arbeidsforhold={søkerInfo.arbeidsforhold}
                        harRegistrertNæring={harRegistrertNæring}
                        mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
                        avbrytSøknad={avbrytSøknad}
                    />
                }
            />
            <Route
                path={SøknadRoute.ARBEIDSFORHOLD_OG_INNTEKT}
                element={
                    <ArbeidsforholdOgInntektSteg
                        søkerInfo={søkerInfo}
                        mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
                        avbrytSøknad={avbrytSøknad}
                    />
                }
            />
            <Route
                path={SøknadRoute.FRILANS}
                element={
                    <FrilansSteg
                        søkerInfo={søkerInfo}
                        mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
                        avbrytSøknad={avbrytSøknad}
                    />
                }
            />
            <Route
                path={SøknadRoute.NÆRING}
                element={
                    <EgenNæringSteg
                        søkerInfo={søkerInfo}
                        mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
                        avbrytSøknad={avbrytSøknad}
                    />
                }
            />
            <Route
                path={SøknadRoute.ARBEID_I_UTLANDET}
                element={
                    <ArbeidIUtlandetSteg
                        arbeidsforhold={søkerInfo.arbeidsforhold}
                        harRegistrertNæring={harRegistrertNæring}
                        mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
                        avbrytSøknad={avbrytSøknad}
                    />
                }
            />
            <Route
                path={SøknadRoute.VELG_ARBEID}
                element={
                    <VelgArbeidSteg
                        arbeidsforhold={søkerInfo.arbeidsforhold}
                        harRegistrertNæring={harRegistrertNæring}
                        mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
                        avbrytSøknad={avbrytSøknad}
                    />
                }
            />
            <Route
                path={`${SøknadRoute.SKJEMA}/${TILRETTELEGGING_PARAM}`}
                element={
                    <GyldigTilretteleggingRute
                        arbeidsforhold={søkerInfo.arbeidsforhold}
                        harRegistrertNæring={harRegistrertNæring}
                    >
                        <SkjemaSteg
                            arbeidsforhold={søkerInfo.arbeidsforhold}
                            harRegistrertNæring={harRegistrertNæring}
                            mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
                            avbrytSøknad={avbrytSøknad}
                        />
                    </GyldigTilretteleggingRute>
                }
            />
            <Route
                path={`${SøknadRoute.TILRETTELEGGING}/${TILRETTELEGGING_PARAM}`}
                element={
                    <GyldigTilretteleggingRute
                        arbeidsforhold={søkerInfo.arbeidsforhold}
                        harRegistrertNæring={harRegistrertNæring}
                    >
                        <TilretteleggingSteg
                            arbeidsforhold={søkerInfo.arbeidsforhold}
                            harRegistrertNæring={harRegistrertNæring}
                            mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
                            avbrytSøknad={avbrytSøknad}
                        />
                    </GyldigTilretteleggingRute>
                }
            />
            <Route
                path={`${SøknadRoute.PERIODER}/${TILRETTELEGGING_PARAM}`}
                element={
                    <GyldigTilretteleggingRute
                        arbeidsforhold={søkerInfo.arbeidsforhold}
                        harRegistrertNæring={harRegistrertNæring}
                    >
                        <PerioderSteg
                            arbeidsforhold={søkerInfo.arbeidsforhold}
                            harRegistrertNæring={harRegistrertNæring}
                            mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
                            avbrytSøknad={avbrytSøknad}
                        />
                    </GyldigTilretteleggingRute>
                }
            />
            <Route
                path={`${SøknadRoute.FERIE}/${TILRETTELEGGING_PARAM}`}
                element={
                    <GyldigTilretteleggingRute
                        arbeidsforhold={søkerInfo.arbeidsforhold}
                        harRegistrertNæring={harRegistrertNæring}
                    >
                        <FerieSteg
                            arbeidsforhold={søkerInfo.arbeidsforhold}
                            harRegistrertNæring={harRegistrertNæring}
                            mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
                            avbrytSøknad={avbrytSøknad}
                        />
                    </GyldigTilretteleggingRute>
                }
            />
            <Route
                path={SøknadRoute.OPPSUMMERING}
                element={
                    <OppsummeringSteg
                        søkerInfo={søkerInfo}
                        mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
                        avbrytSøknad={avbrytSøknad}
                        sendSøknad={sendSøknad}
                    />
                }
            />
            <Route path={SøknadRoute.KVITTERING} element={<KvitteringPage />} />
        </>
    );
};

interface Props {
    søkerInfo: SvpPersonopplysningerDto_fpoversikt;
    mellomlagretData?: SvpMellomlagretData;
}

export const SvangerskapspengesøknadRoutes = ({ søkerInfo, mellomlagretData }: Props) => {
    const navigate = useNavigate();

    const [harGodkjentVilkår, setHarGodkjentVilkår] = useState(false);

    const { sendSøknad, errorSendSøknad } = useSendSøknad(søkerInfo);
    const { mellomlagreOgNaviger, antallLagringsfeil, nullstillLagringFeilet } = useMellomlagreSøknad(
        søkerInfo,
        setHarGodkjentVilkår,
    );
    const avbrytOgSlettSøknad = useAvbrytSøknad(setHarGodkjentVilkår);
    const avbrytSøknad = () => {
        nullstillLagringFeilet();
        avbrytOgSlettSøknad();
    };

    useEffect(() => {
        const appRoute = mellomlagretData?.[ContextDataType.APP_ROUTE];
        if (!appRoute) {
            return;
        }

        // eslint-disable-next-line @eslint-react/set-state-in-effect -- OK, kun kjørt ved endringa av ekstern data
        setHarGodkjentVilkår(true);
        void navigate(appRoute);
    }, [mellomlagretData]);

    if (errorSendSøknad) {
        return <ApiErrorHandler error={errorSendSøknad} />;
    }

    return (
        <VStack gap="space-16">
            {antallLagringsfeil > 0 && (
                <VStack align="center" paddingBlock="space-16" paddingInline="space-16">
                    <VStack maxWidth="600px" width="100%">
                        <LocalAlert key={antallLagringsfeil} status="error" ref={fokuser} tabIndex={-1}>
                            <LocalAlert.Header>
                                <LocalAlert.Title>
                                    <FormattedMessage id="Mellomlagring.FeiletVedFortsettSenere.Tittel" />
                                </LocalAlert.Title>
                                <LocalAlert.CloseButton onClick={nullstillLagringFeilet} />
                            </LocalAlert.Header>
                            <LocalAlert.Content>
                                <FormattedMessage id="Mellomlagring.FeiletVedFortsettSenere" />
                            </LocalAlert.Content>
                        </LocalAlert>
                    </VStack>
                </VStack>
            )}
            <Routes>
                <Route
                    path={SøknadRoute.FORSIDE}
                    element={
                        <Forside
                            mellomlagreSøknadOgNaviger={mellomlagreOgNaviger}
                            setHarGodkjentVilkår={setHarGodkjentVilkår}
                            harGodkjentVilkår={harGodkjentVilkår}
                        />
                    }
                />

                {renderSøknadRoutes(harGodkjentVilkår, søkerInfo, mellomlagreOgNaviger, avbrytSøknad, sendSøknad)}
            </Routes>
        </VStack>
    );
};
