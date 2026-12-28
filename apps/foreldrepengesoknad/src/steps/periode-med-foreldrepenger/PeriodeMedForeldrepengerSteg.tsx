import { useQuery } from '@tanstack/react-query';
import { useStønadsKontoerOptions, useUttaksplanOptions } from 'api/queries';
import { ContextDataType, useContextGetData } from 'appData/FpDataContext';
import { useFpNavigator } from 'appData/useFpNavigator';
import { useStepConfig } from 'appData/useStepConfig';
import { useIntl } from 'react-intl';
import { isAnnenForelderOppgitt } from 'types/AnnenForelder';
import { finnAnnenPartsPlan, finnAnnenPartsVedtak } from 'utils/annenForelderUtils';
import { getKjønnFromFnr } from 'utils/personUtils';

import { EksternArbeidsforholdDto_fpoversikt } from '@navikt/fp-types';
import { SkjemaRotLayout, Spinner, Step } from '@navikt/fp-ui';
import { notEmpty } from '@navikt/fp-validation';

import { DekningsgradForm } from './DekningsgradForm';
import { DekningsgradValgtAvAnnenPartPanel } from './DekningsgradValgtAvAnnenPartPanel';

type Props = {
    arbeidsforhold: EksternArbeidsforholdDto_fpoversikt[];
    harRegistrertNæring: boolean;
    mellomlagreSøknadOgNaviger: () => Promise<void>;
    avbrytSøknad: () => void;
};

export const PeriodeMedForeldrepengerSteg = ({
    arbeidsforhold,
    harRegistrertNæring,
    mellomlagreSøknadOgNaviger,
    avbrytSøknad,
}: Props) => {
    const intl = useIntl();
    const stepConfig = useStepConfig({ arbeidsforhold, harRegistrertNæring });
    const navigator = useFpNavigator({
        arbeidsforhold,
        harRegistrertNæring,
        mellomlagreOgNaviger: mellomlagreSøknadOgNaviger,
    });

    const annenForelder = notEmpty(useContextGetData(ContextDataType.ANNEN_FORELDER));
    const barn = notEmpty(useContextGetData(ContextDataType.OM_BARNET));
    const søkersituasjon = notEmpty(useContextGetData(ContextDataType.SØKERSITUASJON));

    const uttaksplan = useQuery(useUttaksplanOptions()).data;
    const annenPartsVedtak = uttaksplan ? finnAnnenPartsVedtak(uttaksplan) : undefined;
    const annenPartsPlan = uttaksplan ? finnAnnenPartsPlan(uttaksplan) : undefined;

    const kontoerOptions = useStønadsKontoerOptions();
    const tilgjengeligeStønadskvoterQuery = useQuery(kontoerOptions);

    if (tilgjengeligeStønadskvoterQuery.isPending) {
        return <Spinner />;
    }

    const visAnnenPartsValg = annenPartsVedtak !== undefined;

    return (
        <SkjemaRotLayout pageTitle={intl.formatMessage({ id: 'søknad.pageheading' })}>
            <Step steps={stepConfig} onStepChange={navigator.goToStep}>
                {tilgjengeligeStønadskvoterQuery.data && (
                    <>
                        {visAnnenPartsValg && isAnnenForelderOppgitt(annenForelder) && (
                            <DekningsgradValgtAvAnnenPartPanel
                                onAvsluttOgSlett={avbrytSøknad}
                                onFortsettSenere={navigator.fortsettSøknadSenere}
                                goToPreviousDefaultStep={navigator.goToPreviousDefaultStep}
                                goToNextDefaultStep={navigator.goToNextStep}
                                fornavnAnnenForelder={annenForelder.fornavn}
                                kjønnAnnenForelder={getKjønnFromFnr(annenForelder)}
                                dekningsgrad={annenPartsVedtak.dekningsgrad === 'HUNDRE' ? '100' : '80'}
                                valgtStønadskvote={
                                    tilgjengeligeStønadskvoterQuery.data[
                                        annenPartsVedtak.dekningsgrad === 'HUNDRE' ? '100' : '80'
                                    ]
                                }
                            />
                        )}
                        {!visAnnenPartsValg && (
                            <DekningsgradForm
                                goToPreviousDefaultStep={navigator.goToPreviousDefaultStep}
                                goToNextDefaultStep={navigator.goToNextStep}
                                onAvsluttOgSlett={avbrytSøknad}
                                onFortsettSenere={navigator.fortsettSøknadSenere}
                                barn={barn}
                                søkersituasjon={søkersituasjon}
                                stønadskvote100={tilgjengeligeStønadskvoterQuery.data['100']}
                                stønadskvote80={tilgjengeligeStønadskvoterQuery.data['80']}
                                annenPartsDekningsgrad={
                                    annenPartsPlan
                                        ? annenPartsPlan.dekningsgrad === 'HUNDRE'
                                            ? '100'
                                            : '80'
                                        : undefined
                                }
                            />
                        )}
                    </>
                )}
            </Step>
        </SkjemaRotLayout>
    );
};
