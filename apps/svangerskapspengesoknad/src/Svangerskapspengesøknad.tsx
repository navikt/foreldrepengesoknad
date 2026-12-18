import { useQuery } from '@tanstack/react-query';
import { svpApi } from 'api/svpApi';
import { SvpDataContext } from 'appData/SvpDataContext';
import { mellomlagretInfoOptions, søkerinfoOptions } from 'appData/queries';
import { VERSJON_MELLOMLAGRING } from 'appData/useMellomlagreSøknad';
import { useIntl } from 'react-intl';

import { erUmyndigFeil } from '@navikt/fp-app-shell';
import { SvpPersonopplysningerDto_fpoversikt } from '@navikt/fp-types';
import { RegisterdataUtdatert, SidetittelProvider, Spinner, Umyndig } from '@navikt/fp-ui';
import { erLikUansettRekkefølge, erMyndig } from '@navikt/fp-utils';
import { notEmpty } from '@navikt/fp-validation';

import { ApiErrorHandler, SvangerskapspengesøknadRoutes } from './SvangerskapspengesøknadRoutes';
import { IkkeKvinne } from './pages/ikke-kvinne/IkkeKvinne';
import './styles/app.css';

export const slettMellomlagringOgLastSidePåNytt = async () => {
    try {
        await svpApi.delete('mellomlagring');
    } catch {
        // Vi bryr oss ikke om feil her. Logges bare i backend
    }

    location.reload();
};

export const Svangerskapspengesøknad = () => {
    const intl = useIntl();

    return (
        <SidetittelProvider appTittel={intl.formatMessage({ id: 'Svangerskapspengesøknad.pagetitle' })}>
            <SvangerskapspengesøknadInnhold />
        </SidetittelProvider>
    );
};

const SvangerskapspengesøknadInnhold = () => {
    const søkerinfo = useQuery(søkerinfoOptions());

    const mellomlagretInfo = useQuery(mellomlagretInfoOptions());

    if (erUmyndigFeil(søkerinfo.error)) {
        return <Umyndig appName="svangerskapspengesoknad" />;
    }

    if (søkerinfo.error || mellomlagretInfo.error) {
        return <ApiErrorHandler error={notEmpty(søkerinfo.error ?? mellomlagretInfo.error)} />;
    }

    if (!søkerinfo.data || mellomlagretInfo.isPending) {
        return <Spinner />;
    }

    const erPersonKvinne = søkerinfo.data.kjønn === 'K';

    if (!erPersonKvinne) {
        return <IkkeKvinne />;
    }

    const erPersonMyndig = erMyndig(søkerinfo.data.fødselsdato);

    const mellomlagretState =
        mellomlagretInfo.data?.version === VERSJON_MELLOMLAGRING ? mellomlagretInfo.data : undefined;

    // frilansoppdrag/selvstendigNæring kan mangle på lagret søkerInfo dersom mellomlagringen ble gjort
    // før disse feltene fantes i kontrakten. Da faller vi tilbake på ferske data i stedet for å be brukeren
    // starte på nytt bare fordi den lagrede søknaden mangler felt hun aldri fikk mulighet til å ha.
    const normalisertLagretSøkerInfo: SvpPersonopplysningerDto_fpoversikt | undefined = mellomlagretState && {
        ...mellomlagretState.søkerInfo,
        frilansoppdrag: mellomlagretState.søkerInfo.frilansoppdrag ?? søkerinfo.data.frilansoppdrag ?? [],
        selvstendigNæring: mellomlagretState.søkerInfo.selvstendigNæring ?? søkerinfo.data.selvstendigNæring ?? [],
    };

    if (normalisertLagretSøkerInfo && !erLikUansettRekkefølge(normalisertLagretSøkerInfo, søkerinfo.data)) {
        return (
            <RegisterdataUtdatert
                slettMellomlagringOgLastSidePåNytt={slettMellomlagringOgLastSidePåNytt}
                appName="svangerskapspengesoknad"
                avvik="søkerInfo"
            />
        );
    }

    return (
        <div>
            {erPersonMyndig ? (
                <SvpDataContext initialState={mellomlagretState}>
                    <SvangerskapspengesøknadRoutes søkerInfo={søkerinfo.data} mellomlagretData={mellomlagretState} />
                </SvpDataContext>
            ) : (
                <Umyndig appName="svangerskapspengesoknad" />
            )}
        </div>
    );
};
