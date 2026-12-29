import { composeStory } from '@storybook/react-vite';
import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContextDataType } from 'appData/FpDataContext';
import { saker } from 'storybookData/saker';

import { UttakDto, UttakPeriodeDto } from '@navikt/fp-types';

import * as stories from './UttaksplanSteg.stories';

const infoTekst = [
    'I denne søknaden søker du bare for deg selv.',
    'Den andre forelderen må bekrefte sin del av planen i sin egen søknad.',
].join(' ');

const finnTilbakestillValg = async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Endre planen' }));
    return screen.findByRole('menuitem', { name: /Tilbakestill plan/ });
};

const {
    FødselMorOgFarBeggeHarRett,
    FødselMorOgFarBeggeHarRettAnnenPartTomtVedtak,
    FødselMorOgFarKunMorHarRett,
    FødselFarBeggeHarRettStarterPåTermin,
    NySøknadFørVedtakMedEksisterendeSak,
    FødselMorOgFarBeggeHarRettOverførtFraPlanlegger,
    FødselFarAleneOmOmsorgKunAnnenPartsPerioder,
    FødselFarSøkerEtterAtMorHarSøkt,
} = stories;

describe('<UttaksplanSteg>', () => {
    // Storybook avmonterer en story først når neste story kjøres. Uten dette står den siste storyen
    // montert når jsdom rives ned, og ventende timere (f.eks. i Aksel Tabs) feiler med «window is not defined».
    afterAll(async () => {
        await composeStory({}, {}).load();
    });

    describe('automatisk justering i endringssøknad før fødsel', () => {
        const innvilgetResultat = {
            innvilget: true,
            trekkerDager: true,
            trekkerMinsterett: false,
            årsak: 'ANNET',
        } as const;
        const fedrekvote: UttakDto = {
            forelder: 'FAR_MEDMOR',
            kontoType: 'FEDREKVOTE',
            samtidigUttak: 100,
            flerbarnsdager: false,
        };
        const terminperiode: UttakPeriodeDto = {
            fom: '2024-07-01',
            tom: '2024-07-12',
            søker: fedrekvote,
        };
        const justeringsspørsmål = /ønsker du at vi endrer den til å starte fra fødselsdato/;

        it('skal ta med uendrede farsperioder og fjerne tidligere ja når planen ikke kan justeres', async () => {
            const gåTilNesteSide = vi.fn();

            await act(() =>
                FødselFarBeggeHarRettStarterPåTermin.run({
                    args: {
                        ...FødselFarBeggeHarRettStarterPåTermin.composed.args,
                        erEndringssøknad: true,
                        harJustertUttakVedFødsel: true,
                        gåTilNesteSide,
                        uttaksplan: [
                            terminperiode,
                            {
                                fom: '2024-07-22',
                                tom: '2024-07-26',
                                søker: { ...fedrekvote, resultat: innvilgetResultat },
                            },
                        ],
                    },
                }),
            );

            expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);
            expect(screen.queryByRole('radiogroup', { name: justeringsspørsmål })).not.toBeInTheDocument();

            await userEvent.click(screen.getByRole('button', { name: 'Neste steg' }));

            expect(gåTilNesteSide).toHaveBeenCalledWith({
                type: 'update',
                key: ContextDataType.HAR_JUSTERT_UTTAK_VED_FØDSEL,
                data: undefined,
            });
        });

        it('skal ikke telle mors uendrede perioder i infoteksten når far svarer ja', async () => {
            const gåTilNesteSide = vi.fn();
            const mødrekvote: UttakDto = {
                forelder: 'MOR',
                kontoType: 'MØDREKVOTE',
                flerbarnsdager: false,
                resultat: innvilgetResultat,
            };

            await act(() =>
                FødselFarBeggeHarRettStarterPåTermin.run({
                    args: {
                        ...FødselFarBeggeHarRettStarterPåTermin.composed.args,
                        erEndringssøknad: true,
                        gåTilNesteSide,
                        uttaksplan: [
                            { ...terminperiode, annenPart: mødrekvote },
                            { fom: '2024-07-15', tom: '2024-08-09', annenPart: mødrekvote },
                        ],
                    },
                }),
            );

            const spørsmål = await screen.findByRole('radiogroup', { name: justeringsspørsmål });
            await userEvent.click(within(spørsmål).getByRole('radio', { name: 'Ja' }));

            expect(
                screen.queryByText(/Vi kan ikke automatisk endre disse periodene når barnet blir født/),
            ).not.toBeInTheDocument();

            await userEvent.click(screen.getByRole('button', { name: 'Neste steg' }));

            expect(gåTilNesteSide).toHaveBeenCalledWith({
                type: 'update',
                key: ContextDataType.HAR_JUSTERT_UTTAK_VED_FØDSEL,
                data: true,
            });
        });

        it('skal beholde tidligere ja når terminperioden er uendret og far endrer en senere periode', async () => {
            const gåTilNesteSide = vi.fn();

            await act(() =>
                FødselFarBeggeHarRettStarterPåTermin.run({
                    args: {
                        ...FødselFarBeggeHarRettStarterPåTermin.composed.args,
                        erEndringssøknad: true,
                        harJustertUttakVedFødsel: true,
                        gåTilNesteSide,
                        uttaksplan: [
                            { ...terminperiode, søker: { ...fedrekvote, resultat: innvilgetResultat } },
                            {
                                fom: '2024-09-02',
                                tom: '2024-09-13',
                                søker: { ...fedrekvote, samtidigUttak: undefined },
                            },
                        ],
                    },
                }),
            );

            const spørsmål = await screen.findByRole('radiogroup', { name: justeringsspørsmål });
            expect(within(spørsmål).getByRole('radio', { name: 'Ja' })).toBeChecked();

            await userEvent.click(screen.getByRole('button', { name: 'Neste steg' }));

            expect(gåTilNesteSide).toHaveBeenCalledWith({
                type: 'update',
                key: ContextDataType.HAR_JUSTERT_UTTAK_VED_FØDSEL,
                data: true,
            });
        });
    });

    it('skal vise feilmelding når en sletter alle perioder og prøver å gå videre', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        await act(() =>
            FødselMorOgFarBeggeHarRett.run({
                args: {
                    ...FødselMorOgFarBeggeHarRett.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );

        expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);

        const juni = screen.getByTestId('year:2024;month:5');

        // Start redigeringsmodus
        await userEvent.click(within(juni).getByTestId('day:10;dayColor:BLUE'));

        // Lukk aksjonspanel for dag
        await userEvent.click(within(juni).getByTestId('day:10;dayColor:DARKBLUE'));

        await userEvent.click(screen.getByText('Fjern alt'));

        expect(await screen.findByText('Ønsker du å fjerne alt som er lagt til?')).toBeInTheDocument();
        const modal = screen.getByRole('dialog');
        await userEvent.click(within(modal).getByText('Fjern alt'));

        // Vent til modalen er heilt lukka. Medan ho animerer ut er bakgrunnen
        // aria-hidden, så knappar/element bak modalen finst ikkje i tilgjengelegheitstreet.
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findByText('Du har ikke lagt til noen perioder i planen')).toBeInTheDocument();
    });

    it.each([
        { beskrivelse: 'stoppe når mor bruker én dag mer enn mødrekvoten', tom: '2024-10-14', erOvertrukket: true },
        { beskrivelse: 'gå videre når mor bruker nøyaktig hele mødrekvoten', tom: '2024-10-11', erOvertrukket: false },
    ])('skal $beskrivelse', async ({ tom, erOvertrukket }) => {
        const gåTilNesteSide = vi.fn();

        await act(() =>
            FødselMorOgFarBeggeHarRett.run({
                args: {
                    ...FødselMorOgFarBeggeHarRett.composed.args,
                    gåTilNesteSide,
                    uttaksplan: [
                        {
                            fom: '2024-07-01',
                            tom,
                            søker: { forelder: 'MOR', kontoType: 'MØDREKVOTE', flerbarnsdager: false },
                        },
                    ],
                },
            }),
        );

        expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);
        await userEvent.click(screen.getByRole('button', { name: 'Neste steg' }));

        expect(screen.queryAllByText('Du har lagt til for mange dager i planen')).toHaveLength(erOvertrukket ? 1 : 0);
        expect(gåTilNesteSide.mock.calls.some(([action]) => action.key === ContextDataType.APP_ROUTE)).toBe(
            !erOvertrukket,
        );
    });

    it('skal bare vise gult varsel når søker mangler graderingsaktivitet og prøver å gå videre', async () => {
        const gåTilNesteSide = vi.fn();
        const varseltekst = 'Du må velge hvor du skal jobbe samtidig som du har foreldrepenger i de markerte periodene';

        await act(() =>
            FødselFarSøkerEtterAtMorHarSøkt.run({
                args: {
                    ...FødselFarSøkerEtterAtMorHarSøkt.composed.args,
                    gåTilNesteSide,
                    uttaksplan: [
                        {
                            fom: '2024-08-05',
                            tom: '2024-08-09',
                            søker: {
                                forelder: 'FAR_MEDMOR',
                                kontoType: 'FEDREKVOTE',
                                gradering: { arbeidstidprosent: 50 },
                                flerbarnsdager: false,
                            },
                        },
                    ],
                },
            }),
        );

        expect(await screen.findByText(varseltekst)).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Neste steg' }));

        expect(screen.getAllByText(varseltekst)).toHaveLength(1);
        expect(gåTilNesteSide.mock.calls.some(([action]) => action.key === ContextDataType.APP_ROUTE)).toBe(false);
    });

    it('skal bare vise gult varsel når søker mangler mors aktivitet og prøver å gå videre', async () => {
        const gåTilNesteSide = vi.fn();
        const varseltekst = 'Du må fylle ut informasjon om mors aktivitet i de markerte periodene';

        await act(() =>
            FødselFarSøkerEtterAtMorHarSøkt.run({
                args: {
                    ...FødselFarSøkerEtterAtMorHarSøkt.composed.args,
                    gåTilNesteSide,
                    uttaksplan: [
                        {
                            fom: '2024-08-05',
                            tom: '2024-08-09',
                            søker: {
                                forelder: 'FAR_MEDMOR',
                                kontoType: 'FELLESPERIODE',
                                flerbarnsdager: false,
                            },
                        },
                    ],
                },
            }),
        );

        expect(await screen.findByText(varseltekst)).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Neste steg' }));

        expect(screen.getAllByText(varseltekst)).toHaveLength(1);
        expect(gåTilNesteSide.mock.calls.some(([action]) => action.key === ContextDataType.APP_ROUTE)).toBe(false);
    });

    it('skal generere uttaksplan og gå videre når annen part har et vedtak med tomme perioder', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        await act(() =>
            FødselMorOgFarBeggeHarRettAnnenPartTomtVedtak.run({
                args: {
                    ...FødselMorOgFarBeggeHarRettAnnenPartTomtVedtak.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );

        // Planen er lastet med perioder (ikke tom)
        expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);
        expect(screen.queryByText('Du har ikke lagt til noen perioder i planen')).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Neste steg'));

        // Ingen feilmelding om tom plan
        expect(screen.queryByText('Du har ikke lagt til noen perioder i planen')).not.toBeInTheDocument();

        // Uttaksplanen ble lagret med innhold
        const uttaksplanAction = gåTilNesteSide.mock.calls.find(
            ([action]) => action.key === ContextDataType.UTTAKSPLAN,
        );
        expect(uttaksplanAction).toBeDefined();
        expect((uttaksplanAction![0].data as unknown[]).length).toBeGreaterThan(0);
    });

    it('skal kunne gå videre uten å endre planen når standardforslaget er gyldig', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        await act(() =>
            FødselMorOgFarBeggeHarRett.run({
                args: {
                    ...FødselMorOgFarBeggeHarRett.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );

        expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);

        await userEvent.click(screen.getByText('Neste steg'));

        // Valideringen skal ikke blokkere når standardforslaget har perioder
        expect(screen.queryByText('Du har ikke lagt til noen perioder i planen')).not.toBeInTheDocument();

        // Uttaksplanen ble lagret med innhold
        const uttaksplanAction = gåTilNesteSide.mock.calls.find(
            ([action]) => action.key === ContextDataType.UTTAKSPLAN,
        );
        expect(uttaksplanAction).toBeDefined();
        expect((uttaksplanAction![0].data as unknown[]).length).toBeGreaterThan(0);
    });

    it('skal skjule info-teksten når annen forelder ikke har rett', async () => {
        await act(() => FødselMorOgFarKunMorHarRett.run());

        expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);
        expect(screen.queryByText(infoTekst)).not.toBeInTheDocument();
    });

    it('skal vise TilbakestillPlanModal og lukke uten endring ved avbryt', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        await act(() =>
            FødselMorOgFarBeggeHarRett.run({
                args: {
                    ...FødselMorOgFarBeggeHarRett.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );

        expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);

        // Gå til redigeringsmodus
        await userEvent.click(screen.getByText('Start redigering'));
        await userEvent.click(screen.getByRole('tab', { name: 'Liste' }));

        // Fjern alt for å aktivere 'Tilbakestill plan'-knappen
        await userEvent.click(screen.getByText('Fjern alt'));
        expect(await screen.findByText('Ønsker du å fjerne alt som er lagt til?')).toBeInTheDocument();
        const fjernAltModal = screen.getByRole('dialog');
        await userEvent.click(within(fjernAltModal).getByText('Fjern alt'));

        // Vent til 'Fjern alt'-modalen er heilt lukka før vi klikkar bakgrunnsknappen.
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

        // Klikk på 'Tilbakestill plan'
        await userEvent.click(await finnTilbakestillValg());
        expect(await screen.findByText('Ønsker du å tilbakestille planen?')).toBeInTheDocument();

        // Avbryt lukker modalen uten å tilbakestille
        await userEvent.click(screen.getByText('Avbryt'));

        // Vent til modalen er heilt lukka før vi sjekkar bakgrunnsknappen.
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

        // Tilbakestill-knappen er fortsatt aktiv (planen er ikke tilbakestilt)
        expect(await finnTilbakestillValg()).not.toHaveAttribute('aria-disabled', 'true');
    });

    it('skal tilbakestille planen ved bekreftelse i TilbakestillPlanModal', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        await act(() =>
            FødselMorOgFarBeggeHarRett.run({
                args: {
                    ...FødselMorOgFarBeggeHarRett.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );

        expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);

        // Gå til redigeringsmodus
        await userEvent.click(screen.getByText('Start redigering'));
        await userEvent.click(screen.getByRole('tab', { name: 'Liste' }));

        // Fjern alt for å aktivere 'Tilbakestill plan'-knappen
        await userEvent.click(screen.getByText('Fjern alt'));
        expect(await screen.findByText('Ønsker du å fjerne alt som er lagt til?')).toBeInTheDocument();
        const fjernAltModal2 = screen.getByRole('dialog');
        await userEvent.click(within(fjernAltModal2).getByText('Fjern alt'));

        // Vent til 'Fjern alt'-modalen er heilt lukka før vi klikkar bakgrunnsknappen.
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

        // Klikk på 'Tilbakestill plan'
        await userEvent.click(await finnTilbakestillValg());
        expect(await screen.findByText('Ønsker du å tilbakestille planen?')).toBeInTheDocument();

        // Bekreft tilbakestilling
        await userEvent.click(screen.getByRole('button', { name: 'Tilbakestill' }));

        // Vent til modalen er heilt lukka før vi sjekkar bakgrunnsknappen.
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

        // Tilbakestill-knappen er nå deaktivert (planen er tilbakestilt til standardforslaget)
        expect(await finnTilbakestillValg()).toHaveAttribute('aria-disabled', 'true');
    });

    it('TFP-6962: skal kunne gå videre med forhåndsutfylt plan fra eksisterende sak når det er en ny søknad (ikke endringssøknad)', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        await act(() =>
            NySøknadFørVedtakMedEksisterendeSak.run({
                args: {
                    ...NySøknadFørVedtakMedEksisterendeSak.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );

        expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);

        await userEvent.click(screen.getByText('Neste steg'));

        // Skal IKKE blokkere med endringssøknad-feilmeldingen for en ny søknad
        expect(screen.queryByText('Du må gjøre en endring for å kunne søke om endring')).not.toBeInTheDocument();

        // Navigasjon til neste steg skal ha skjedd
        const navigasjonsAction = gåTilNesteSide.mock.calls.find(
            ([action]) => action.key === ContextDataType.APP_ROUTE,
        );
        expect(navigasjonsAction).toBeDefined();
    });

    it('TFP-6962: skal fortsatt vise endringssøknad-feilmelding når det faktisk er en endringssøknad uten nye perioder', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        await act(() =>
            NySøknadFørVedtakMedEksisterendeSak.run({
                args: {
                    ...NySøknadFørVedtakMedEksisterendeSak.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                    erEndringssøknad: true,
                },
            }),
        );

        expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);

        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findByText('Du må gjøre en endring for å kunne søke om endring')).toBeInTheDocument();
    });

    it('skal stoppe endringssøknad når søker har fjernet alle sine perioder med "Fjern alt"', async () => {
        const gåTilNesteSide = vi.fn();

        await act(() =>
            NySøknadFørVedtakMedEksisterendeSak.run({
                args: {
                    ...NySøknadFørVedtakMedEksisterendeSak.composed.args,
                    gåTilNesteSide,
                    erEndringssøknad: true,
                    opprinneligUttaksplan: {
                        saksnummer: NySøknadFørVedtakMedEksisterendeSak.composed.args.valgtEksisterendeSaksnr!,
                        perioder: NySøknadFørVedtakMedEksisterendeSak.composed.args.uttaksplan!,
                    },
                },
            }),
        );

        expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);
        await userEvent.click(screen.getByText('Start redigering'));
        await userEvent.click(screen.getByRole('button', { name: 'Fjern alt' }));
        await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Fjern alt' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findByText('Du må ha minst én uttaksperiode i planen.')).toBeInTheDocument();
        const navigasjonsAction = gåTilNesteSide.mock.calls.find(
            ([action]) => action.key === ContextDataType.APP_ROUTE,
        );
        expect(navigasjonsAction).toBeUndefined();
    });

    it('skal stoppe endringssøknad når bruker bare har lagt til ferie etter eksisterende uttak', async () => {
        const gåTilNesteSide = vi.fn();
        const eksisterendePlan = NySøknadFørVedtakMedEksisterendeSak.composed.args.uttaksplan!;
        const ferie: UttakPeriodeDto = {
            fom: '2024-09-23',
            tom: '2024-09-27',
            søker: { forelder: 'MOR', utsettelseÅrsak: 'FERIE', flerbarnsdager: false },
        };

        await act(() =>
            NySøknadFørVedtakMedEksisterendeSak.run({
                args: {
                    ...NySøknadFørVedtakMedEksisterendeSak.composed.args,
                    gåTilNesteSide,
                    erEndringssøknad: true,
                    uttaksplan: [...eksisterendePlan, ferie],
                },
            }),
        );

        expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);

        await userEvent.click(screen.getByText('Neste steg'));

        expect(
            await screen.findByText(/Det er ikke nok å bare endre ferie eller andre utsettelser/),
        ).toBeInTheDocument();
        const navigasjonsAction = gåTilNesteSide.mock.calls.find(
            ([action]) => action.key === ContextDataType.APP_ROUTE,
        );
        expect(navigasjonsAction).toBeUndefined();
    });

    it('TFP-7005: skal kunne gå videre i endringssøknad når ferie legges over eksisterende uttak', async () => {
        const gåTilNesteSide = vi.fn();
        const [foreldrepengerFørFødsel, mødrekvote] = NySøknadFørVedtakMedEksisterendeSak.composed.args.uttaksplan!;
        const ferie: UttakPeriodeDto = {
            fom: '2024-09-16',
            tom: '2024-09-20',
            søker: { forelder: 'MOR', utsettelseÅrsak: 'FERIE', flerbarnsdager: false },
        };

        await act(() =>
            NySøknadFørVedtakMedEksisterendeSak.run({
                args: {
                    ...NySøknadFørVedtakMedEksisterendeSak.composed.args,
                    gåTilNesteSide,
                    erEndringssøknad: true,
                    uttaksplan: [foreldrepengerFørFødsel!, { ...mødrekvote!, tom: '2024-09-13' }, ferie],
                },
            }),
        );

        expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);

        await userEvent.click(screen.getByText('Neste steg'));

        const navigasjonsAction = gåTilNesteSide.mock.calls.find(
            ([action]) => action.key === ContextDataType.APP_ROUTE,
        );
        expect(navigasjonsAction).toBeDefined();
    });

    it('skal stoppe innsending når planen kun har perioder for den andre forelderen og søker har aleneomsorg', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        await act(() =>
            FødselFarAleneOmOmsorgKunAnnenPartsPerioder.run({
                args: {
                    ...FødselFarAleneOmOmsorgKunAnnenPartsPerioder.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );

        expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);

        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findByText('Du må ha minst én uttaksperiode i planen.')).toBeInTheDocument();

        const navigasjonsAction = gåTilNesteSide.mock.calls.find(
            ([action]) => action.key === ContextDataType.APP_ROUTE,
        );
        expect(navigasjonsAction).toBeUndefined();
    });

    it('skal hente opp den overførte planen frå planleggeren igjen med "Tilbakestill plan" etter "Fjern alt"', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        await act(() =>
            FødselMorOgFarBeggeHarRettOverførtFraPlanlegger.run({
                args: {
                    ...FødselMorOgFarBeggeHarRettOverførtFraPlanlegger.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );

        // Den overførte planen er vist (ikkje tom)
        expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);

        // Gå til redigeringsmodus
        await userEvent.click(screen.getByText('Start redigering'));
        await userEvent.click(screen.getByRole('tab', { name: 'Liste' }));

        // Den overførte planen er utgangspunktet, så "Tilbakestill plan" er deaktivert frå start
        expect(await finnTilbakestillValg()).toHaveAttribute('aria-disabled', 'true');
        await userEvent.keyboard('{Escape}');

        // Fjern alt tømmer planen og aktiverer "Tilbakestill plan"
        await userEvent.click(screen.getByText('Fjern alt'));
        expect(await screen.findByText('Ønsker du å fjerne alt som er lagt til?')).toBeInTheDocument();
        const fjernAltModal = screen.getByRole('dialog');
        await userEvent.click(within(fjernAltModal).getByText('Fjern alt'));

        // Vent til 'Fjern alt'-modalen er heilt lukka før vi sjekkar bakgrunnsknappen.
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

        expect(await finnTilbakestillValg()).not.toHaveAttribute('aria-disabled', 'true');

        // Tilbakestill plan skal hente opp den overførte planen igjen
        await userEvent.click(screen.getByRole('menuitem', { name: /Tilbakestill plan/ }));
        expect(await screen.findByText('Ønsker du å tilbakestille planen?')).toBeInTheDocument();
        await userEvent.click(screen.getByRole('button', { name: 'Tilbakestill' }));

        // Vent til modalen er heilt lukka før vi sjekkar bakgrunnsknappen.
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

        // Planen er tilbake til utgangspunktet, så "Tilbakestill plan" er deaktivert igjen
        expect(await finnTilbakestillValg()).toHaveAttribute('aria-disabled', 'true');
    });

    it.each([true, false])(
        'avgrenser tilbakestilling til snapshot og skjult fordeling til gjenbruk: %s',
        async (gjenbruk) => {
            const onDispatch = vi.fn();
            const args = NySøknadFørVedtakMedEksisterendeSak.composed.args;
            await act(() =>
                NySøknadFørVedtakMedEksisterendeSak.run({
                    args: {
                        ...args,
                        gåTilNesteSide: onDispatch,
                        foreldrepengerSaker: [
                            {
                                ...saker.foreldrepenger[0]!,
                                saksnummer: args.valgtEksisterendeSaksnr!,
                                gjeldendeVedtak: gjenbruk ? undefined : { perioder: [] },
                            },
                        ],
                        opprinneligUttaksplan: {
                            saksnummer: args.valgtEksisterendeSaksnr!,
                            perioder: args.uttaksplan!,
                        },
                    },
                }),
            );
            expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);
            await userEvent.click(screen.getByText('Start redigering'));
            await userEvent.click(screen.getByRole('tab', { name: 'Liste' }));
            await userEvent.click(screen.getByRole('button', { name: 'Fjern alt' }));
            await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Fjern alt' }));
            await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
            await userEvent.click(await finnTilbakestillValg());
            await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Tilbakestill' }));
            await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());

            expect(onDispatch).toHaveBeenCalledWith({
                type: 'update',
                key: ContextDataType.UTTAKSPLAN,
                data: gjenbruk ? args.uttaksplan : undefined,
            });
            expect(onDispatch).not.toHaveBeenCalledWith({
                type: 'update',
                key: ContextDataType.OPPRINNELIG_UTTAKSPLAN,
                data: undefined,
            });
            expect(await finnTilbakestillValg()).toHaveAttribute('aria-disabled', 'true');
            expect(screen.queryByText('Fordeling av foreldrepenger') !== null).toBe(!gjenbruk);
        },
    );

    // TODO (TOR) Denne skal slåast på igjen etter ein sluttar å filtrera vekk perioden til annen part fra forslaget til plan
    it.todo('skal vise feilmelding når en prøver å gå videre med stjernemerkede perioder', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        await act(() =>
            FødselMorOgFarBeggeHarRett.run({
                args: {
                    ...FødselMorOgFarBeggeHarRett.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );

        expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);

        await userEvent.click(screen.getByText('Neste steg'));

        expect(
            await screen.findAllByText('Du må fylle ut informasjon om mors aktivitet i de markerte periodene'),
        ).toHaveLength(1);
    });

    it('skal sende bare mors to overlappende uker sammen med fars uttak ved fødsel', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        await act(() =>
            FødselFarBeggeHarRettStarterPåTermin.run({
                args: {
                    ...FødselFarBeggeHarRettStarterPåTermin.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );

        expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);

        // Spørsmålet om automatisk justering skal stå fast med ein gong forslaget startar på termin,
        // utan at far/medmor må redigere planen i kalenderen eller lista først (TFP-7021).
        expect(screen.getByText(/ønsker du at vi endrer den til å starte fra fødselsdato/)).toBeInTheDocument();

        // Far/medmor må svare på spørsmålet før dei kan gå vidare.
        await userEvent.click(screen.getByRole('radio', { name: 'Nei' }));
        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.queryByText('Du har ikke lagt til noen perioder i planen')).not.toBeInTheDocument();

        const uttaksplanAction = gåTilNesteSide.mock.calls.find(
            ([action]) => action.key === ContextDataType.UTTAKSPLAN,
        );
        expect(uttaksplanAction).toBeDefined();

        const uttaksplan = uttaksplanAction![0].data as UttakPeriodeDto[];
        const farPerioder = uttaksplan.filter((p) => p.søker?.forelder === 'FAR_MEDMOR');

        expect(farPerioder).toHaveLength(2);
        expect(farPerioder[0]!.søker!.kontoType).toBe('FEDREKVOTE');
        expect(farPerioder[0]!.fom).toBe('2024-07-01');
        expect(farPerioder[0]!.tom).toBe('2024-07-12');
        expect(uttaksplan).toHaveLength(2);
        expect(uttaksplan.filter((periode) => periode.annenPart)).toEqual([farPerioder[0]]);
        expect(farPerioder[0]!.søker!.samtidigUttak).toBe(100);
        expect(farPerioder[0]!.annenPart?.kontoType).toBe('MØDREKVOTE');
        expect(farPerioder[1]!.fom).toBe('2025-02-03');
        expect(farPerioder[1]!.søker!.kontoType).toBe('FEDREKVOTE');
    });

    it.each([
        { annenPartRedigerbar: false, kanRedigere: false },
        { annenPartRedigerbar: true, kanRedigere: true },
    ])(
        'skal respektere annenPartRedigerbar=$annenPartRedigerbar for mor sine søkte perioder',
        async ({ annenPartRedigerbar, kanRedigere }) => {
            await act(() =>
                FødselFarSøkerEtterAtMorHarSøkt.run({
                    args: { ...FødselFarSøkerEtterAtMorHarSøkt.composed.args, annenPartRedigerbar },
                }),
            );

            expect(await screen.findAllByText('Din plan med foreldrepenger')).toHaveLength(2);
            expect(
                screen.queryByText(
                    'Mors plan kan ikke endres automatisk her. Se over uttaket rundt fødselen før du sender søknaden.',
                ),
            ).not.toBeInTheDocument();
            await userEvent.click(screen.getByRole('tab', { name: 'Liste' }));
            expect(
                screen.getByRole('button', { name: /01. juli 24\s*- 12. juli 24.*foreldrepenger/ }),
            ).toBeInTheDocument();
            await userEvent.click(screen.getByRole('button', { name: /15. juli 24\s*- 09. aug. 24/ }));

            expect(screen.queryAllByRole('button', { name: /^(Endre|Slett)$/ }).length > 0).toBe(kanRedigere);
        },
    );
});
