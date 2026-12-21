import { HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router';
import { dokumenter } from 'storybookData/dokumenter/dokumenter';
import { manglendeVedlegg } from 'storybookData/manglendeVedlegg/manglendeVedlegg';
import { saker } from 'storybookData/saker/saker';
import { SAK_1 } from 'storybookData/saker/svpsaker';
import { søkerinfo } from 'storybookData/sokerinfo/sokerinfo';
import { stønadskvoter1 } from 'storybookData/stønadskvoter/stønadskvoter1';
import {
    tidslinjeHendelserFP,
    tidslinjeHendelser_ES_førstegangssøknad,
    tidslinjeHendelser_ES_førstegangssøknad_nylig,
    tidslinjeHendelser_FP_endringssøknad_nylig,
    tidslinjeHendelser_FP_førstegangssøknad_gammel,
    tidslinjeHendelser_FP_førstegangssøknad_nylig,
    tidslinjeHendelser_SVP_førstegangssøknad_nylig,
} from 'storybookData/tidslinjeHendelser/tidslinjeHendelser.ts';
import { uttaksplan } from 'storybookData/uttaksplan/uttaksplan';

import { OversiktPersonopplysningerDto_fpoversikt, Saker_fpoversikt } from '@navikt/fp-types';
import { withQueryClient } from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { mockHttp } from '../../../mock/mockHttp.ts';
import { OversiktRoutes } from '../../routes/routes';
import { Saksoversikt } from './Saksoversikt';

type StoryArgs = {
    søkerinfo: OversiktPersonopplysningerDto_fpoversikt;
    saksnummer: string;
};

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'Saksoversikt',
    decorators: [withQueryClient],
    render: ({ saksnummer, ...props }) => {
        return (
            <div className="bg-ax-brand-blue-100">
                <MemoryRouter initialEntries={[`/${OversiktRoutes.DIN_PLAN}/${saksnummer}`]}>
                    <Routes>
                        <Route element={<Saksoversikt {...props} />} path={`/${OversiktRoutes.DIN_PLAN}/:saksnummer`} />
                    </Routes>
                </MemoryRouter>
            </div>
        );
    },
});

export const Foreldrepenger = meta.story({
    beforeEach({ msw }) {
        msw.use(
            mockHttp.get('dokumenter', () => HttpResponse.json(dokumenter)),
            mockHttp.get('saker', () => HttpResponse.json(saker)),
            mockHttp.get('tidslinje', () => HttpResponse.json(tidslinjeHendelserFP)),
            mockHttp.get('manglendeVedlegg', () => HttpResponse.json(manglendeVedlegg)),
            mockHttp.post('uttaksplan', () => HttpResponse.json(uttaksplan)),
            mockHttp.post('konto', () => HttpResponse.json(stønadskvoter1)),
        );
    },

    args: {
        søkerinfo: søkerinfo,
        saksnummer: '1',
    },
});

export const ForeldrepengerUtenUttaksplan = meta.story({
    beforeEach({ msw }) {
        msw.use(
            mockHttp.get('dokumenter', () => HttpResponse.json(dokumenter)),
            mockHttp.get('saker', () => HttpResponse.json(saker)),
            mockHttp.get('tidslinje', () => HttpResponse.json(tidslinjeHendelserFP)),
            mockHttp.get('manglendeVedlegg', () => HttpResponse.json(manglendeVedlegg)),
            mockHttp.post('uttaksplan', () => new HttpResponse(null, { status: 204 })),
            mockHttp.post('konto', () => new HttpResponse(null, { status: 500 })),
        );
    },

    args: {
        søkerinfo: søkerinfo,
        saksnummer: '1',
    },
});

export const ForeldrepengerFeilVedHentingAvUttaksplan = meta.story({
    beforeEach({ msw }) {
        msw.use(
            mockHttp.get('dokumenter', () => HttpResponse.json(dokumenter)),
            mockHttp.get('saker', () => HttpResponse.json(saker)),
            mockHttp.get('tidslinje', () => HttpResponse.json(tidslinjeHendelserFP)),
            mockHttp.get('manglendeVedlegg', () => HttpResponse.json(manglendeVedlegg)),
            mockHttp.post('uttaksplan', () => new HttpResponse(null, { status: 500 })),
            mockHttp.post('konto', () => HttpResponse.json(stønadskvoter1)),
        );
    },

    args: {
        søkerinfo: søkerinfo,
        saksnummer: '1',
    },
});

export const ForeldrepengerFeilVedHentingAvTidslinje = meta.story({
    beforeEach({ msw }) {
        msw.use(
            mockHttp.get('dokumenter', () => HttpResponse.json(dokumenter)),
            mockHttp.get('saker', () => HttpResponse.json(saker)),
            mockHttp.get('tidslinje', () => new HttpResponse(null, { status: 500 })),
            mockHttp.get('manglendeVedlegg', () => HttpResponse.json(manglendeVedlegg)),
            mockHttp.post('uttaksplan', () => HttpResponse.json(uttaksplan)),
            mockHttp.post('konto', () => HttpResponse.json(stønadskvoter1)),
        );
    },

    args: {
        søkerinfo: søkerinfo,
        saksnummer: '1',
    },
});

export const ForeldrepengerTidslinjeFeilerFørsteGang = meta.story({
    beforeEach({ msw }) {
        let erFørsteKall = true;
        msw.use(
            mockHttp.get('dokumenter', () => HttpResponse.json(dokumenter)),
            mockHttp.get('saker', () => HttpResponse.json(saker)),
            mockHttp.get('tidslinje', () => {
                // ky prøver 5xx-feil på nytt selv, så 400 sikrer at bare første kall feiler
                if (erFørsteKall) {
                    erFørsteKall = false;
                    return new HttpResponse(null, { status: 400 });
                }
                return HttpResponse.json(tidslinjeHendelserFP);
            }),
            mockHttp.get('manglendeVedlegg', () => HttpResponse.json(manglendeVedlegg)),
            mockHttp.post('uttaksplan', () => HttpResponse.json(uttaksplan)),
            mockHttp.post('konto', () => HttpResponse.json(stønadskvoter1)),
        );
    },

    args: {
        søkerinfo: søkerinfo,
        saksnummer: '1',
    },
});

export const ForeldrepengerFeilVedHentingAvManglendeVedlegg = meta.story({
    beforeEach({ msw }) {
        msw.use(
            mockHttp.get('dokumenter', () => HttpResponse.json(dokumenter)),
            mockHttp.get('saker', () => HttpResponse.json(saker)),
            mockHttp.get('tidslinje', () => HttpResponse.json(tidslinjeHendelserFP)),
            mockHttp.get('manglendeVedlegg', () => new HttpResponse(null, { status: 500 })),
            mockHttp.post('uttaksplan', () => HttpResponse.json(uttaksplan)),
            mockHttp.post('konto', () => HttpResponse.json(stønadskvoter1)),
        );
    },

    args: {
        søkerinfo: søkerinfo,
        saksnummer: '1',
    },
});

export const UkjentSak = meta.story({
    beforeEach({ msw }) {
        msw.use(
            mockHttp.get('dokumenter', () => HttpResponse.json([])),
            mockHttp.get('saker', () => HttpResponse.json(saker)),
            mockHttp.get('tidslinje', () => HttpResponse.json([])),
            mockHttp.get('manglendeVedlegg', () => HttpResponse.json([])),
        );
    },

    args: {
        søkerinfo: søkerinfo,
        saksnummer: '999999999',
    },
});

const lagEngangsstønadHandlers = (antallBarn: number) => [
    mockHttp.get('saker', () =>
        HttpResponse.json({
            foreldrepenger: [],
            engangsstønad: [
                {
                    saksnummer: '352011079',
                    sakAvsluttet: false,
                    gjelderAdopsjon: false,
                    familiehendelse: {
                        fødselsdato: '2024-01-01',
                        termindato: '2024-01-01',
                        antallBarn,
                    },
                    åpenBehandling: {
                        tilstand: 'UNDER_BEHANDLING',
                    },
                    oppdatertTidspunkt: '2024-02-28T21:19:08.911',
                },
            ],
            svangerskapspenger: [],
        } satisfies Saker_fpoversikt),
    ),
    mockHttp.get('manglendeVedlegg', () => HttpResponse.json()),
];

export const Engangsstønad = meta.story({
    beforeEach({ msw }) {
        msw.use(
            ...lagEngangsstønadHandlers(1),
            mockHttp.get('tidslinje', () => HttpResponse.json(tidslinjeHendelser_ES_førstegangssøknad)),
        );
    },

    args: {
        søkerinfo: søkerinfo,
        saksnummer: '352011079',
    },
});

export const EngangsstønadTvillinger = meta.story({
    beforeEach({ msw }) {
        msw.use(
            ...lagEngangsstønadHandlers(2),
            mockHttp.get('tidslinje', () => HttpResponse.json(tidslinjeHendelser_ES_førstegangssøknad)),
        );
    },

    args: Engangsstønad.input.args,
});

const svangerskapspengerHandlers = [
    mockHttp.get('dokumenter', () => HttpResponse.json(dokumenter)),
    mockHttp.get('saker', () =>
        HttpResponse.json({
            foreldrepenger: [],
            engangsstønad: [],
            svangerskapspenger: [SAK_1],
        }),
    ),
    mockHttp.get('manglendeVedlegg', () => HttpResponse.json(manglendeVedlegg)),
    mockHttp.post('uttaksplan', () => HttpResponse.json(uttaksplan)),
];

export const Svangerskapspenger = meta.story({
    beforeEach({ msw }) {
        msw.use(
            ...svangerskapspengerHandlers,
            mockHttp.get('tidslinje', () => HttpResponse.json(tidslinjeHendelserFP)),
        );
    },

    args: {
        saksnummer: '202',
        søkerinfo: søkerinfo,
    },
});

export const ForeldrepengerTestAvSkyraNyligInnsending = meta.story({
    beforeEach({ msw }) {
        msw.use(
            mockHttp.get('dokumenter', () => HttpResponse.json(dokumenter)),
            mockHttp.get('saker', () => HttpResponse.json(saker)),
            mockHttp.get('tidslinje', () => HttpResponse.json(tidslinjeHendelser_FP_førstegangssøknad_nylig)),
            mockHttp.get('manglendeVedlegg', () => HttpResponse.json(manglendeVedlegg)),
            mockHttp.post('uttaksplan', () => HttpResponse.json(uttaksplan)),
            mockHttp.post('konto', () => HttpResponse.json(stønadskvoter1)),
        );
    },

    args: {
        søkerinfo: søkerinfo,
        saksnummer: '1',
    },
});

export const ForeldrepengerTestAvSkyraGammelInnsending = meta.story({
    beforeEach({ msw }) {
        msw.use(
            mockHttp.get('dokumenter', () => HttpResponse.json(dokumenter)),
            mockHttp.get('saker', () => HttpResponse.json(saker)),
            mockHttp.get('tidslinje', () => HttpResponse.json(tidslinjeHendelser_FP_førstegangssøknad_gammel)),
            mockHttp.get('manglendeVedlegg', () => HttpResponse.json(manglendeVedlegg)),
            mockHttp.post('uttaksplan', () => HttpResponse.json(uttaksplan)),
            mockHttp.post('konto', () => HttpResponse.json(stønadskvoter1)),
        );
    },

    args: {
        søkerinfo: søkerinfo,
        saksnummer: '1',
    },
});

export const ForeldrepengerEndringssøknad = meta.story({
    beforeEach({ msw }) {
        msw.use(
            mockHttp.get('dokumenter', () => HttpResponse.json(dokumenter)),
            mockHttp.get('saker', () => HttpResponse.json(saker)),
            mockHttp.get('tidslinje', () => HttpResponse.json(tidslinjeHendelser_FP_endringssøknad_nylig)),
            mockHttp.get('manglendeVedlegg', () => HttpResponse.json(manglendeVedlegg)),
            mockHttp.post('uttaksplan', () => HttpResponse.json(uttaksplan)),
            mockHttp.post('konto', () => HttpResponse.json(stønadskvoter1)),
        );
    },

    args: {
        søkerinfo: søkerinfo,
        saksnummer: '1',
    },
});

export const EngangsstønadTestAvSkyraNyligInnsending = meta.story({
    beforeEach({ msw }) {
        msw.use(
            ...lagEngangsstønadHandlers(1),
            mockHttp.get('tidslinje', () => HttpResponse.json(tidslinjeHendelser_ES_førstegangssøknad_nylig)),
        );
    },

    args: Engangsstønad.input.args,
});

export const SvangerskapspengerTestAvSkyraNyligInnsending = meta.story({
    beforeEach({ msw }) {
        msw.use(
            ...svangerskapspengerHandlers,
            mockHttp.get('tidslinje', () => HttpResponse.json(tidslinjeHendelser_SVP_førstegangssøknad_nylig)),
        );
    },

    args: Svangerskapspenger.input.args,
});
