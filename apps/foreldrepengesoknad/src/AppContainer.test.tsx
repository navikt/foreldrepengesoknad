import { focusManager } from '@tanstack/react-query';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { API_URLS, mellomlagretInfoOptions } from 'api/queries';
import { SøknadRoutes } from 'appData/routes';
import { FpMellomlagretData } from 'appData/useMellomlagreSøknad';
import dayjs from 'dayjs';
import ky from 'ky';
import { HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router';
import { saker } from 'storybookData/saker';
import { søkerinfo } from 'storybookData/søkerinfo';

import { BarnType, DDMMYYYY_DATE_FORMAT } from '@navikt/fp-constants';
import { FellesUttaksplanDto, FpSak_fpoversikt, UttakPeriodeDto } from '@navikt/fp-types';
import { compressToUrl } from '@navikt/fp-utils';

import { mockHttp } from '../mock/mockHttp.ts';
import { AppContainer, queryClient } from './AppContainer';
import * as stories from './AppContainer.stories';
import messages from './intl/nb_NO.json';

const { SøkerErMann, SøkerErKvinne } = stories;

const PLANLEGGER_DATA =
    'eyJPTV9CQVJORVQiOnsiZXJGw7hkc2VsIjp0cnVlLCJhbnRhbGxCYXJuIjoiMSIsImVyQmFybmV0RsO4ZHQiOnRydWUsImbDuGRzZWxzZGF0byI6IjIwMjYtMDUtMDUiLCJ0ZXJtaW5kYXRvIjoiMjAyNi0wNS0wMiJ9LCJIVk9SX0xBTkdfUEVSSU9ERSI6eyJkZWtuaW5nc2dyYWQiOiIxMDAifSwiRk9SREVMSU5HIjp7ImFudGFsbERhZ2VyU8O4a2VyMSI6NjB9LCJVVFRBS1NQTEFOIjpbeyJmb20iOiIyMDI2LTA0LTE0IiwidG9tIjoiMjAyNi0wNS0wNCIsInPDuGtlciI6eyJmb3JlbGRlciI6Ik1PUiIsImtvbnRvVHlwZSI6IkZPUkVMRFJFUEVOR0VSX0bDmFJfRsOYRFNFTCIsImZsZXJiYXJuc2RhZ2VyIjpmYWxzZX19LHsiZm9tIjoiMjAyNi0wNS0wNSIsInRvbSI6IjIwMjYtMDgtMTciLCJzw7hrZXIiOnsiZm9yZWxkZXIiOiJNT1IiLCJrb250b1R5cGUiOiJNw5hEUkVLVk9URSIsImZsZXJiYXJuc2RhZ2VyIjpmYWxzZX19LHsiZm9tIjoiMjAyNi0wOC0xOCIsInRvbSI6IjIwMjYtMTEtMDkiLCJzw7hrZXIiOnsiZm9yZWxkZXIiOiJNT1IiLCJrb250b1R5cGUiOiJGRUxMRVNQRVJJT0RFIiwiZmxlcmJhcm5zZGFnZXIiOmZhbHNlfX0seyJmb20iOiIyMDI2LTExLTEwIiwidG9tIjoiMjAyNi0xMS0xMyIsInPDuGtlciI6eyJmb3JlbGRlciI6IkZBUl9NRURNT1IiLCJrb250b1R5cGUiOiJGRURSRUtWT1RFIiwiZmxlcmJhcm5zZGFnZXIiOmZhbHNlfX0seyJmb20iOiIyMDI2LTExLTE2IiwidG9tIjoiMjAyNi0xMS0yNyIsInPDuGtlciI6eyJmb3JlbGRlciI6Ik1PUiIsInV0c2V0dGVsc2XDhXJzYWsiOiJGRVJJRSIsImZsZXJiYXJuc2RhZ2VyIjpmYWxzZX19LHsiZm9tIjoiMjAyNi0xMS0zMCIsInRvbSI6IjIwMjctMDItMjIiLCJzw7hrZXIiOnsiZm9yZWxkZXIiOiJGQVJfTUVETU9SIiwia29udG9UeXBlIjoiRkVEUkVLVk9URSIsImZsZXJiYXJuc2RhZ2VyIjpmYWxzZX19LHsiZm9tIjoiMjAyNy0wMi0yMyIsInRvbSI6IjIwMjctMDMtMjIiLCJzw7hrZXIiOnsia29udG9UeXBlIjoiRkVMTEVTUEVSSU9ERSIsIm1vcnNBa3Rpdml0ZXQiOiJUUkVOR0VSX0hKRUxQIiwiZm9yZWxkZXIiOiJGQVJfTUVETU9SIiwiZmxlcmJhcm5zZGFnZXIiOmZhbHNlfX1dfQ==';

const importertPlan: UttakPeriodeDto[] = [
    {
        fom: '2026-05-05',
        tom: '2026-05-15',
        søker: {
            kontoType: 'FORELDREPENGER',
            forelder: 'FAR_MEDMOR',
            flerbarnsdager: false,
        },
    },
];

const importUrl = `/?${new URLSearchParams({
    planleggerData: compressToUrl(
        JSON.stringify({
            OM_BARNET: {
                antallBarn: '1',
                erBarnetFødt: true,
                fødselsdato: '2026-05-05',
                termindato: '2026-05-02',
            },
            HVOR_LANG_PERIODE: { dekningsgrad: '100' },
            UTTAKSPLAN: importertPlan,
        }),
    ),
})}`;

const lagOppstartshistorie = (historie: Pick<typeof stories.SøkerErMann, 'extend'>, url: string) => {
    const lagreUtkast = vi.fn<(data: FpMellomlagretData) => void>();
    const slettUtkast = vi.fn();
    const Historie = historie.extend({
        beforeEach: [
            ({ msw }) => {
                msw.use(
                    mockHttp.post('mellomlagring', async ({ request }) => {
                        lagreUtkast(await request.json());
                        return new HttpResponse(null, { status: 200 });
                    }),
                    mockHttp.delete('mellomlagring', () => {
                        slettUtkast();
                        return new HttpResponse(null, { status: 200 });
                    }),
                );
            },
        ],
        render: () => (
            <MemoryRouter initialEntries={[url]}>
                <AppContainer />
            </MemoryRouter>
        ),
    });
    return { Historie, lagreUtkast, slettUtkast };
};

describe('<AppContainer>', () => {
    beforeEach(() => {
        queryClient.clear();
    });

    it.each([
        { flyt: 'ny', route: SøknadRoutes.UTTAKSPLAN, samordner: false },
        { flyt: 'vedtak', route: SøknadRoutes.UTTAKSPLAN, samordner: false },
        { flyt: 'gjenbruk', route: SøknadRoutes.UTTAKSPLAN, samordner: true },
        { flyt: 'ny', route: SøknadRoutes.FORDELING, samordner: true },
        { flyt: 'gjenbruk', route: SøknadRoutes.FORDELING, samordner: true },
    ])('beholder tidspunktet for samordning ved gjenopptak: $flyt, $route', async ({ flyt, route, samordner }) => {
        const valgtSak: FpSak_fpoversikt = {
            ...saker.foreldrepenger[0]!,
            gjeldendeVedtak: flyt === 'vedtak' ? { perioder: [] } : undefined,
        };
        const fellesPlan: FellesUttaksplanDto = {
            annenPartRedigerbar: false,
            antallBarn: 2,
            termindato: '2025-05-01',
            dekningsgrad: 'ÅTTI',
            perioder: [
                {
                    fom: '2025-04-01',
                    tom: '2025-04-30',
                    annenPart: {
                        forelder: 'MOR',
                        kontoType: 'MØDREKVOTE',
                        flerbarnsdager: false,
                        resultat: { innvilget: true, trekkerDager: true, trekkerMinsterett: false, årsak: 'ANNET' },
                    },
                },
            ],
        };
        let opprinneligPlan: UttakPeriodeDto[] | undefined;
        const { Historie, lagreUtkast } = lagOppstartshistorie(
            stories.MedMellomlagretSøknad.extend({
                beforeEach: [
                    async ({ msw }) => {
                        const lagret = await ky.get(API_URLS.mellomlagring).json<FpMellomlagretData>();
                        opprinneligPlan = lagret.UTTAKSPLAN;
                        msw.use(
                            mockHttp.get('saker', () => HttpResponse.json({ ...saker, foreldrepenger: [valgtSak] })),
                            mockHttp.post('uttaksplan', () => HttpResponse.json(fellesPlan)),
                            mockHttp.get('mellomlagring', () =>
                                HttpResponse.json({
                                    ...lagret,
                                    foreldrepengerSaker: [valgtSak],
                                    APP_ROUTE: route,
                                    VALGT_EKSISTERENDE_SAKSNR: flyt === 'ny' ? undefined : valgtSak.saksnummer,
                                    OPPRINNELIG_UTTAKSPLAN:
                                        flyt === 'ny'
                                            ? undefined
                                            : {
                                                  saksnummer: valgtSak.saksnummer,
                                                  perioder: lagret.UTTAKSPLAN!,
                                              },
                                    ANNEN_FORELDER: {
                                        kanIkkeOppgis: false,
                                        fnr: '12038517080',
                                        fornavn: 'Test',
                                        etternavn: 'Forelder',
                                        harRettPåForeldrepengerINorge: true,
                                        erAleneOmOmsorg: false,
                                    },
                                } satisfies FpMellomlagretData),
                            ),
                        );
                    },
                ],
            }),
            route,
        );
        await Historie.run();
        const tittel = route === SøknadRoutes.FORDELING ? 'Fordeling av foreldrepenger' : 'Din plan med foreldrepenger';
        expect(await screen.findAllByText(tittel)).toHaveLength(2);
        await userEvent.click(screen.getByText('Forrige steg'));
        if (!samordner && route === SøknadRoutes.UTTAKSPLAN) {
            await userEvent.click(screen.getByRole('button', { name: 'Ja, gå tilbake' }));
        }
        await waitFor(() => expect(lagreUtkast).toHaveBeenCalled());
        const lagret = lagreUtkast.mock.lastCall![0];
        expect(lagret.OM_BARNET?.antallBarn).toBe(samordner ? 2 : 1);
        expect(lagret.UTTAKSPLAN).toEqual(samordner ? undefined : opprinneligPlan);
        expect(lagret.OPPRINNELIG_UTTAKSPLAN).toEqual(
            flyt === 'vedtak' ? { saksnummer: valgtSak.saksnummer, perioder: opprinneligPlan } : undefined,
        );
    });

    it.each([
        { navn: 'uten lagret utkast', historie: stories.SøkerErMann },
        { navn: 'med lagret søknad', historie: stories.MedMellomlagretSøknad },
        { navn: 'med lagret endringssøknad', historie: stories.MedMellomlagretEndringssøknad },
        { navn: 'med utdaterte registerdata i utkastet', historie: stories.MedUtdatertEndringssøknad },
    ])('skal starte en isolert import $navn uten å endre utkastet før søknadsstart', async ({ historie }) => {
        const { Historie, lagreUtkast, slettUtkast } = lagOppstartshistorie(historie, importUrl);
        await Historie.run();

        expect(await screen.findByText('Det planlagte barnet fra planleggeren')).toBeInTheDocument();
        expect(screen.getByRole('checkbox', { name: 'Jeg bekrefter at jeg har lest og forstått' })).not.toBeChecked();
        expect(lagreUtkast).not.toHaveBeenCalled();
        expect(slettUtkast).not.toHaveBeenCalled();

        await userEvent.click(screen.getByText('Det planlagte barnet fra planleggeren'));
        await userEvent.click(screen.getByText('Jeg bekrefter at jeg har lest og forstått'));
        await userEvent.click(screen.getByText('Start søknaden'));

        await waitFor(() => expect(screen.getAllByText('Din situasjon')).toHaveLength(2));
        await waitFor(() => expect(lagreUtkast).toHaveBeenCalledTimes(1));
        const lagretUtkast = lagreUtkast.mock.lastCall?.[0];
        expect(lagretUtkast).toMatchObject({
            erEndringssøknad: false,
            søknadGjelderEtNyttBarn: true,
            APP_ROUTE: SøknadRoutes.SØKERSITUASJON,
            KOMMER_FRA_PLANLEGGER: true,
            OM_BARNET: {
                type: BarnType.FØDT,
                antallBarn: 1,
                fødselsdatoer: ['2026-05-05'],
                termindato: '2026-05-02',
            },
            SØKERSITUASJON: { situasjon: 'fødsel', rolle: 'far' },
            PERIODE_MED_FORELDREPENGER: '100',
            UTTAKSPLAN: importertPlan,
        });
        for (const felt of [
            'VALGT_EKSISTERENDE_SAKSNR',
            'OPPRINNELIG_UTTAKSPLAN',
            'ANNEN_FORELDER',
            'ARBEIDSFORHOLD_OG_INNTEKT',
            'UTENLANDSOPPHOLD',
        ]) {
            expect(lagretUtkast).not.toHaveProperty(felt);
        }
        expect(slettUtkast).not.toHaveBeenCalled();

        await act(() => queryClient.refetchQueries({ queryKey: mellomlagretInfoOptions().queryKey }));
        expect(screen.getAllByText('Din situasjon')).toHaveLength(2);
        expect(lagreUtkast).toHaveBeenCalledTimes(1);
        expect(slettUtkast).not.toHaveBeenCalled();

        await userEvent.click(screen.getByText('Neste steg'));
        expect(await screen.findByDisplayValue('05.05.2026')).toBeInTheDocument();
        expect(screen.getByDisplayValue('02.05.2026')).toBeInTheDocument();
        expect(screen.queryByDisplayValue('05.05.2025')).not.toBeInTheDocument();
    });

    it.each(['/', '/?planleggerData=ugyldig'])('skal gjenoppta lagret søknad uendret fra %s', async (url) => {
        const { Historie, lagreUtkast, slettUtkast } = lagOppstartshistorie(stories.MedMellomlagretSøknad, url);
        await Historie.run();

        expect(await screen.findByDisplayValue('05.05.2025')).toBeInTheDocument();
        expect(screen.getByDisplayValue('02.05.2025')).toBeInTheDocument();
        expect(screen.queryByText('Det planlagte barnet fra planleggeren')).not.toBeInTheDocument();
        expect(lagreUtkast).not.toHaveBeenCalled();
        expect(slettUtkast).not.toHaveBeenCalled();
    });

    it.each(['/', '/?planleggerData=ugyldig'])('skal gjenoppta lagret endringssøknad fra %s', async (url) => {
        const { Historie, lagreUtkast, slettUtkast } = lagOppstartshistorie(stories.MedMellomlagretEndringssøknad, url);
        await Historie.run();

        await waitFor(() => expect(screen.getAllByText('Din plan med foreldrepenger')).toHaveLength(2));
        await userEvent.click(screen.getByRole('tab', { name: 'Liste' }));
        expect(await screen.findByTestId('2025-05-05 - 2025-05-16')).toBeInTheDocument();
        expect(screen.queryByTestId('2026-05-05 - 2026-05-15')).not.toBeInTheDocument();
        expect(lagreUtkast).not.toHaveBeenCalled();
        expect(slettUtkast).not.toHaveBeenCalled();
    });

    it.each([
        { name: 'network error', response: () => HttpResponse.error() },
        { name: 'HTTP error', response: () => new HttpResponse(null, { status: 500 }) },
    ])('shows the error page when fetching the existing plan fails with a $name', async ({ response }) => {
        const { Historie, lagreUtkast, slettUtkast } = lagOppstartshistorie(
            stories.MedMellomlagretEndringssøknad.extend({
                beforeEach: [
                    ({ msw }) => {
                        msw.use(mockHttp.post('uttaksplan', response));
                    },
                ],
            }),
            '/',
        );
        await Historie.run();

        expect(
            await screen.findByText(messages['Foreldrepengesøknad.FeilVedHentingAvInformasjon'], { exact: false }),
        ).toBeInTheDocument();
        expect(screen.queryByRole('tab', { name: 'Liste' })).not.toBeInTheDocument();
        expect(lagreUtkast).not.toHaveBeenCalled();
        expect(slettUtkast).not.toHaveBeenCalled();
    });

    it('does not show the error page for a successful response without a plan', async () => {
        const { Historie } = lagOppstartshistorie(
            stories.MedMellomlagretEndringssøknad.extend({
                beforeEach: [
                    ({ msw }) => {
                        msw.use(mockHttp.post('uttaksplan', () => new HttpResponse(null, { status: 204 })));
                    },
                ],
            }),
            '/',
        );
        await Historie.run();

        expect(await screen.findByRole('tab', { name: 'Liste' })).toBeInTheDocument();
        await waitFor(() =>
            expect(queryClient.getQueriesData({ queryKey: ['UTTAKSPLAN'] })).toEqual([[expect.any(Array), null]]),
        );
        expect(
            screen.queryByText(messages['Foreldrepengesøknad.FeilVedHentingAvInformasjon'], { exact: false }),
        ).not.toBeInTheDocument();
    });

    it('skal fortsatt varsle om utdaterte registerdata uten importlenke', async () => {
        const { Historie, lagreUtkast, slettUtkast } = lagOppstartshistorie(stories.MedUtdatertEndringssøknad, '/');
        await Historie.run();

        expect(await screen.findByText('Opplysninger er endret')).toBeInTheDocument();
        expect(screen.queryByText('Det planlagte barnet fra planleggeren')).not.toBeInTheDocument();
        expect(lagreUtkast).not.toHaveBeenCalled();
        expect(slettUtkast).not.toHaveBeenCalled();
    });

    it('skal varsle skjermleser med alert når lagring feiler ved fortsett senere', async () => {
        const Historie = stories.MedMellomlagretSøknad.extend({
            beforeEach({ msw }) {
                msw.use(mockHttp.post('mellomlagring', () => new HttpResponse(null, { status: 400 })));
            },
        });
        await Historie.run();

        await userEvent.click(await screen.findByRole('button', { name: 'Fortsett senere' }));
        await userEvent.click(screen.getByRole('button', { name: 'Ok' }));

        const varsel = await screen.findByRole('alert');
        expect(varsel).toHaveTextContent(messages['Mellomlagring.FeiletVedFortsettSenere.Tittel']);
        expect(varsel).toHaveTextContent(messages['Mellomlagring.FeiletVedFortsettSenere']);

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        await userEvent.click(within(varsel).getByRole('button', { name: 'Lukk' }));
        expect(screen.queryByText(messages['Mellomlagring.FeiletVedFortsettSenere'])).not.toBeInTheDocument();
    });

    it('skal forkaste importen og lagret saksinformasjon når brukeren velger et annet barn', async () => {
        const { Historie, lagreUtkast } = lagOppstartshistorie(stories.MedMellomlagretEndringssøknad, importUrl);
        await Historie.run();

        await userEvent.click(await screen.findByText('Et annet barn'));
        await userEvent.click(screen.getByText('Jeg bekrefter at jeg har lest og forstått'));
        await userEvent.click(screen.getByText('Start søknaden'));

        await waitFor(() => expect(lagreUtkast).toHaveBeenCalledTimes(1));
        const lagretUtkast = lagreUtkast.mock.lastCall?.[0];
        expect(lagretUtkast).toMatchObject({
            erEndringssøknad: false,
            søknadGjelderEtNyttBarn: true,
            APP_ROUTE: SøknadRoutes.SØKERSITUASJON,
        });
        for (const felt of [
            'OM_BARNET',
            'UTTAKSPLAN',
            'KOMMER_FRA_PLANLEGGER',
            'VALGT_EKSISTERENDE_SAKSNR',
            'OPPRINNELIG_UTTAKSPLAN',
        ]) {
            expect(lagretUtkast).not.toHaveProperty(felt);
        }
    });

    it('skal gå videre fra den andre forelderen når uttaksplanen hentes på nytt etter gjenopptak', async () => {
        const { Historie } = lagOppstartshistorie(stories.MedMellomlagretSøknadPåAnnenForelder, '/');
        await Historie.run();

        await waitFor(() => expect(screen.getAllByText('Den andre forelderen')).toHaveLength(2));
        expect(screen.getByText('Steg 5 av 9')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Jeg kan ikke oppgi den andre forelderen'));
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Periode med foreldrepenger')).toHaveLength(2));
        await waitFor(() => expect(queryClient.isFetching({ queryKey: ['UTTAKSPLAN'] })).toBe(0));
        expect(screen.getAllByText('Periode med foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('Steg 6 av 9')).toBeInTheDocument();
    });

    it('skal ikke sjekke registerdata på nytt for opprinnelig grunnlag når vinduet får fokus', async () => {
        let returnerEndretPlan = false;
        const { Historie } = lagOppstartshistorie(
            stories.MedMellomlagretSøknadPåAnnenForelder.extend({
                beforeEach: [
                    ({ msw }) => {
                        msw.use(
                            mockHttp.post('uttaksplan', () => {
                                return HttpResponse.json({
                                    antallBarn: returnerEndretPlan ? 2 : 1,
                                    dekningsgrad: 'ÅTTI',
                                    annenPartRedigerbar: false,
                                    perioder: [],
                                } satisfies FellesUttaksplanDto);
                            }),
                        );
                    },
                ],
            }),
            '/',
        );
        await Historie.run();

        await waitFor(() => expect(screen.getAllByText('Den andre forelderen')).toHaveLength(2));

        await userEvent.click(screen.getByText('Jeg kan ikke oppgi den andre forelderen'));
        await userEvent.click(screen.getByText('Neste steg'));
        await waitFor(() => expect(screen.getAllByText('Periode med foreldrepenger')).toHaveLength(2));

        returnerEndretPlan = true;

        act(() => {
            focusManager.setFocused(false);
            focusManager.setFocused(true);
        });
        await waitFor(() => expect(queryClient.isFetching({ queryKey: ['UTTAKSPLAN'] })).toBe(0));

        expect(screen.queryByText('Opplysninger er endret')).not.toBeInTheDocument();
        expect(screen.getAllByText('Periode med foreldrepenger')).toHaveLength(2);
        focusManager.setFocused(undefined);
    });

    it('skal lagre uttaksplanen for gjeldende grunnlag og ikke vise endrede opplysninger når mellomlagringen hentes på nytt', async () => {
        let hentSisteLagredeUtkast = false;
        let antallHentingerAvUtkast = 0;
        const { Historie, lagreUtkast } = lagOppstartshistorie(
            stories.MedMellomlagretSøknadPåAnnenForelder.extend({
                beforeEach: [
                    ({ msw }) => {
                        msw.use(
                            mockHttp.post('uttaksplan', async ({ request }) => {
                                const { annenPartFødselsnummer } = await request.json();
                                return HttpResponse.json({
                                    antallBarn: annenPartFødselsnummer ? 1 : 2,
                                    dekningsgrad: 'ÅTTI',
                                    annenPartRedigerbar: false,
                                    perioder: [],
                                } satisfies FellesUttaksplanDto);
                            }),
                            mockHttp.get('mellomlagring', () => {
                                if (!hentSisteLagredeUtkast) {
                                    return;
                                }
                                antallHentingerAvUtkast++;
                                return HttpResponse.json(lagreUtkast.mock.lastCall?.[0]);
                            }),
                        );
                    },
                ],
            }),
            '/',
        );
        await Historie.run();

        await waitFor(() => expect(screen.getAllByText('Den andre forelderen')).toHaveLength(2));

        await userEvent.click(screen.getByText('Jeg kan ikke oppgi den andre forelderen'));
        await userEvent.click(screen.getByText('Neste steg'));
        await waitFor(() => expect(screen.getAllByText('Periode med foreldrepenger')).toHaveLength(2));
        await waitFor(() => expect(queryClient.isFetching({ queryKey: ['UTTAKSPLAN'] })).toBe(0));
        await userEvent.click(screen.getByText('Forrige steg'));
        await waitFor(() => expect(screen.getAllByText('Den andre forelderen')).toHaveLength(2));
        await waitFor(() => expect(lagreUtkast.mock.lastCall?.[0].fellesUttaksplan?.antallBarn).toBe(2));

        hentSisteLagredeUtkast = true;

        act(() => {
            focusManager.setFocused(false);
            focusManager.setFocused(true);
        });
        await waitFor(() => expect(antallHentingerAvUtkast).toBe(1));
        await waitFor(() => expect(queryClient.isFetching()).toBe(0));

        expect(screen.queryByText('Opplysninger er endret')).not.toBeInTheDocument();
        expect(screen.getAllByText('Den andre forelderen')).toHaveLength(2);
        focusManager.setFocused(undefined);
    });

    it('skal gå raskeste vei gjennom applikasjonen som far', async () => {
        await SøkerErMann.run();

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Et annet barn'));
        await userEvent.click(screen.getByText('Jeg bekrefter at jeg har lest og forstått'));
        await userEvent.click(screen.getByText('Start søknaden'));

        await waitFor(() => expect(screen.getAllByText('Din situasjon')).toHaveLength(2));
        expect(screen.getByText('Steg 1 av 9')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Fødsel'));
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Barnet')).toHaveLength(2));
        expect(await screen.findAllByText('Barnet')).toHaveLength(2);
        expect(screen.getByText('Steg 2 av 9')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ja'));
        await userEvent.click(screen.getByText('Ett barn'));
        const termindato = screen.getByLabelText('Hva var termindatoen?');
        await userEvent.type(termindato, dayjs().subtract(20, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(termindato);
        const fødselsdato = screen.getByLabelText('Når ble barnet født?');
        await userEvent.type(fødselsdato, dayjs().subtract(20, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fødselsdato);
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Bo i utlandet')).toHaveLength(2));
        expect(screen.getByText('Steg 3 av 9')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Jeg har bodd i Norge'));
        await userEvent.click(screen.getByText('Jeg skal bo i Norge'));
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Arbeidsforhold og inntekt')).toHaveLength(2));
        expect(screen.getByText('Steg 4 av 9')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Den andre forelderen')).toHaveLength(2));
        expect(screen.getByText('Steg 5 av 9')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Jeg kan ikke oppgi den andre forelderen'));
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Periode med foreldrepenger')).toHaveLength(2));
        expect(screen.getByText('Steg 6 av 9')).toBeInTheDocument();
        await userEvent.click(screen.getByText('75 uker med 100 prosent foreldrepenger'));
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Fordeling av foreldrepenger')).toHaveLength(2));
        expect(screen.getByText('Steg 7 av 9')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Da barnet ble født'));
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Din plan med foreldrepenger')).toHaveLength(2));
        expect(screen.getByText('Steg 8 av 9')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Oppsummering')).toHaveLength(2));
        expect(screen.getByText('Steg 9 av 9')).toBeInTheDocument();

        // Stegvelger: hopp frå Oppsummering (steg 9) tilbake til Bo i utlandet (steg 3) via stegvelgar
        await userEvent.click(screen.getByText('Vis alle steg'));
        await userEvent.click(screen.getByText('Bo i utlandet'));
        await waitFor(() => expect(screen.getAllByText('Bo i utlandet')).toHaveLength(2));
        expect(screen.getByText('Steg 3 av 9')).toBeInTheDocument();

        // Stegvelger: hopp frå Bo i utlandet (steg 3) tilbake til Din situasjon (steg 1) via stegvelgar
        await userEvent.click(screen.getByText('Vis alle steg'));
        await userEvent.click(screen.getByText('Din situasjon'));
        await waitFor(() => expect(screen.getAllByText('Din situasjon')).toHaveLength(2));
        expect(screen.getByText('Steg 1 av 9')).toBeInTheDocument();

        // Forrige steg frå steg 1 → Velkommen
        await userEvent.click(screen.getByText('Forrige steg'));
        expect(screen.getByText('Hvilket barn gjelder søknaden din?')).toBeInTheDocument();
    });

    it('skal gå raskeste vei gjennom applikasjonen som mor', async () => {
        await SøkerErKvinne.run();

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Et annet barn'));
        await userEvent.click(screen.getByText('Jeg bekrefter at jeg har lest og forstått'));
        await userEvent.click(screen.getByText('Start søknaden'));

        await waitFor(() => expect(screen.getAllByText('Din situasjon')).toHaveLength(2));
        expect(screen.getByText('Steg 1 av 9')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Fødsel'));
        await userEvent.click(screen.getByText('Mor'));
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Barnet')).toHaveLength(2));
        expect(screen.getByText('Steg 2 av 9')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ja'));
        await userEvent.click(screen.getByText('Ett barn'));
        const termindato = screen.getByLabelText('Hva var termindatoen?');
        await userEvent.type(termindato, dayjs().subtract(20, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(termindato);
        const fødselsdato = screen.getByLabelText('Når ble barnet født?');
        await userEvent.type(fødselsdato, dayjs().subtract(20, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fødselsdato);
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Bo i utlandet')).toHaveLength(2));
        expect(screen.getByText('Steg 3 av 9')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Jeg har bodd i Norge'));
        await userEvent.click(screen.getByText('Jeg skal bo i Norge'));
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Arbeidsforhold og inntekt')).toHaveLength(2));
        expect(screen.getByText('Steg 4 av 9')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Den andre forelderen')).toHaveLength(2));
        expect(screen.getByText('Steg 5 av 9')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Jeg kan ikke oppgi den andre forelderen'));
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Periode med foreldrepenger')).toHaveLength(2));
        expect(screen.getByText('Steg 6 av 9')).toBeInTheDocument();
        await userEvent.click(screen.getByText('75 uker med 100 prosent foreldrepenger'));
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Fordeling av foreldrepenger')).toHaveLength(2));
        expect(screen.getByText('Steg 7 av 9')).toBeInTheDocument();
        await userEvent.click(screen.getByText(/Tre uker før fødsel fra/));
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Din plan med foreldrepenger')).toHaveLength(2));
        expect(screen.getByText('Steg 8 av 9')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Oppsummering')).toHaveLength(2));
        expect(screen.getByText('Steg 9 av 9')).toBeInTheDocument();
    });

    it('skal forhåndsutfylle adopsjon fra planleggeren uten å svare på stebarnsadopsjon', async () => {
        const adopsjonUrl = `/?${new URLSearchParams({
            planleggerData: compressToUrl(
                JSON.stringify({
                    OM_BARNET: {
                        erFødsel: false,
                        antallBarn: '2',
                        overtakelsesdato: '2026-05-05',
                        fødselsdato: '2024-01-10',
                    },
                    HVOR_LANG_PERIODE: { dekningsgrad: '100' },
                }),
            ),
        })}`;
        const { Historie } = lagOppstartshistorie(stories.SøkerErKvinne, adopsjonUrl);

        await Historie.run();

        await userEvent.click(await screen.findByText('Det planlagte barnet fra planleggeren'));
        await userEvent.click(screen.getByText('Jeg bekrefter at jeg har lest og forstått'));
        await userEvent.click(screen.getByText('Start søknaden'));

        await waitFor(() => expect(screen.getAllByText('Din situasjon')).toHaveLength(2));
        expect(screen.getByLabelText('Adopsjon')).toBeChecked();
        await userEvent.click(screen.getByText('Mor'));
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Barnet')).toHaveLength(2));
        expect(await screen.findByDisplayValue('05.05.2026')).toBeInTheDocument();
        expect(screen.getByDisplayValue('10.01.2024')).toBeInTheDocument();
        expect(screen.getByLabelText('To barn')).toBeChecked();
        const stebarnsadopsjon = screen.getByRole('radiogroup', { name: 'Gjelder søknaden din stebarnsadopsjon?' });
        expect(within(stebarnsadopsjon).getByLabelText('Ja')).not.toBeChecked();
        expect(within(stebarnsadopsjon).getByLabelText('Nei')).not.toBeChecked();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findAllByText('Du må oppgi om søknaden gjelder stebarnsadopsjon')).not.toHaveLength(0);
        expect(screen.getAllByText('Barnet')).toHaveLength(2);
    });

    it('skal gå gjennom applikasjonen med forhåndsutfylte data fra planleggeren', async () => {
        const planleggerData = PLANLEGGER_DATA;

        const SøkerErKvinneMedPlanleggerData = stories.SøkerErKvinne.extend({
            render: () => (
                <MemoryRouter initialEntries={[`/?planleggerData=${planleggerData}`]}>
                    <AppContainer />
                </MemoryRouter>
            ),
        });

        await SøkerErKvinneMedPlanleggerData.run();

        // Front page - verify planned child option appears
        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Det planlagte barnet fra planleggeren')).toBeInTheDocument();

        // Select planned child option and start
        await userEvent.click(screen.getByText('Det planlagte barnet fra planleggeren'));
        await userEvent.click(screen.getByText('Jeg bekrefter at jeg har lest og forstått'));
        await userEvent.click(screen.getByText('Start søknaden'));

        // Step 1: SØKERSITUASJON
        await waitFor(() => expect(screen.getAllByText('Din situasjon')).toHaveLength(2));
        expect(screen.getByText('Steg 1 av 8')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Fødsel'));
        await userEvent.click(screen.getByText('Mor'));
        await userEvent.click(screen.getByText('Neste steg'));

        // Step 2: OM_BARNET - verify pre-filled dates
        await waitFor(() => expect(screen.getAllByText('Barnet')).toHaveLength(2));
        expect(screen.getByText('Steg 2 av 8')).toBeInTheDocument();
        await waitFor(() => {
            const fødselsdato = screen.getByDisplayValue('05.05.2026');
            expect(fødselsdato).toBeInTheDocument();
        });
        const termindato = screen.getByDisplayValue('02.05.2026');
        expect(termindato).toBeInTheDocument();
        await userEvent.click(screen.getByText('Neste steg'));

        // Step 3: BO_I_UTLANDET
        await waitFor(() => expect(screen.getAllByText('Bo i utlandet')).toHaveLength(2));
        expect(screen.getByText('Steg 3 av 8')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Jeg har bodd i Norge'));
        await userEvent.click(screen.getByText('Jeg skal bo i Norge'));
        await userEvent.click(screen.getByText('Neste steg'));

        // Step 4: ARBEIDSFORHOLD_OG_INNTEKT
        await waitFor(() => expect(screen.getAllByText('Arbeidsforhold og inntekt')).toHaveLength(2));
        expect(screen.getByText('Steg 4 av 8')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Neste steg'));

        // Step 5: DEN_ANDRE_FORELDEREN
        await waitFor(() => expect(screen.getAllByText('Den andre forelderen')).toHaveLength(2));
        expect(screen.getByText('Steg 5 av 8')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Jeg kan ikke oppgi den andre forelderen'));
        await userEvent.click(screen.getByText('Neste steg'));

        // Step 6: PERIODE_MED_FORELDREPENGER - verify 100 % pre-selected
        await waitFor(() => expect(screen.getAllByText('Periode med foreldrepenger')).toHaveLength(2));
        expect(screen.getByText('Steg 6 av 8')).toBeInTheDocument();
        expect(screen.getByDisplayValue('100')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Neste steg'));

        // Step 7: UTTAKSPLAN (FORDELING hidden)
        await waitFor(() => expect(screen.getAllByText('Din plan med foreldrepenger')).toHaveLength(2));
        expect(screen.getByText('Steg 7 av 8')).toBeInTheDocument();
        // Switch to list view to verify all planlegger periods are rendered
        await userEvent.click(screen.getByRole('tab', { name: 'Liste' }));

        // Row 1 — MOR: Foreldrepenger før fødsel (P1 alone, before fødsel)
        const row1 = screen.getByTestId('2026-04-14 - 2026-05-04');
        expect(within(row1).getByText(/14\. april 26/)).toBeInTheDocument();
        expect(within(row1).getByText(/04\. mai 26/)).toBeInTheDocument();

        // Fødselsdato row (familiehendelse, "Fødsel" label appears twice via responsive Hide/Show)
        const fødselRow = screen.getByTestId('2026-05-05 - 2026-05-05');
        expect(within(fødselRow).getAllByText('Fødsel')).toHaveLength(2);
        expect(within(fødselRow).getByText(/05\. mai 26/)).toBeInTheDocument();

        // Row 2 — MOR: Mødrekvote (P2) + Fellesperiode (P3) grouped
        const row2 = screen.getByTestId('2026-05-05 - 2026-11-09');
        expect(within(row2).getByText(/05\. mai 26/)).toBeInTheDocument();
        expect(within(row2).getByText(/09\. nov/)).toBeInTheDocument();

        // Row 3 — FAR_MEDMOR: Fedrekvote (P4 alone)
        const row3 = screen.getByTestId('2026-11-10 - 2026-11-13');
        expect(within(row3).getByText(/10\. nov/)).toBeInTheDocument();
        expect(within(row3).getByText(/13\. nov/)).toBeInTheDocument();

        // Row 4 — MOR: Utsettelse lovbestemt ferie (P5 alone; utsettelse always gets its own row)
        const row4 = screen.getByTestId('2026-11-16 - 2026-11-27');
        expect(within(row4).getAllByText('Ferie')).toHaveLength(2);
        expect(within(row4).getByText(/16\. nov/)).toBeInTheDocument();
        expect(within(row4).getByText(/27\. nov/)).toBeInTheDocument();

        // Row 5 — FAR_MEDMOR: Fedrekvote (P6) + Fellesperiode med morsAktivitet (P7) grouped
        const row5 = screen.getByTestId('2026-11-30 - 2027-03-22');
        expect(within(row5).getByText(/30\. nov/)).toBeInTheDocument();
        expect(within(row5).getByText(/22\. mars/)).toBeInTheDocument();

        await userEvent.click(screen.getByText('Neste steg'));

        // Step 8: OPPSUMMERING
        await waitFor(() => expect(screen.getAllByText('Oppsummering')).toHaveLength(2));
        expect(screen.getByText('Steg 8 av 8')).toBeInTheDocument();
    });

    it('skal fordele periodene fra planleggeren etter søkers forelder når far søker', async () => {
        const SøkerErMannMedPlanleggerData = stories.SøkerErMann.extend({
            beforeEach({ msw }) {
                msw.use(mockHttp.post('uttaksplan', () => new HttpResponse(null, { status: 204 })));
            },
            render: () => (
                <MemoryRouter initialEntries={[`/?planleggerData=${PLANLEGGER_DATA}`]}>
                    <AppContainer />
                </MemoryRouter>
            ),
        });
        const kyPost = vi.spyOn(ky, 'post');

        await SøkerErMannMedPlanleggerData.run();

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Det planlagte barnet fra planleggeren'));
        await userEvent.click(screen.getByText('Jeg bekrefter at jeg har lest og forstått'));
        await userEvent.click(screen.getByText('Start søknaden'));

        await waitFor(() => expect(screen.getAllByText('Din situasjon')).toHaveLength(2));
        await userEvent.click(screen.getByText('Fødsel'));
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Barnet')).toHaveLength(2));
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Bo i utlandet')).toHaveLength(2));
        await userEvent.click(screen.getByText('Jeg har bodd i Norge'));
        await userEvent.click(screen.getByText('Jeg skal bo i Norge'));
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Arbeidsforhold og inntekt')).toHaveLength(2));
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Den andre forelderen')).toHaveLength(2));
        await userEvent.type(screen.getByLabelText('Fornavnet til den andre forelderen'), 'Hanne');
        await userEvent.type(screen.getByLabelText('Etternavnet til den andre forelderen'), 'Mygg');
        await userEvent.type(
            screen.getByLabelText('Fødselsnummer eller D-nummer til den andre forelderen'),
            '02520489226',
        );
        await waitFor(() => expect(screen.getAllByText('Ja')).toHaveLength(3));
        const jaRadios = screen.getAllByText('Ja');
        await userEvent.click(jaRadios[0]!);
        await userEvent.click(jaRadios[1]!);
        await userEvent.click(jaRadios[2]!);
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Periode med foreldrepenger')).toHaveLength(2));
        await userEvent.click(screen.getByText('Neste steg'));

        await waitFor(() => expect(screen.getAllByText('Din plan med foreldrepenger')).toHaveLength(2));
        await userEvent.click(screen.getByRole('tab', { name: 'Liste' }));

        expect(
            within(screen.getByTestId('2026-04-14 - 2026-05-04')).getAllByText('Hanne har foreldrepenger'),
        ).not.toHaveLength(0);
        expect(
            within(screen.getByTestId('2026-05-05 - 2026-11-09')).getAllByText('Hanne har foreldrepenger'),
        ).not.toHaveLength(0);
        expect(
            within(screen.getByTestId('2026-11-10 - 2026-11-13')).getAllByText('Tapper har foreldrepenger'),
        ).not.toHaveLength(0);
        expect(
            within(screen.getByTestId('2026-11-30 - 2027-03-22')).getAllByText('Tapper har foreldrepenger'),
        ).not.toHaveLength(0);

        const sisteMellomlagretUttaksplan = kyPost.mock.calls
            .filter(([url]) => url === API_URLS.mellomlagring)
            .map(([, options]) => (options?.json as { UTTAKSPLAN?: UttakPeriodeDto[] }).UTTAKSPLAN)
            .at(-1);

        expect(sisteMellomlagretUttaksplan?.map((p) => [p.fom, p.søker?.forelder, p.annenPart?.forelder])).toEqual([
            ['2026-04-14', undefined, 'MOR'],
            ['2026-05-05', undefined, 'MOR'],
            ['2026-08-18', undefined, 'MOR'],
            ['2026-11-10', 'FAR_MEDMOR', undefined],
            ['2026-11-16', undefined, 'MOR'],
            ['2026-11-30', 'FAR_MEDMOR', undefined],
            ['2027-02-23', 'FAR_MEDMOR', undefined],
        ]);
    });

    it('skal vise varsel om utdaterte opplysninger dersom valgt sak for endringssøknad mangler etter oppdatering', async () => {
        let gjeldendeSaker = saker;
        const { Historie } = lagOppstartshistorie(
            stories.MedMellomlagretEndringssøknad.extend({
                beforeEach: [
                    ({ msw }) => {
                        msw.use(mockHttp.get('saker', () => HttpResponse.json(gjeldendeSaker)));
                    },
                ],
            }),
            '/',
        );

        await Historie.run();

        await waitFor(() => expect(screen.getAllByText('Din plan med foreldrepenger')).toHaveLength(2));

        gjeldendeSaker = { ...saker, foreldrepenger: [] };
        act(() => {
            focusManager.setFocused(false);
            focusManager.setFocused(true);
        });

        expect(await screen.findByText('Opplysninger er endret')).toBeInTheDocument();
        focusManager.setFocused(undefined);
    });

    it('skal vise varsel om utdaterte opplysninger dersom innlogget bruker bytter i samme økt', async () => {
        let gjeldendeSøkerinfo = søkerinfo;
        const { Historie, slettUtkast } = lagOppstartshistorie(
            stories.SøkerErMann.extend({
                beforeEach: [
                    ({ msw }) => {
                        msw.use(mockHttp.get('søkerInfo', () => HttpResponse.json(gjeldendeSøkerinfo)));
                    },
                ],
            }),
            '/',
        );

        await Historie.run();

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();

        gjeldendeSøkerinfo = { ...søkerinfo, fnr: '22222222222' };
        act(() => {
            focusManager.setFocused(false);
            focusManager.setFocused(true);
        });

        expect(await screen.findByText('Opplysninger er endret')).toBeInTheDocument();
        expect(slettUtkast).not.toHaveBeenCalled();
        focusManager.setFocused(undefined);
    });
});
