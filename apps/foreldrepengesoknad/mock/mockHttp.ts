import type {
    EndringssøknadForeldrepengerDto,
    FellesUttaksplanDto,
    FellesUttaksplanRequest_fpoversikt,
    ForeldrepengesøknadDto,
    ForsendelseStatus,
    FpPersonopplysningerDto_fpoversikt,
    KontoBeregningGrunnlagDto,
    KontoBeregningResultatDto,
    MorArbeidRequest_fpoversikt,
    Saker_fpoversikt,
} from '@navikt/fp-types';
import { lagTypetHttp } from '@navikt/fp-utils-test/mock';

import { API_URLS } from '../src/api/queries.ts';
import type { FpMellomlagretData } from '../src/app-data/useMellomlagreSøknad.ts';

type FpApi = {
    søkerInfo: { GET: { response: FpPersonopplysningerDto_fpoversikt } };
    saker: { GET: { response: Saker_fpoversikt } };
    erOppdatert: { GET: { response: boolean } };
    uttaksplan: { POST: { request: FellesUttaksplanRequest_fpoversikt; response: FellesUttaksplanDto } };
    konto: { POST: { request: KontoBeregningGrunnlagDto; response: KontoBeregningResultatDto } };
    trengerDokumentereMorsArbeid: { POST: { request: MorArbeidRequest_fpoversikt; response: boolean } };
    mellomlagring: {
        GET: { response: FpMellomlagretData };
        POST: { request: FpMellomlagretData };
        DELETE: object;
    };
    status: { GET: { response: ForsendelseStatus } };
    sendSøknad: { POST: { request: ForeldrepengesøknadDto } };
    endreSøknad: { POST: { request: EndringssøknadForeldrepengerDto } };
    sendVedlegg: { POST: { response: string } };
};

export const mockHttp = lagTypetHttp<FpApi>(API_URLS);
