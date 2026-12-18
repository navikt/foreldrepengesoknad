import { useMutation } from '@tanstack/react-query';
import { svpApi } from 'api/svpApi';
import { SøknadRoute } from 'appData/routes';
import { HTTPError } from 'ky';
import { useMemo } from 'react';
import { useIntl } from 'react-intl';
import { useNavigate } from 'react-router';

import { ApiError } from '@navikt/fp-observability';
import { FpSoknadProblemDetails, SvpPersonopplysningerDto_fpoversikt } from '@navikt/fp-types';
import { useAbortSignal } from '@navikt/fp-utils';

import { useContextGetAnyData } from './SvpDataContext';
import { getSøknadForInnsending } from './getSøknadForInnsending';

export const useSendSøknad = (søkerinfo: SvpPersonopplysningerDto_fpoversikt) => {
    const navigate = useNavigate();
    const intl = useIntl();
    const hentData = useContextGetAnyData();
    const { initAbortSignal } = useAbortSignal();

    const { mutate: slettMellomlagring } = useMutation({
        mutationFn: () => svpApi.delete('mellomlagring'),
    });

    const send = async () => {
        const søknadForInnsending = getSøknadForInnsending(søkerinfo, hentData);

        const signal = initAbortSignal();

        try {
            await svpApi.post('sendSøknad', søknadForInnsending, { signal });

            slettMellomlagring();
            void navigate(SøknadRoute.KVITTERING);
        } catch (error: unknown) {
            if (error instanceof HTTPError) {
                if (signal.aborted || error.response.status === 401 || error.response.status === 403) {
                    throw error;
                }

                const jsonResponse = error.data as FpSoknadProblemDetails | undefined;
                const callId = jsonResponse?.callId;
                const feilmelding = callId
                    ? intl.formatMessage(
                          { id: 'useSendSøknad.FeilVedInnsending.MedCallId' },
                          { callId: callId.slice(0, 6) },
                      )
                    : intl.formatMessage({ id: 'useSendSøknad.FeilVedInnsending.UtenCallId' });
                throw new ApiError(feilmelding, 'Feil ved innsending av svangerskapspengesøknad', jsonResponse);
            }
            if (error instanceof Error) {
                throw error;
            }
            throw new Error(String(error), { cause: error });
        }
    };

    const { mutateAsync: sendSøknad, error } = useMutation({
        mutationFn: () => send(),
    });

    return useMemo(
        () => ({
            sendSøknad: () => sendSøknad(),
            errorSendSøknad: error,
        }),
        [sendSøknad, error],
    );
};
