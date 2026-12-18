import { skipToken, useQuery } from '@tanstack/react-query';
import { ContextDataType, PlanleggerDataContext, useContextGetData } from 'appData/PlanleggerDataContext';
import { useEffect, useMemo } from 'react';
import { useIntl } from 'react-intl';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { Arbeidssituasjon, Arbeidsstatus } from 'types/Arbeidssituasjon';
import { HvemPlanlegger, HvemPlanleggerType } from 'types/HvemPlanlegger';
import { erBarnetAdoptert, erBarnetFødt, erBarnetUFødt } from 'utils/barnetUtils';
import { HvemHarRett, harMorRett, utledHvemSomHarRett } from 'utils/hvemHarRettUtils';
import { harNavnIPlanleggerdata, lagPlanleggerdataTilUrl, lesPlanleggerdataFraUrl } from 'utils/planleggerdataUtils';

import { DEFAULT_SATSER } from '@navikt/fp-constants';
import { KontoBeregningGrunnlagDto, KontoBeregningResultatDto, OmBarnetPlanlegger } from '@navikt/fp-types';
import { SidetittelProvider, SimpleErrorPage } from '@navikt/fp-ui';

import { PlanleggerRouter } from './PlanleggerRouter';
import { planleggerApi } from './api/planleggerApi';

const finnBrukerRolle = (hvemPlanlegger: HvemPlanlegger, hvemHarRett: HvemHarRett) => {
    return harMorRett(hvemHarRett, hvemPlanlegger) ? 'MOR' : 'FAR';
};

const finnRettighetstype = (hvemPlanlegger: HvemPlanlegger, hvemHarRett: HvemHarRett, omBarnet: OmBarnetPlanlegger) => {
    if (hvemPlanlegger.type === HvemPlanleggerType.MOR || hvemPlanlegger.type === HvemPlanleggerType.FAR) {
        return 'ALENEOMSORG';
    }

    if (hvemPlanlegger.type === HvemPlanleggerType.FAR_OG_FAR && !erBarnetAdoptert(omBarnet)) {
        return 'ALENEOMSORG';
    }

    if (hvemHarRett === 'beggeHarRett') {
        return 'BEGGE_RETT';
    }

    return 'BARE_SØKER_RETT';
};

const harGyldigDato = (omBarnet?: OmBarnetPlanlegger): boolean =>
    !!omBarnet &&
    ((erBarnetFødt(omBarnet) && !!omBarnet.fødselsdato) ||
        (erBarnetUFødt(omBarnet) && !!omBarnet.termindato) ||
        (erBarnetAdoptert(omBarnet) && !!omBarnet.overtakelsesdato));

const lagKontoBeregningGrunnlag = ({
    omBarnet,
    arbeidssituasjon,
    hvemPlanlegger,
}: {
    omBarnet?: OmBarnetPlanlegger;
    arbeidssituasjon?: Arbeidssituasjon;
    hvemPlanlegger?: HvemPlanlegger;
}): KontoBeregningGrunnlagDto | undefined => {
    const hvemHarRett = arbeidssituasjon ? utledHvemSomHarRett(arbeidssituasjon) : undefined;

    if (!omBarnet || !hvemPlanlegger || !hvemHarRett || hvemHarRett === 'ingenHarRett' || !harGyldigDato(omBarnet)) {
        return undefined;
    }

    return {
        rettighetstype: finnRettighetstype(hvemPlanlegger, hvemHarRett, omBarnet),
        brukerrolle: finnBrukerRolle(hvemPlanlegger, hvemHarRett),
        antallBarn: Number(omBarnet.antallBarn),
        fødselsdato: erBarnetFødt(omBarnet) ? omBarnet.fødselsdato : undefined,
        termindato: erBarnetUFødt(omBarnet) ? omBarnet.termindato : undefined,
        omsorgsovertakelseDato: erBarnetAdoptert(omBarnet) ? omBarnet.overtakelsesdato : undefined,
        morHarUføretrygd: arbeidssituasjon?.status === Arbeidsstatus.UFØR,
    };
};

export const PlanleggerDataFetcher = () => {
    const omBarnet = useContextGetData(ContextDataType.OM_BARNET);
    const arbeidssituasjon = useContextGetData(ContextDataType.ARBEIDSSITUASJON);
    const hvemPlanlegger = useContextGetData(ContextDataType.HVEM_PLANLEGGER);

    const kontoBeregningGrunnlag = lagKontoBeregningGrunnlag({ omBarnet, arbeidssituasjon, hvemPlanlegger });

    const stønadskvoterData = useQuery({
        queryKey: ['KVOTER', omBarnet, arbeidssituasjon, hvemPlanlegger],
        queryFn: kontoBeregningGrunnlag ? () => planleggerApi.post('konto', kontoBeregningGrunnlag).json() : skipToken,
        select: (data: KontoBeregningResultatDto): KontoBeregningResultatDto => {
            // TODO (TOR) Dette bør ligga i backend. Verkar pussig å henta kontoar for far-og-far, og så modifisera det her

            // Fix for å ikke vise "Foreldrepenger uten aktivitetskrav"
            // Hvis ikke far-og-far, returner uendret
            if (hvemPlanlegger?.type !== HvemPlanleggerType.FAR_OG_FAR) {
                return data;
            }
            // Lag en dyp kopi for å unngå å modifisere original data
            const modifiserteData = structuredClone(data);
            // Liste over dekningsgrader vi skal prosessere
            const dekningsgrader = ['80', '100'] as const;
            // Bearbeide hver dekningsgrad
            for (const dekningsgrad of dekningsgrader) {
                const stønadskonto = modifiserteData[dekningsgrad];
                if (!stønadskonto?.kontoer.some((k) => k.konto === 'FORELDREPENGER')) {
                    continue;
                }
                // Summer antall dager i alle kontoer
                const totalDager = stønadskonto.kontoer.reduce((sum, konto) => sum + konto.dager, 0);
                // Filtrer og lag 'AKTIVITETSFRI_KVOTE' -kontoen
                stønadskonto.kontoer = stønadskonto.kontoer
                    .filter((konto) => konto.konto === 'FORELDREPENGER')
                    .map(() => ({ konto: 'AKTIVITETSFRI_KVOTE', dager: totalDager }));
            }
            return modifiserteData;
        },
    });

    if (stønadskvoterData.error) {
        return <SimpleErrorPage retryCallback={() => location.reload()} />;
    }

    return <PlanleggerRouter stønadskvoter={stønadskvoterData.data} satser={DEFAULT_SATSER} />;
};

export const PlanleggerDataInit = () => {
    const intl = useIntl();

    return (
        <SidetittelProvider appTittel={intl.formatMessage({ id: 'PlanleggerStepPage.Tittel' })}>
            <PlanleggerDataInitContent />
        </SidetittelProvider>
    );
};

const PlanleggerDataInitContent = () => {
    const locations = useLocation();
    const intl = useIntl();

    const dataParam = new URLSearchParams(locations.search).get('data');
    const { data, lenkeErUgyldig } = useMemo(() => lesPlanleggerdataFraUrl(dataParam), [dataParam]);

    const navigate = useNavigate();
    useEffect(() => {
        if (data && harNavnIPlanleggerdata(data)) {
            void navigate(`${locations.pathname}?data=${lagPlanleggerdataTilUrl(data)}`, { replace: true });
        }
    }, [data]);

    useEffect(() => {
        const isSupportedLocale = intl.locale === 'nb' || intl.locale === 'nn';

        if (isSupportedLocale && locations.pathname.includes('oppsummering')) {
            globalThis.skyra?.reload?.();
        }
    }, [locations.pathname, intl.locale]);

    if (lenkeErUgyldig) {
        return <Navigate to="/" replace state={{ ugyldigLenke: true }} />;
    }

    if (!dataParam && locations.pathname !== '/') {
        return <Navigate to="/" replace />;
    }

    return (
        <PlanleggerDataContext initialState={data}>
            <PlanleggerDataFetcher />
        </PlanleggerDataContext>
    );
};
