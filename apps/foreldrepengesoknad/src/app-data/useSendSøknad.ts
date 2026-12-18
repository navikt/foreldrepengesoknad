import { useMutation } from '@tanstack/react-query';
import { getSøknadsdataForInnsending, harSøknadenNødvendigeUttaksperioder } from 'api/apiUtils';
import { fpApi } from 'api/fpApi';
import { SøknadRoutes } from 'appData/routes';
import { HTTPError } from 'ky';
import { IntlShape, useIntl } from 'react-intl';
import { useNavigate } from 'react-router';

import { ApiError, captureMessage } from '@navikt/fp-observability';
import { FpPersonopplysningerDto_fpoversikt, FpSak_fpoversikt, FpSoknadProblemDetails } from '@navikt/fp-types';
import { useAbortSignal } from '@navikt/fp-utils';

import { ContextDataType, useContextGetAnyData } from './FpDataContext';

export type SendSøknadResultat = 'SENDT' | 'MANGLER_UTTAKSPERIODER';

export const useSendSøknad = (
    søkerinfo: FpPersonopplysningerDto_fpoversikt,
    erEndringssøknad: boolean,
    foreldrepengerSaker: FpSak_fpoversikt[],
) => {
    const navigate = useNavigate();
    const intl = useIntl();
    const hentData = useContextGetAnyData();
    const { initAbortSignal } = useAbortSignal();

    const { mutate: slettMellomlagring } = useMutation({
        mutationFn: () => fpApi.delete('mellomlagring'),
    });

    const fullførInnsending = (): SendSøknadResultat => {
        slettMellomlagring();
        void navigate(SøknadRoutes.KVITTERING);
        return 'SENDT';
    };

    const send = async (): Promise<SendSøknadResultat> => {
        const innsending = getSøknadsdataForInnsending(erEndringssøknad, hentData, søkerinfo, foreldrepengerSaker);

        const helePlanen = hentData(ContextDataType.UTTAKSPLAN) ?? [];
        if (!harSøknadenNødvendigeUttaksperioder(innsending.søknad, erEndringssøknad, helePlanen)) {
            captureMessage(
                `Stoppet innsending av ${erEndringssøknad ? 'endringssøknad' : 'søknad'} uten nødvendige uttaksperioder`,
            );
            return 'MANGLER_UTTAKSPERIODER';
        }

        const abortSignal = initAbortSignal();

        try {
            const options = { signal: abortSignal, timeout: 120 * 1000 };
            await (innsending.endepunkt === 'endreSøknad'
                ? fpApi.post('endreSøknad', innsending.søknad, options)
                : fpApi.post('sendSøknad', innsending.søknad, options));
            return fullførInnsending();
        } catch (error: unknown) {
            return håndterInnsendingsfeil(error, abortSignal, intl, fullførInnsending);
        }
    };

    const { mutateAsync: sendSøknad, error } = useMutation({
        mutationFn: () => send(),
    });

    return { sendSøknad, errorSendSøknad: error };
};

function håndterInnsendingsfeil(
    error: unknown,
    abortSignal: AbortSignal,
    intl: IntlShape,
    fullførInnsending: () => SendSøknadResultat,
): SendSøknadResultat {
    if (!(error instanceof HTTPError)) {
        throw error instanceof Error ? error : new Error(String(error), { cause: error });
    }

    if (abortSignal.aborted || error.response.status === 401 || error.response.status === 403) {
        throw error;
    }

    // Hvis man får 409 har man sendt inn nøyaktig samme søknad.
    // Da ønsker vi at de skal følge samme løp som om de fikk 200 og havne på kvitteringssiden slik at de kan se søknad i innsyn.
    if (error.response.status === 409) {
        return fullførInnsending();
    }

    const jsonResponse = error.data as FpSoknadProblemDetails | undefined;
    const callId = jsonResponse?.callId;
    const feilmelding = callId
        ? intl.formatMessage({ id: 'useSendSøknad.FeilVedInnsending.MedCallId' }, { callId: callId.slice(0, 6) })
        : intl.formatMessage({ id: 'useSendSøknad.FeilVedInnsending.UtenCallId' });
    throw new ApiError(feilmelding, 'Feil ved innsending av foreldrepengesøknad', jsonResponse);
}
