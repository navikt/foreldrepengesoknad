import { useCallback } from 'react';
import { VedleggDataType } from 'types/VedleggDataType';

import { Skjemanummer } from '@navikt/fp-constants';

import { ContextDataType, useContextGetData, useContextSaveData } from './FpDataContext';
import { useValgtSak } from './useValgtSak';

const NULLSTILTE_PERIODE_VEDLEGG: VedleggDataType = {
    [Skjemanummer.BEKREFTELSE_DELTAR_KVALIFISERINGSPROGRAM]: [],
    [Skjemanummer.DOK_DELTAKELSE_I_INTRODUKSJONSPROGRAMMET]: [],
    [Skjemanummer.DOK_SYKDOM_MOR]: [],
    [Skjemanummer.DOK_SYKDOM_FAR]: [],
    [Skjemanummer.DOK_INNLEGGELSE_BARN]: [],
    [Skjemanummer.DOK_INNLEGGELSE_MOR]: [],
    [Skjemanummer.DOK_INNLEGGELSE_FAR]: [],
    [Skjemanummer.DOK_ARBEID_MOR]: [],
    [Skjemanummer.DOK_UTDANNING_MOR]: [],
    [Skjemanummer.DOK_UTDANNING_OG_ARBEID_MOR]: [],
};

const NULLSTILTE_BARNE_VEDLEGG: VedleggDataType = {
    [Skjemanummer.TERMINBEKREFTELSE]: [],
    [Skjemanummer.OMSORGSOVERTAKELSE]: [],
    [Skjemanummer.DOK_AV_ALENEOMSORG]: [],
};

export const useResetUttaksplanData = () => {
    const { erNySøknadPåEksisterendeSak } = useValgtSak();
    const vedlegg = useContextGetData(ContextDataType.VEDLEGG);
    const oppdaterHarJustertUttakVedFødsel = useContextSaveData(ContextDataType.HAR_JUSTERT_UTTAK_VED_FØDSEL);
    const oppdaterUttaksplan = useContextSaveData(ContextDataType.UTTAKSPLAN);
    const oppdaterVedlegg = useContextSaveData(ContextDataType.VEDLEGG);
    const oppdaterOpprinneligUttaksplan = useContextSaveData(ContextDataType.OPPRINNELIG_UTTAKSPLAN);

    return useCallback(
        (options?: { nullstillBarnevedlegg?: boolean }) => {
            oppdaterHarJustertUttakVedFødsel(undefined);
            oppdaterUttaksplan(undefined);
            if (erNySøknadPåEksisterendeSak) {
                oppdaterOpprinneligUttaksplan(undefined);
            }
            oppdaterVedlegg({
                ...vedlegg,
                ...NULLSTILTE_PERIODE_VEDLEGG,
                ...(options?.nullstillBarnevedlegg && NULLSTILTE_BARNE_VEDLEGG),
            });
        },
        [
            vedlegg,
            oppdaterHarJustertUttakVedFødsel,
            oppdaterUttaksplan,
            oppdaterOpprinneligUttaksplan,
            oppdaterVedlegg,
            erNySøknadPåEksisterendeSak,
        ],
    );
};
