import { getAnalyticsInstance } from '@navikt/nav-dekoratoren-moduler';
import { useQuery } from '@tanstack/react-query';
import { ContextDataType, PlanleggerDataContext, useContextGetData } from 'appData/PlanleggerDataContext';
import { API_URLS } from 'appData/queries';
import ky from 'ky';
import { useEffect, useMemo, useState } from 'react';
import { useIntl } from 'react-intl';
import { Navigate, useLocation, useNavigate } from 'react-router';
import { Arbeidssituasjon, Arbeidsstatus } from 'types/Arbeidssituasjon';
import { HvemPlanlegger, HvemPlanleggerType } from 'types/HvemPlanlegger';
import { erBarnetAdoptert, erBarnetFødt, erBarnetUFødt } from 'utils/barnetUtils';
import { HvemHarRett, harMorRett, utledHvemSomHarRett } from 'utils/hvemHarRettUtils';
import { harNavnIPlanleggerdata, lagPlanleggerdataTilUrl, lesPlanleggerdataFraUrl } from 'utils/planleggerdataUtils';

import { DEFAULT_SATSER } from '@navikt/fp-constants';
import { KontoBeregningResultatDto, OmBarnetPlanlegger } from '@navikt/fp-types';
import { SidetittelProvider, SimpleErrorPage } from '@navikt/fp-ui';

import { PlanleggerRouter } from './PlanleggerRouter';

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

const getStønadskvoter = ({
    omBarnet,
    arbeidssituasjon,
    hvemPlanlegger,
}: {
    omBarnet?: OmBarnetPlanlegger;
    arbeidssituasjon?: Arbeidssituasjon;
    hvemPlanlegger?: HvemPlanlegger;
}) => {
    const hvemHarRett = arbeidssituasjon ? utledHvemSomHarRett(arbeidssituasjon) : undefined;

    const params = {
        rettighetstype:
            hvemPlanlegger && hvemHarRett && omBarnet
                ? finnRettighetstype(hvemPlanlegger, hvemHarRett, omBarnet)
                : undefined,
        brukerrolle: hvemPlanlegger && hvemHarRett ? finnBrukerRolle(hvemPlanlegger, hvemHarRett) : undefined,
        antallBarn: omBarnet?.antallBarn,
        fødselsdato: omBarnet && erBarnetFødt(omBarnet) ? omBarnet.fødselsdato : undefined,
        termindato: omBarnet && erBarnetUFødt(omBarnet) ? omBarnet.termindato : undefined,
        omsorgsovertakelseDato: omBarnet && erBarnetAdoptert(omBarnet) ? omBarnet.overtakelsesdato : undefined,
        morHarUføretrygd: arbeidssituasjon?.status === Arbeidsstatus.UFØR,
    };

    return ky.post(API_URLS.konto, { json: params }).json<KontoBeregningResultatDto>();
};

const harGyldigDato = (omBarnet?: OmBarnetPlanlegger): boolean =>
    !!omBarnet &&
    ((erBarnetFødt(omBarnet) && !!omBarnet.fødselsdato) ||
        (erBarnetUFødt(omBarnet) && !!omBarnet.termindato) ||
        (erBarnetAdoptert(omBarnet) && !!omBarnet.overtakelsesdato));

export const PlanleggerDataFetcher = () => {
    const omBarnet = useContextGetData(ContextDataType.OM_BARNET);
    const arbeidssituasjon = useContextGetData(ContextDataType.ARBEIDSSITUASJON);
    const hvemPlanlegger = useContextGetData(ContextDataType.HVEM_PLANLEGGER);

    const hvemHarRett = arbeidssituasjon ? utledHvemSomHarRett(arbeidssituasjon) : undefined;

    const stønadskvoterData = useQuery({
        queryKey: ['KVOTER', omBarnet, arbeidssituasjon, hvemPlanlegger],
        queryFn: () => getStønadskvoter({ omBarnet, arbeidssituasjon, hvemPlanlegger }),
        enabled: hvemHarRett !== undefined && hvemHarRett !== 'ingenHarRett' && harGyldigDato(omBarnet),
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
    const [fraLenke] = useState(() => data !== undefined && Object.keys(data).length > 0);

    useEffect(() => {
        if (import.meta.env.MODE === 'production') {
            void getAnalyticsInstance('planlegger')
                .custom('planlegger åpnet', { fraLenke, seksjon: 'ytelse' })
                .catch(() => {});
        }
    }, [fraLenke]);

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
