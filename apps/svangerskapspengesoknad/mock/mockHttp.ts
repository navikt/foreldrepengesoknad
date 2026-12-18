import type {
    ForsendelseStatus,
    Saker_fpoversikt,
    SvangerskapspengesøknadDto,
    SvpPersonopplysningerDto_fpoversikt,
} from '@navikt/fp-types';
import { lagTypetHttp } from '@navikt/fp-utils-test/mock';

import { API_URLS } from '../src/app-data/queries.ts';
import type { SvpMellomlagretData } from '../src/app-data/useMellomlagreSøknad.ts';

type SvpApi = {
    søkerInfo: { GET: { response: SvpPersonopplysningerDto_fpoversikt } };
    saker: { GET: { response: Saker_fpoversikt } };
    erOppdatert: { GET: { response: boolean } };
    status: { GET: { response: ForsendelseStatus } };
    mellomlagring: {
        GET: { response: SvpMellomlagretData };
        POST: { request: SvpMellomlagretData };
        DELETE: object;
    };
    sendSøknad: { POST: { request: SvangerskapspengesøknadDto } };
    sendVedlegg: { POST: { response: string } };
};

export const mockHttp = lagTypetHttp<SvpApi>(API_URLS);
