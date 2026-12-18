import { useMutation } from '@tanstack/react-query';
import { svpApi } from 'api/svpApi';
import { useNavigate } from 'react-router';

import { loggUmamiEvent } from '@navikt/fp-observability';

import { useContextReset } from './SvpDataContext';

export const useAvbrytSøknad = (setHarGodkjentVilkår: (harGodkjentVilkår: boolean) => void) => {
    const navigate = useNavigate();
    const reset = useContextReset();

    const { mutate: slettMellomlagring } = useMutation({
        mutationFn: () => svpApi.delete('mellomlagring'),
    });

    const avbrytSøknadHandler = () => {
        loggUmamiEvent({ origin: 'svangerskapspengesoknad', eventName: 'skjema avbrutt' });

        reset();

        setHarGodkjentVilkår(false);

        slettMellomlagring();

        void navigate('/');
    };

    return avbrytSøknadHandler;
};
