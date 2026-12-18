import type { Skjemanummer } from '@navikt/fp-constants';
import type {
    DokumentDto_fpoversikt,
    EttersendelseDto,
    FellesUttaksplanDto,
    FellesUttaksplanRequest_fpoversikt,
    FpOversiktInntektsmeldingDto_fpoversikt,
    KontoBeregningGrunnlagDto,
    KontoBeregningResultatDto,
    OversiktPersonopplysningerDto_fpoversikt,
    Saker_fpoversikt,
    TidslinjeHendelseDto_fpoversikt,
    TilbakekrevingUttalelseOppgave_fpoversikt,
} from '@navikt/fp-types';
import { lagTypetHttp } from '@navikt/fp-utils-test/mock';

import { API_URLS } from '../src/api/queries.ts';

type OversiktApi = {
    søkerInfo: { GET: { response: OversiktPersonopplysningerDto_fpoversikt } };
    saker: { GET: { response: Saker_fpoversikt } };
    uttaksplan: { POST: { request: FellesUttaksplanRequest_fpoversikt; response: FellesUttaksplanDto } };
    minidialog: { GET: { response: TilbakekrevingUttalelseOppgave_fpoversikt[] } };
    dokumenter: { GET: { response: DokumentDto_fpoversikt[] } };
    inntektsmelding: { GET: { response: FpOversiktInntektsmeldingDto_fpoversikt[] } };
    konto: { POST: { request: KontoBeregningGrunnlagDto; response: KontoBeregningResultatDto } };
    tidslinje: { GET: { response: TidslinjeHendelseDto_fpoversikt[] } };
    manglendeVedlegg: { GET: { response: Skjemanummer[] } };
    ettersend: { POST: { request: EttersendelseDto } };
    lastOppFPVedlegg: { POST: { response: string } };
    lastOppESVedlegg: { POST: { response: string } };
    lastOppSVPVedlegg: { POST: { response: string } };
};

export const mockHttp = lagTypetHttp<OversiktApi>(API_URLS);
