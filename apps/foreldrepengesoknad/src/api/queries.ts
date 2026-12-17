import { queryOptions, skipToken, useQuery } from '@tanstack/react-query';
import { fpApi } from 'api/fpApi';
import { getStønadskvoteParams } from 'api/getStønadskvoteParams';
import { ContextDataType, useContextGetData } from 'appData/FpDataContext';
import { type ResponsePromise } from 'ky';
import { getUttaksplanParam } from 'utils/annenForelderUtils';
import { fjernAnnetGraderingsaktivitet, fjernAnnetGraderingsaktivitetFraMellomlagring } from 'utils/mellomlagringUtils';

import {
    FellesUttaksplanRequest_fpoversikt,
    ForsendelseStatus,
    KontoBeregningGrunnlagDto,
    MorArbeidRequest_fpoversikt,
} from '@navikt/fp-types';
import { notEmpty } from '@navikt/fp-validation';

/**
Backend returnerer null for Optional.orElse(null), som JAX-RS oversetter til 204 No Content
*/
const jsonEllerNull = async <T>(responsePromise: ResponsePromise<T>) => {
    const response = await responsePromise;
    return response.status === 204 ? null : response.json();
};

export const statusOptions = () =>
    queryOptions({
        queryKey: ['STATUS'],
        queryFn: async () => {
            const status = await fpApi.get('status').json();
            if (status.saksnummer !== undefined) {
                const erOppdatert = await fpApi.get('erOppdatert').json();
                if (erOppdatert) {
                    return status;
                }
                return { status: 'PENDING' } satisfies ForsendelseStatus;
            }

            return status;
        },
        staleTime: Infinity,
        refetchOnWindowFocus: 'always',
    });

export const sakerOptions = () =>
    queryOptions({
        queryKey: ['SAKER'],
        queryFn: () => fpApi.get('saker').json(),
        staleTime: Infinity,
        refetchOnWindowFocus: 'always',
    });

export const søkerinfoOptions = () =>
    queryOptions({
        queryKey: ['SØKERINFO'],
        queryFn: () => fpApi.get('søkerInfo', { timeout: 30_000 }).json(),
        staleTime: Infinity,
        refetchOnWindowFocus: 'always',
    });

// Konverteringa ligg i queryFn (ikkje select), slik at ho òg gjeld for queryClient.fetchQuery.
const hentMellomlagretData = async () => {
    const data = await jsonEllerNull(fpApi.get('mellomlagring'));
    return data ? fjernAnnetGraderingsaktivitetFraMellomlagring(data) : null;
};

export const mellomlagretInfoOptions = () =>
    queryOptions({
        queryKey: ['MELLOMLAGRET_INFO'],
        queryFn: hentMellomlagretData,
        select: (data) => data ?? undefined,
        staleTime: Infinity,
        refetchOnWindowFocus: 'always',
    });

const tilgjengeligeStønadskvoterOptions = (data: KontoBeregningGrunnlagDto) =>
    queryOptions({
        queryKey: ['TILGJENGELIGE_STONADSKVOTER', data],
        queryFn: () => fpApi.post('konto', data).json(),
        staleTime: Infinity,
        refetchOnWindowFocus: 'always',
    });

export const trengerDokumentereMorsArbeidOptions = (data: MorArbeidRequest_fpoversikt) =>
    queryOptions({
        queryKey: ['TRENGER_DOKUMENTERER_MORS_ARBEID', data],
        enabled: (data.perioder?.length ?? 0) > 0,
        queryFn: () => fpApi.post('trengerDokumentereMorsArbeid', data).json(),
    });

export const useStønadsKontoerOptions = () => {
    const barn = notEmpty(useContextGetData(ContextDataType.OM_BARNET));
    const annenForelder = notEmpty(useContextGetData(ContextDataType.ANNEN_FORELDER));

    const søkersituasjon = notEmpty(useContextGetData(ContextDataType.SØKERSITUASJON));
    const valgtEksisterendeSaksnr = useContextGetData(ContextDataType.VALGT_EKSISTERENDE_SAKSNR);

    const uttaksplanQuery = useQuery(useUttaksplanOptions());

    const sakerQuery = useQuery({ ...sakerOptions(), enabled: !!valgtEksisterendeSaksnr });

    const valgtSak = sakerQuery.data?.foreldrepenger.find((sak) => sak.saksnummer === valgtEksisterendeSaksnr);

    const stønadskvoteParams = getStønadskvoteParams(
        barn,
        annenForelder,
        søkersituasjon,
        uttaksplanQuery.data,
        valgtSak?.familiehendelse.termindato,
    );

    return tilgjengeligeStønadskvoterOptions(stønadskvoteParams);
};

// Konverteringa ligg i queryFn (ikkje select), slik at ho òg gjeld for queryClient.fetchQuery (t.d. useStartSøknad).
const hentUttaksplan = async (data: FellesUttaksplanRequest_fpoversikt) => {
    const uttaksplan = await jsonEllerNull(fpApi.post('uttaksplan', data));
    return uttaksplan ? { ...uttaksplan, perioder: fjernAnnetGraderingsaktivitet(uttaksplan.perioder) } : null;
};

const lagUttaksplanOptions = (data?: FellesUttaksplanRequest_fpoversikt) =>
    queryOptions({
        queryKey: ['UTTAKSPLAN', data],
        queryFn: data ? () => hentUttaksplan(data) : skipToken,
        select: (uttaksplan) => uttaksplan ?? undefined,
        throwOnError: true,
    });

export const uttaksplanOptions = (data: FellesUttaksplanRequest_fpoversikt) => lagUttaksplanOptions(data);

export const useUttaksplanOptions = () => {
    const annenForelder = useContextGetData(ContextDataType.ANNEN_FORELDER);
    const barn = useContextGetData(ContextDataType.OM_BARNET);

    const enabled = !!annenForelder && !!barn;
    return queryOptions({
        ...lagUttaksplanOptions(enabled ? getUttaksplanParam(annenForelder, barn) : undefined),
        enabled,
    });
};
