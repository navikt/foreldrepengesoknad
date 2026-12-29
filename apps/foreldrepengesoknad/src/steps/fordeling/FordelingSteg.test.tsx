import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { getStønadskvoteParams } from 'api/getStønadskvoteParams';
import { uttaksplanOptions } from 'api/queries';
import { ContextDataType, FpDataContext } from 'appData/FpDataContext';
import { SøknadRoutes } from 'appData/routes';
import { MemoryRouter, Route, Routes } from 'react-router';
import { saker } from 'storybookData/saker';
import { Fordeling, OppstartValg } from 'types/Fordeling';
import { getUttaksplanParam } from 'utils/annenForelderUtils';

import { BarnType } from '@navikt/fp-constants';
import { FellesUttaksplanDto, UttakPeriodeDto } from '@navikt/fp-types';
import { IntlProvider, uiMessages } from '@navikt/fp-ui';

import messages from '../../intl/nb_NO.json';
import { FordelingSteg } from './FordelingSteg';
import * as stories from './FordelingSteg.stories';

const {
    MorAleneomsorgDekning80EttBarnFør1Okt2021,
    MorAleneomsorgEttBarnPrematurFødsel,
    MorAleneomsorgAdopsjonTrillinger,
    FarMedmorAleneomsorgFødtTvillinger,
    FarMedmorAleneomsorgFødtFireBarnFør1Okt2021,
    FarMedmorAleneomsorgFødtTreBarnFørWLB,
    FarMedmorAleneomsorgEttBarnTerminEtterWLB,
    FarMedmorAleneomsorgPrematurtFødtBarn,
    FarMedmorAleneomsorgAdopsjonFireBarn,
    MorDeltUttakEttBarnPrematurFødsel,
    MorDeltUttakEttBarnetter1Juli2024Med80ProsentDekning,
    MorDeltUttakEttBarnTermin,
    MorDeltUttakTvillingerFødt,
    MorDeltUttakFarSøkteMorsKvoteOgFellesperiode,
    FarMedmorSøkerDeltUttakEttBarnFødtFør1Okt2021,
    FarMedmorSøkerDeltUttakTrillingerFødtFørWLB,
    FarMedmorSøkerDeltUttakFireBarnTerminEtterWLB,
    FarMedmorSøkerDeltUttakEttBarnFødtPrematurt,
    FarSøkerDerMorHarTattUtFedrekvoteOgFellesperiode,
    MorSøkerAdopsjonTreBarnFraUtlandetFør1Okt2021Dekningsgrad80,
    MorSøkerFarHarRettIEØSTerminDekningsgrad80,
    FarMedmorSøkerMorHarRettIEØSAdopsjon,
    BareMorHarRettTermin,
    BareMorHarRettAdopsjon,
    BareFarHarRettOgMorErUførTermin4Barn,
    BareFarHarRettOgMorErIkkeUførFødtBarn,
    BareFarHarRettTvillingerFødtFør1Okt2021,
    BareFarHarRettAdopsjonMorErUfør,
} = stories;

it.each([
    ['2024-07-01', '2024-06-17', '5 uker før fødsel fra 27. mai 2024'],
    ['2024-07-01', '2024-07-15', '1 uke før fødsel fra 24. juni 2024'],
    ['2024-07-01', '2024-07-01', 'Tre uker før fødsel fra 10. juni 2024'],
    ['2026-10-06', '2026-10-20', '1 uke før fødsel fra 29. september 2026'],
    ['2026-10-06', '2026-09-22', '5 uker før fødsel fra 01. september 2026'],
    ['2024-07-01', '2024-07-17', '3 dager før fødsel fra 26. juni 2024'],
    ['2024-07-01', '2024-07-22', 'Fra 01. juli 2024'],
    ['2024-07-01', '2024-06-20', '4 uker og 2 dager før fødsel fra 30. mai 2024'],
    ['2024-06-30', '2024-07-14', '1 uke før fødsel fra 24. juni 2024'],
])('viser faktisk varighet før fødsel %s når termin er %s', async (fødselsdato, termindato, tekst) => {
    await act(() =>
        MorDeltUttakEttBarnTermin.run({
            args: {
                ...MorDeltUttakEttBarnTermin.composed.args,
                barnet: {
                    type: BarnType.FØDT,
                    fødselsdatoer: [fødselsdato],
                    termindato,
                    antallBarn: 1,
                },
            },
        }),
    );
    const oppstartsvalg = await screen.findByRole('radio', { name: tekst });
    await userEvent.click(oppstartsvalg);
    expect(oppstartsvalg).toBeChecked();
    expect(oppstartsvalg).toHaveAttribute('value', 'TRE_UKER_FØR_FØDSEL');
});

it.each([true, false])(
    'sender direkte tilgang til fordeling videre for gjenbrukt plan, manuelt tømt: %s',
    async (tømt) => {
        const plan: UttakPeriodeDto[] = [
            {
                fom: '2026-06-01',
                tom: '2026-06-12',
                søker: { forelder: 'MOR', kontoType: 'MØDREKVOTE', flerbarnsdager: false },
            },
        ];
        const client = new QueryClient();
        client.setQueryData(['SAKER'], {
            ...saker,
            foreldrepenger: [{ ...saker.foreldrepenger[0]!, saksnummer: '123' }],
        });
        render(
            <QueryClientProvider client={client}>
                <IntlProvider locale="nb" messagesGroupedByLocale={{ nb: messages }}>
                    <FpDataContext
                        initialState={{
                            [ContextDataType.VALGT_EKSISTERENDE_SAKSNR]: '123',
                            [ContextDataType.OPPRINNELIG_UTTAKSPLAN]: { saksnummer: '123', perioder: plan },
                            [ContextDataType.UTTAKSPLAN]: tømt ? [] : plan,
                        }}
                    >
                        <MemoryRouter initialEntries={[SøknadRoutes.FORDELING]}>
                            <Routes>
                                <Route
                                    path={SøknadRoutes.FORDELING}
                                    element={
                                        <FordelingSteg
                                            person={MorDeltUttakEttBarnTermin.composed.args.person}
                                            arbeidsforhold={[]}
                                            mellomlagreSøknadOgNaviger={vi.fn()}
                                            avbrytSøknad={vi.fn()}
                                        />
                                    }
                                />
                                <Route path={SøknadRoutes.UTTAKSPLAN} element={<p>Uttaksplan åpnet</p>} />
                            </Routes>
                        </MemoryRouter>
                    </FpDataContext>
                </IntlProvider>
            </QueryClientProvider>,
        );
        expect(await screen.findByText('Uttaksplan åpnet')).toBeInTheDocument();
    },
);

const renderFordelingNårMorHarSøktUtenVedtak = (
    dekningsgrad: '80' | '100',
    fordeling?: Fordeling,
    rolle: 'far' | 'medmor' = 'far',
) => {
    const onDispatch = vi.fn();
    const barn = FarSøkerDerMorHarTattUtFedrekvoteOgFellesperiode.composed.args.barnet;
    const annenForelder = FarSøkerDerMorHarTattUtFedrekvoteOgFellesperiode.composed.args.annenForelder;
    const søkersituasjon = { ...FarSøkerDerMorHarTattUtFedrekvoteOgFellesperiode.composed.args.søkersituasjon, rolle };
    const uttaksplanUtenVedtak: FellesUttaksplanDto = {
        annenPartRedigerbar: false,
        antallBarn: 1,
        dekningsgrad: 'HUNDRE',
        perioder: [
            {
                fom: '2024-08-11',
                tom: '2024-08-12',
                annenPart: {
                    forelder: 'MOR',
                    kontoType: 'FELLESPERIODE',
                    flerbarnsdager: false,
                },
            },
        ],
    };
    const client = new QueryClient({ defaultOptions: { queries: { retry: false, staleTime: Infinity } } });
    client.setQueryData(uttaksplanOptions(getUttaksplanParam(annenForelder, barn)).queryKey, uttaksplanUtenVedtak);
    client.setQueryData(
        [
            'TILGJENGELIGE_STONADSKVOTER',
            getStønadskvoteParams(barn, annenForelder, søkersituasjon, uttaksplanUtenVedtak),
        ],
        {
            '80': {
                kontoer: [
                    { konto: 'MØDREKVOTE', dager: 95 },
                    { konto: 'FEDREKVOTE', dager: 95 },
                    { konto: 'FELLESPERIODE', dager: 90 },
                    { konto: 'FORELDREPENGER_FØR_FØDSEL', dager: 15 },
                ],
                minsteretter: { farRundtFødsel: 10, toTette: 0 },
            },
            '100': {
                kontoer: [
                    { konto: 'MØDREKVOTE', dager: 75 },
                    { konto: 'FEDREKVOTE', dager: 75 },
                    { konto: 'FELLESPERIODE', dager: 80 },
                    { konto: 'FORELDREPENGER_FØR_FØDSEL', dager: 15 },
                ],
                minsteretter: { farRundtFødsel: 10, toTette: 0 },
            },
        },
    );

    const resultat = render(
        <QueryClientProvider client={client}>
            <IntlProvider locale="nb" messagesGroupedByLocale={{ nb: { ...messages, ...uiMessages.nb } }}>
                <FpDataContext
                    onDispatch={onDispatch}
                    initialState={{
                        [ContextDataType.SØKERSITUASJON]: søkersituasjon,
                        [ContextDataType.OM_BARNET]: barn,
                        [ContextDataType.ANNEN_FORELDER]: annenForelder,
                        [ContextDataType.PERIODE_MED_FORELDREPENGER]: dekningsgrad,
                        [ContextDataType.FORDELING]: fordeling,
                    }}
                >
                    <MemoryRouter initialEntries={[SøknadRoutes.FORDELING]}>
                        <FordelingSteg
                            person={FarSøkerDerMorHarTattUtFedrekvoteOgFellesperiode.composed.args.person}
                            arbeidsforhold={[]}
                            mellomlagreSøknadOgNaviger={vi.fn()}
                            avbrytSøknad={vi.fn()}
                        />
                    </MemoryRouter>
                </FpDataContext>
            </IntlProvider>
        </QueryClientProvider>,
    );
    return { ...resultat, onDispatch };
};

it('skal spørre far om fødselspermisjon også når mor kun har søkt (før vedtak)', async () => {
    vi.setSystemTime(new Date('2024-02-25'));
    const { container } = renderFordelingNårMorHarSøktUtenVedtak('100');

    const steg = within(container);
    expect(
        await steg.findByRole('heading', {
            level: 3,
            name: 'Hannes siste dag med foreldrepenger er mandag 12. august 2024.',
        }),
    ).toBeInTheDocument();
    expect(steg.getByText('Vil du bruke to uker av fedrekvoten i forbindelse med fødselen?')).toBeInTheDocument();
    vi.useRealTimers();
});

it('skal spørre medmor om fødselspermisjon også når mors plan finnes', async () => {
    vi.setSystemTime(new Date('2024-02-25'));
    const { container } = renderFordelingNårMorHarSøktUtenVedtak('100', undefined, 'medmor');

    const steg = within(container);
    expect(
        await steg.findByText('Vil du bruke to uker av medmors kvote i forbindelse med fødselen?'),
    ).toBeInTheDocument();
    await userEvent.click(steg.getByText('Neste steg'));
    expect(
        steg.getAllByText('Du må svare på om du vil bruke to uker av medmors kvote i forbindelse med fødselen.'),
    ).toHaveLength(2);
    vi.useRealTimers();
});

it('viser mors siste dag fra søknaden også etter tre måneder', async () => {
    vi.setSystemTime(new Date('2024-05-22'));
    const { container } = renderFordelingNårMorHarSøktUtenVedtak('100');

    const steg = within(container);
    expect(await steg.findByText('Hannes siste dag med foreldrepenger er mandag 12. august 2024.')).toBeInTheDocument();
    expect(steg.queryByText('Vi vet ikke når mor har sin siste dag med foreldrepenger')).not.toBeInTheDocument();
    expect(steg.queryByText('Vil du bruke to uker av fedrekvoten i forbindelse med fødselen?')).not.toBeInTheDocument();
    vi.useRealTimers();
});

it('skal ikke bruke mors perioder før vedtak når far har valgt en annen dekningsgrad', async () => {
    vi.setSystemTime(new Date('2024-02-25'));
    const { container } = renderFordelingNårMorHarSøktUtenVedtak('80');

    const steg = within(container);
    expect(
        await steg.findByText('Vil du bruke to uker av fedrekvoten i forbindelse med fødselen?'),
    ).toBeInTheDocument();
    expect(steg.queryByText('Hannes siste dag med foreldrepenger er mandag 12. august 2024.')).not.toBeInTheDocument();
    vi.useRealTimers();
});

it('gjenopptar gammelt datovalg som nei uten å vise datofelt', async () => {
    vi.setSystemTime(new Date('2024-02-25'));
    const { container, onDispatch } = renderFordelingNårMorHarSøktUtenVedtak('80', {
        oppstartAvForeldrepengerValg: OppstartValg.ANNEN_DATO,
        oppstartDato: '2024-06-03',
    });

    const steg = within(container);
    expect(await steg.findByRole('radio', { name: 'Nei, jeg vil ikke ha foreldrepenger i disse ukene' })).toBeChecked();
    expect(steg.queryByLabelText('Hvilken dato vil du starte?')).not.toBeInTheDocument();
    await userEvent.click(steg.getByText('Neste steg'));
    expect(onDispatch).toHaveBeenCalledWith({
        type: 'update',
        key: ContextDataType.FORDELING,
        data: { oppstartAvForeldrepengerValg: OppstartValg.IKKE_VED_FØDSEL },
    });
    vi.useRealTimers();
});

describe('Fordeling - MorAleneomsorgDekning80EttBarnFør1Okt2021', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til mor med aleneomsorg der barnet er født før 1 oktober 2021', async () => {
        await act(() =>
            MorAleneomsorgDekning80EttBarnFør1Okt2021.run({
                args: {
                    ...MorAleneomsorgDekning80EttBarnFør1Okt2021.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('56 + 3 uker til deg')).toBeInTheDocument();
        expect(screen.getAllByText('3 uker', { exact: false })).toHaveLength(2);
        expect(screen.getByText('kan kun brukes før fødsel.', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('6 uker', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('er satt av til rett etter fødsel.', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('50 uker')).toBeInTheDocument();
        expect(screen.getByText('med foreldrepenger.')).toBeInTheDocument();
        expect(screen.getByText('Siden du har fått barn før 1. oktober 2021', { exact: false })).toBeInTheDocument();

        await userEvent.click(screen.getByText('Situasjoner som kan påvirke perioden med foreldrepenger'));
        expect(screen.getByText('Hvis du får et nytt barn før det har gått tre år')).toBeInTheDocument();
        expect(screen.getByText('Hvis du jobber samtidig som du har foreldrepenger')).toBeInTheDocument();

        expect(screen.getByText('Når vil du starte permisjonen din med foreldrepenger?')).toBeInTheDocument();
        expect(screen.getByText('2 uker og 2 dager før fødsel fra 03. september 2021')).toBeInTheDocument();
        expect(screen.getByText('Jeg vil velge en annen dato')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Du må oppgi når du ønsker å starte din periode med foreldrepenger.')).toHaveLength(
            2,
        );

        await userEvent.click(screen.getByText('Jeg vil velge en annen dato'));
        expect(screen.getByText('Hvilken dato vil du starte?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Du må oppgi dato når du vil starte dine foreldrepenger.')).toHaveLength(2);

        const oppstart = screen.getByLabelText('Hvilken dato vil du starte?');
        await userEvent.type(oppstart, '31.08.2021');
        fireEvent.blur(oppstart);
        expect(screen.getByText('3 uker før fødsel.')).toBeInTheDocument();
        expect(screen.queryByText('Du mister', { exact: false })).not.toBeInTheDocument();
        expect(screen.queryByText('tas fra fellesperioden', { exact: false })).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Neste steg'));
        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);
        expect(gåTilNesteSide).toHaveBeenCalled();
    });

    it('skal vise riktig informasjon når mor starter på fødselsdato og mister all periode før fødsel', async () => {
        await act(() =>
            MorAleneomsorgDekning80EttBarnFør1Okt2021.run({
                args: {
                    ...MorAleneomsorgDekning80EttBarnFør1Okt2021.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        await userEvent.click(await screen.findByText('Jeg vil velge en annen dato'));
        const oppstart = screen.getByLabelText('Hvilken dato vil du starte?');
        await userEvent.type(oppstart, '21.09.2021');
        fireEvent.blur(oppstart);
        expect(screen.getByText('På fødselsdato')).toBeInTheDocument();
        expect(screen.getByText('Du mister 3 uker.')).toBeInTheDocument();
        expect(screen.getByText('Du kan endre datoer senere, også etter du har sendt søknaden.')).toBeInTheDocument();
    });

    it('skal vise riktig informasjon om mor skal trekkes noen uker og dager av fellesperioden', async () => {
        await act(() =>
            MorAleneomsorgDekning80EttBarnFør1Okt2021.run({
                args: {
                    ...MorAleneomsorgDekning80EttBarnFør1Okt2021.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        await userEvent.click(await screen.findByText('Jeg vil velge en annen dato'));
        const oppstart = screen.getByLabelText('Hvilken dato vil du starte?');
        await userEvent.type(oppstart, '15.07.2021');
        fireEvent.blur(oppstart);
        expect(screen.getByText('9 uker og 3 dager før fødsel.')).toBeInTheDocument();
        expect(screen.getByText('6 uker og 3 dager tas fra fellesperioden.')).toBeInTheDocument();
        expect(screen.getByText('Du kan endre datoer senere, også etter du har sendt søknaden.')).toBeInTheDocument();
    });

    it.each([
        {
            fom: '30.08.2021',
            forventetPeriode: '3 uker og 1 dag før fødsel.',
            forventetKonsekvens: '1 dag tas fra fellesperioden.',
        },
        {
            fom: '01.09.2021',
            forventetPeriode: '2 uker og 4 dager før fødsel.',
            forventetKonsekvens: 'Du mister 1 dag.',
        },
        {
            fom: '20.09.2021',
            forventetPeriode: '1 dag før fødsel.',
            forventetKonsekvens: 'Du mister 2 uker og 4 dager.',
        },
    ])(
        'skal vise riktig informasjon når mor starter permisjon $fom',
        async ({ fom, forventetPeriode, forventetKonsekvens }) => {
            await act(() =>
                MorAleneomsorgDekning80EttBarnFør1Okt2021.run({
                    args: {
                        ...MorAleneomsorgDekning80EttBarnFør1Okt2021.composed.args,
                        gåTilNesteSide,
                        mellomlagreSøknadOgNaviger,
                    },
                }),
            );
            expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
            await userEvent.click(await screen.findByText('Jeg vil velge en annen dato'));
            const oppstart = screen.getByLabelText('Hvilken dato vil du starte?');
            await userEvent.type(oppstart, fom);
            fireEvent.blur(oppstart);
            expect(screen.getByText(forventetPeriode)).toBeInTheDocument();
            expect(screen.getByText(forventetKonsekvens)).toBeInTheDocument();
        },
    );

    it('kan ikke angi feil format for oppstartdato', async () => {
        await act(() =>
            MorAleneomsorgDekning80EttBarnFør1Okt2021.run({
                args: {
                    ...MorAleneomsorgDekning80EttBarnFør1Okt2021.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        await userEvent.click(screen.getByText('Jeg vil velge en annen dato'));
        const oppstart = screen.getByLabelText('Hvilken dato vil du starte?');
        await userEvent.type(oppstart, 'x');
        fireEvent.blur(oppstart);
        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(
            screen.getAllByText(
                'Dato du vil starte dine foreldrepenger må være en gyldig dato på formatet dd.mm.åååå.',
            ),
        ).toHaveLength(2);
    });

    it.each([
        {
            beskrivelse: 'for sen oppstartsdato',
            fom: '22.09.2021',
            forventetFeilmelding: 'Oppstartsdato for foreldrepenger kan være senest 21.09.2021.',
        },
        {
            beskrivelse: 'for tidlig oppstartsdato',
            fom: '28.06.2021',
            forventetFeilmelding: 'Oppstartsdato for foreldrepenger kan være tidligst 02.07.2021.',
        },
        {
            beskrivelse: 'for oppstartsdato på en helgedag',
            fom: '03.07.2021',
            forventetFeilmelding: 'Oppstartsdato for foreldrepenger må være en ukedag.',
        },
    ])('kan ikke angi $beskrivelse', async ({ fom, forventetFeilmelding }) => {
        await act(() =>
            MorAleneomsorgDekning80EttBarnFør1Okt2021.run({
                args: {
                    ...MorAleneomsorgDekning80EttBarnFør1Okt2021.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        await userEvent.click(screen.getByText('Jeg vil velge en annen dato'));
        const oppstart = screen.getByLabelText('Hvilken dato vil du starte?');
        await userEvent.type(oppstart, fom);
        fireEvent.blur(oppstart);

        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText(forventetFeilmelding)).toHaveLength(2);
    });
});

describe('Fordeling - MorAleneomsorgEttBarnPrematurFødsel', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til mor med aleneomsorg der barnet er født prematurt etter 1 okt 2021', async () => {
        await act(() =>
            MorAleneomsorgEttBarnPrematurFødsel.run({
                args: {
                    ...MorAleneomsorgEttBarnPrematurFødsel.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('58 uker og 4 dager + 3 uker til deg')).toBeInTheDocument();
        expect(screen.getByText('kan kun brukes før fødsel.', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('6 uker', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('er satt av til rett etter fødsel.', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('52 uker og 4 dager')).toBeInTheDocument();
        expect(screen.getByText('kan brukes når som helst før barnet fyller 3 år.')).toBeInTheDocument();
        expect(screen.getByText('12 uker og 4 dager av disse', { exact: false })).toBeInTheDocument();
        expect(
            screen.getByText('er lagt til fordi barnet ble født før svangerskapsuke 33.', { exact: false }),
        ).toBeInTheDocument();
        expect(
            screen.queryByText(
                'Siden du har fått barn før 1. oktober 2021, må du bruke foreldrepengeperioden din sammenhengende eller søke om utsettelse.',
            ),
        ).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Situasjoner som kan påvirke perioden med foreldrepenger'));
        expect(screen.getByText('Hvis du får et nytt barn før det har gått tre år')).toBeInTheDocument();
        expect(screen.getByText('Hvis du jobber samtidig som du har foreldrepenger')).toBeInTheDocument();

        expect(screen.getByText('Når vil du starte permisjonen din med foreldrepenger?')).toBeInTheDocument();
        expect(screen.queryByText(/Tre uker før fødsel fra/)).not.toBeInTheDocument();
        expect(screen.queryByText('På fødselsdato')).not.toBeInTheDocument();
        const oppstart = screen.getByLabelText('Når vil du starte permisjonen din med foreldrepenger?');

        await userEvent.type(oppstart, '21.09.2023');
        fireEvent.blur(oppstart);
        expect(screen.getByText('På fødselsdato')).toBeInTheDocument();
        expect(screen.getByText('Du mister 3 uker.')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Neste steg'));
        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);
        expect(gåTilNesteSide).toHaveBeenCalled();
    });

    it('kan ikke angi for sen oppstartsdato', async () => {
        await act(() =>
            MorAleneomsorgEttBarnPrematurFødsel.run({
                args: {
                    ...MorAleneomsorgEttBarnPrematurFødsel.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        const oppstart = screen.getByLabelText('Når vil du starte permisjonen din med foreldrepenger?');
        await userEvent.type(oppstart, '22.09.2023');
        fireEvent.blur(oppstart);

        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Oppstartsdato for foreldrepenger kan være senest 21.09.2023.')).toHaveLength(2);
    });

    it('kan ikke angi for tidlig oppstartsdato', async () => {
        await act(() =>
            MorAleneomsorgEttBarnPrematurFødsel.run({
                args: {
                    ...MorAleneomsorgEttBarnPrematurFødsel.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        const oppstart = screen.getByLabelText('Når vil du starte permisjonen din med foreldrepenger?');
        await userEvent.type(oppstart, '20.09.2023');
        fireEvent.blur(oppstart);

        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Oppstartsdato for foreldrepenger kan være tidligst 21.09.2023.')).toHaveLength(2);
    });
});

describe('Fordeling - MorAleneomsorgAdopsjonTrillinger', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til mor med aleneomsorg der tre barn er adoptert', async () => {
        await act(() =>
            MorAleneomsorgAdopsjonTrillinger.run({
                args: {
                    ...MorAleneomsorgAdopsjonTrillinger.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('92 uker til deg')).toBeInTheDocument();
        expect(
            screen.getByText('kan brukes når som helst innen tre år etter omsorgsovertakelsen.', { exact: false }),
        ).toBeInTheDocument();
        expect(screen.queryByText('6 uker', { exact: false })).not.toBeInTheDocument();
        expect(screen.queryByText('fødsel.', { exact: false })).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Situasjoner som kan påvirke perioden med foreldrepenger'));
        expect(screen.getByText('Hvis du får et nytt barn før det har gått tre år')).toBeInTheDocument();
        expect(screen.getByText('Hvis du jobber samtidig som du har foreldrepenger')).toBeInTheDocument();

        expect(screen.getByText('Når vil du starte permisjonen din med foreldrepenger?')).toBeInTheDocument();
        expect(screen.queryByText(/Tre uker før fødsel fra/)).not.toBeInTheDocument();
        expect(screen.queryByText('På fødselsdato')).not.toBeInTheDocument();
        expect(screen.getByText('På omsorgsovertakelsen, 21. februar 2024')).toBeInTheDocument();
        expect(screen.getByText('Jeg vil velge en annen dato')).toBeInTheDocument();

        await userEvent.click(screen.getByText('På omsorgsovertakelsen, 21. februar 2024'));
        await userEvent.click(screen.getByText('Neste steg'));
        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);
        expect(gåTilNesteSide).toHaveBeenCalled();
    });

    it('skal ikke kunne starte før adopsjonsdatoen', async () => {
        await act(() =>
            MorAleneomsorgAdopsjonTrillinger.run({
                args: {
                    ...MorAleneomsorgAdopsjonTrillinger.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        await userEvent.click(screen.getByText('Jeg vil velge en annen dato'));
        const oppstart = screen.getByLabelText('Hvilken dato vil du starte?');
        await userEvent.type(oppstart, '20.02.2024');
        fireEvent.blur(oppstart);

        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Oppstartsdato for foreldrepenger kan være tidligst 21.02.2024.')).toHaveLength(2);
    });
});

describe('Fordeling - FarMedmorAleneomsorgFødtTvillinger', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til far med aleneomsorg med fødte tvillinger', async () => {
        await act(() =>
            FarMedmorAleneomsorgFødtTvillinger.run({
                args: {
                    ...FarMedmorAleneomsorgFødtTvillinger.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('77 uker til deg')).toBeInTheDocument();
        expect(screen.getByText('Disse ukene kan brukes når som helst før barna fyller 3 år.')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Situasjoner som kan påvirke perioden med foreldrepenger'));
        expect(screen.getByText('Hvis du får et nytt barn før det har gått tre år')).toBeInTheDocument();
        expect(screen.getByText('Hvis du jobber samtidig som du har foreldrepenger')).toBeInTheDocument();

        expect(screen.getByText('Når vil du starte permisjonen din med foreldrepenger?')).toBeInTheDocument();
        expect(screen.queryByText(/Tre uker før fødsel fra/)).not.toBeInTheDocument();
        expect(screen.queryByText('På fødselsdato')).not.toBeInTheDocument();
        expect(screen.getByText('På datoen jeg ble alene om omsorgen, 23. september 2023')).toBeInTheDocument();
        expect(screen.getByText('Jeg vil velge en annen dato')).toBeInTheDocument();

        await userEvent.click(screen.getByText('På datoen jeg ble alene om omsorgen, 23. september 2023'));
        await userEvent.click(screen.getByText('Neste steg'));
        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);
        expect(gåTilNesteSide).toHaveBeenCalled();
    });

    it('skal ikke kunne starte før datoen for alenomsorg', async () => {
        await act(() =>
            FarMedmorAleneomsorgFødtTvillinger.run({
                args: {
                    ...FarMedmorAleneomsorgFødtTvillinger.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        await userEvent.click(screen.getByText('Jeg vil velge en annen dato'));
        const oppstart = screen.getByLabelText('Hvilken dato vil du starte?');
        await userEvent.type(oppstart, '22.09.2023');
        fireEvent.blur(oppstart);

        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Oppstartsdato for foreldrepenger kan være tidligst 25.09.2023.')).toHaveLength(2);
    });
});

describe('Fordeling - FarMedmorAleneomsorgFødtFireBarnFør1Okt2021', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til far med aleneomsorg med fire barn født før 1 okt 2021', async () => {
        await act(() =>
            FarMedmorAleneomsorgFødtFireBarnFør1Okt2021.run({
                args: {
                    ...FarMedmorAleneomsorgFødtFireBarnFør1Okt2021.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('92 uker til deg')).toBeInTheDocument();
        expect(
            screen.queryByText('Disse ukene kan brukes når som helst før barna fyller 3 år.'),
        ).not.toBeInTheDocument();
        expect(screen.getByText('med foreldrepenger.', { exact: false })).toBeInTheDocument();
        expect(
            screen.getByText(
                'Siden du har fått barn før 1. oktober 2021, må du bruke foreldrepengeperioden din sammenhengende eller søke om utsettelse.',
            ),
        ).toBeInTheDocument();
        await userEvent.click(screen.getByText('Situasjoner som kan påvirke perioden med foreldrepenger'));
        expect(screen.getByText('Hvis du får et nytt barn før det har gått tre år')).toBeInTheDocument();
        expect(screen.getByText('Hvis du jobber samtidig som du har foreldrepenger')).toBeInTheDocument();

        expect(screen.getByText('Når vil du starte permisjonen din med foreldrepenger?')).toBeInTheDocument();
        expect(screen.getByText('På datoen jeg ble alene om omsorgen, 21. september 2021')).toBeInTheDocument();
        expect(screen.getByText('Jeg vil velge en annen dato')).toBeInTheDocument();

        await userEvent.click(screen.getByText('På datoen jeg ble alene om omsorgen, 21. september 2021'));
        await userEvent.click(screen.getByText('Neste steg'));
        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);
        expect(gåTilNesteSide).toHaveBeenCalled();
    });
});

describe('Fordeling - FarMedmorAleneomsorgFødtTreBarnFørWLB', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til far med aleneomsorg med tre barn født før 2 august 2022', async () => {
        await act(() =>
            FarMedmorAleneomsorgFødtTreBarnFørWLB.run({
                args: {
                    ...FarMedmorAleneomsorgFødtTreBarnFørWLB.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('92 uker til deg')).toBeInTheDocument();
        expect(screen.getByText('Disse ukene kan brukes når som helst før barna fyller 3 år.')).toBeInTheDocument();
        expect(
            screen.queryByText(
                'Siden du har fått barn før 1. oktober 2021, må du bruke foreldrepengeperioden din sammenhengende eller søke om utsettelse.',
            ),
        ).not.toBeInTheDocument();
        expect(screen.getByText('Når vil du starte permisjonen din med foreldrepenger?')).toBeInTheDocument();
        expect(screen.getByText('På datoen jeg ble alene om omsorgen, 21. september 2022')).toBeInTheDocument();
        expect(screen.getByText('Jeg vil velge en annen dato')).toBeInTheDocument();
    });
});
describe('Fordeling - FarMedmorAleneomsorgEttBarnTerminEtterWLB', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til far med aleneomsorg med fødte tvillinger', async () => {
        vi.setSystemTime(new Date('2024-09-12'));

        await act(() =>
            FarMedmorAleneomsorgEttBarnTerminEtterWLB.run({
                args: {
                    ...FarMedmorAleneomsorgEttBarnTerminEtterWLB.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );

        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('46 uker til deg')).toBeInTheDocument();
        expect(screen.getByText('Disse ukene kan brukes når som helst før barna fyller 3 år.')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Situasjoner som kan påvirke perioden med foreldrepenger'));
        expect(screen.getByText('Hvis du får et nytt barn før det har gått tre år')).toBeInTheDocument();
        expect(screen.getByText('Hvis du jobber samtidig som du har foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Hvis barna blir født før svangerskapsuke 33')).toBeInTheDocument();

        expect(screen.getByText('Når vil du starte permisjonen din med foreldrepenger?')).toBeInTheDocument();
        expect(screen.queryByText('På termindato')).not.toBeInTheDocument();
        expect(screen.getByText('På datoen jeg blir alene om omsorgen, 21. september 2024')).toBeInTheDocument();
        expect(screen.getByText('Jeg vil velge en annen dato')).toBeInTheDocument();

        vi.useRealTimers();
    });
});

describe('Fordeling - FarMedmorAleneomsorgPrematurtFødtBarn', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til far med aleneomsorg der barnet er født prematurt', async () => {
        await act(() =>
            FarMedmorAleneomsorgPrematurtFødtBarn.run({
                args: {
                    ...FarMedmorAleneomsorgPrematurtFødtBarn.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('54 uker og 3 dager til deg')).toBeInTheDocument();
        expect(screen.getByText('Disse ukene kan brukes når som helst før barnet fyller 3 år.')).toBeInTheDocument();
        expect(screen.getByText('12 uker og 4 dager av disse', { exact: false })).toBeInTheDocument();
        expect(
            screen.getByText('er lagt til fordi barnet ble født før svangerskapsuke 33.', { exact: false }),
        ).toBeInTheDocument();

        await userEvent.click(screen.getByText('Situasjoner som kan påvirke perioden med foreldrepenger'));
        expect(screen.getByText('Hvis barnet blir født før svangerskapsuke 33')).toBeInTheDocument();
        expect(screen.queryByText('Hvis du blir syk eller innlagt på helseinstitusjon')).not.toBeInTheDocument();
        expect(screen.queryByText('Hvis barnet er innlagt på sykehus før termindato')).not.toBeInTheDocument();
        expect(screen.queryByText('Hvis barnet er innlagt på sykehus etter termindato')).not.toBeInTheDocument();

        expect(
            screen.queryByText(
                'Siden du har fått barn før 1. oktober 2021, må du bruke foreldrepengeperioden din sammenhengende eller søke om utsettelse.',
            ),
        ).not.toBeInTheDocument();
    });
});
describe('Fordeling - FarMedmorAleneomsorgAdopsjonFireBarn', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til far med aleneomsorg der barna er adopterte', async () => {
        await act(() =>
            FarMedmorAleneomsorgAdopsjonFireBarn.run({
                args: {
                    ...FarMedmorAleneomsorgAdopsjonFireBarn.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('92 uker til deg')).toBeInTheDocument();
        expect(screen.getAllByText('92 uker', { exact: false })).toHaveLength(2);
        expect(screen.getByText('med foreldrepenger.', { exact: false })).toBeInTheDocument();
        expect(
            screen.getByText(
                'Siden du har fått barn før 1. oktober 2021, må du bruke foreldrepengeperioden din sammenhengende eller søke om utsettelse.',
            ),
        ).toBeInTheDocument();
    });

    it('skal ikke kunne starte foreldrepengene før adopsjonsdatoen', async () => {
        await act(() =>
            FarMedmorAleneomsorgAdopsjonFireBarn.run({
                args: {
                    ...FarMedmorAleneomsorgAdopsjonFireBarn.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        await userEvent.click(screen.getByText('Jeg vil velge en annen dato'));
        const oppstart = screen.getByLabelText('Hvilken dato vil du starte?');
        await userEvent.type(oppstart, '20.08.2021');
        fireEvent.blur(oppstart);

        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Oppstartsdato for foreldrepenger kan være tidligst 23.08.2021.')).toHaveLength(2);
    });
});

describe('Fordeling - MorDeltUttakEttBarnPrematurFødsel', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til mor med delt uttak der barnet er født prematurt', async () => {
        await act(() =>
            MorDeltUttakEttBarnPrematurFødsel.run({
                args: {
                    ...MorDeltUttakEttBarnPrematurFødsel.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('Fødsel')).toBeInTheDocument();
        expect(screen.getByText('Din del')).toBeInTheDocument();
        expect(screen.getByText('Fellesperiode')).toBeInTheDocument();
        expect(screen.getByText("Hans' del")).toBeInTheDocument();
        expect(screen.getByText('15 + 3 uker til deg')).toBeInTheDocument();
        expect(screen.getByText('kan kun brukes før fødsel.', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('6 uker', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('er satt av til rett etter fødsel.', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('9 uker')).toBeInTheDocument();
        expect(screen.getByText('20 uker kan deles, fellesperiode')).toBeInTheDocument();
        expect(screen.getByText('13 uker av disse', { exact: false })).toBeInTheDocument();
        expect(
            screen.getByText('er lagt til i fellesperioden fordi barnet ble født før svangerskapsuke 33.', {
                exact: false,
            }),
        ).toBeInTheDocument();
        expect(screen.getByText('15 uker til Hans', { exact: false })).toBeInTheDocument();
        expect(screen.getAllByText('kan brukes når som helst før barnet fyller 3 år.')).toHaveLength(2);
        expect(screen.getByText('2 av disse ukene')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Situasjoner som kan påvirke perioden med foreldrepenger'));
        const prematurInfo = screen.getByText('Hvis barnet blir født før svangerskapsuke 33');
        const innleggelseFørTermin = screen.getByText('Hvis barnet er innlagt på sykehus før termindato');
        expect(screen.getByText('Hvis du blir syk de første seks ukene med foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Hvis du blir syk eller innlagt på helseinstitusjon')).toBeInTheDocument();
        expect(screen.getByText('Hvis dere får et nytt barn før det har gått tre år')).toBeInTheDocument();
        expect(screen.getByText('Hvis du jobber samtidig som du har foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Hvis dere har foreldrepenger samtidig')).toBeInTheDocument();
        expect(prematurInfo.compareDocumentPosition(innleggelseFørTermin)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);

        expect(screen.getByText(/Hvordan vil dere fordele fellesperioden på/)).toBeInTheDocument();
        expect(screen.getByText('Jeg vil ha hele fellesperioden')).toBeInTheDocument();
        expect(screen.getByText('Jeg vil velge hvor mye av fellesperioden jeg skal ha')).toBeInTheDocument();
        expect(screen.getByText('Jeg ønsker ikke å legge til fellesperiode nå')).toBeInTheDocument();

        expect(screen.getByText('Når vil du starte permisjonen din med foreldrepenger?')).toBeInTheDocument();
        expect(screen.queryByText(/Tre uker før fødsel fra/)).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Jeg vil ha hele fellesperioden'));
        const oppstart = screen.getByLabelText('Når vil du starte permisjonen din med foreldrepenger?');
        await userEvent.type(oppstart, '21.09.2023');
        expect(screen.getByText('På fødselsdato')).toBeInTheDocument();
        expect(screen.getByText('Du mister 3 uker.')).toBeInTheDocument();
        fireEvent.blur(oppstart);

        await userEvent.click(screen.getByText('Neste steg'));
        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);
        expect(gåTilNesteSide).toHaveBeenCalled();
    });

    it('skal ikke kunne gå videre med ikke utfylt informasjon', async () => {
        await act(() =>
            MorDeltUttakEttBarnPrematurFødsel.run({
                args: {
                    ...MorDeltUttakEttBarnPrematurFødsel.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Du må oppgi hvordan du vil fordele fellesperioden.')).toHaveLength(2);
        expect(screen.getAllByText('Du må oppgi dato når du vil starte dine foreldrepenger.')).toHaveLength(2);
        await userEvent.click(screen.getByText('Jeg vil velge hvor mye av fellesperioden jeg skal ha'));
        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.getAllByText('Du må oppgi en lengde på fellesperioden din.')).toHaveLength(2);
    });

    it('skal ikke kunne skrive inn for mange uker for antall uker hun ønsker av fellesperioden', async () => {
        await act(() =>
            MorDeltUttakEttBarnPrematurFødsel.run({
                args: {
                    ...MorDeltUttakEttBarnPrematurFødsel.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('Jeg vil velge hvor mye av fellesperioden jeg skal ha')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Jeg vil velge hvor mye av fellesperioden jeg skal ha'));
        const ukerInput = screen.getByLabelText('Uker');
        await userEvent.type(ukerInput, '21');
        fireEvent.blur(ukerInput);
        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.getAllByText('Fellesperioden kan være maksimalt 20 uker lang.')).toHaveLength(2);
    });

    it.each([
        { beskrivelse: 'skrive inn tekst', ukerVerdi: 'test' },
        { beskrivelse: 'skrive inn desimaltall', ukerVerdi: '1,5' },
        { beskrivelse: 'skrive inn et negativt tall', ukerVerdi: '-1' },
    ])('skal ikke kunne $beskrivelse for antall uker hun ønsker av fellesperioden', async ({ ukerVerdi }) => {
        await act(() =>
            MorDeltUttakEttBarnPrematurFødsel.run({
                args: {
                    ...MorDeltUttakEttBarnPrematurFødsel.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('Jeg vil velge hvor mye av fellesperioden jeg skal ha')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Jeg vil velge hvor mye av fellesperioden jeg skal ha'));
        const ukerInput = screen.getByLabelText('Uker');
        await userEvent.type(ukerInput, ukerVerdi);
        fireEvent.blur(ukerInput);
        await userEvent.click(screen.getByText('Neste steg'));
        expect(
            screen.getAllByText('Antall uker du ønsker å ha av fellesperioden må være et heltall større enn 0.'),
        ).toHaveLength(2);
    });

    it('skal få figur over fordeling når hun velger gyldig antall uker hun ønsker av fellesperioden', async () => {
        await act(() =>
            MorDeltUttakEttBarnPrematurFødsel.run({
                args: {
                    ...MorDeltUttakEttBarnPrematurFødsel.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('Jeg vil velge hvor mye av fellesperioden jeg skal ha')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Jeg vil velge hvor mye av fellesperioden jeg skal ha'));
        expect(
            screen.getByRole('heading', { level: 3, name: 'Hvor mye av fellesperioden skal du ha?' }),
        ).toBeInTheDocument();
        const ukerInput = screen.getByLabelText('Uker');
        await userEvent.type(ukerInput, '3');
        fireEvent.blur(ukerInput);
        expect(screen.getByText('3 uker til deg')).toBeInTheDocument();
        expect(screen.getByText('17 uker igjen')).toBeInTheDocument();
    });

    it('skal få informasjon når hun ønsker å hoppe over fordeling av fellesperioden', async () => {
        await act(() =>
            MorDeltUttakEttBarnPrematurFødsel.run({
                args: {
                    ...MorDeltUttakEttBarnPrematurFødsel.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('Jeg vil velge hvor mye av fellesperioden jeg skal ha')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Jeg ønsker ikke å legge til fellesperiode nå'));
        expect(
            screen.getByText(
                'I planen din på neste steg vil ikke fellesperioden vises fordi du har valgt å fordele denne senere.',
                { exact: false },
            ),
        ).toBeInTheDocument();
    });
});

describe('Fordeling - MorDeltUttakEttBarnetter1Juli2024Med80ProsentDekning', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise input for dager med fellesperiode når bruker svarer at de vil velge fordeling av fellesperioden', async () => {
        await act(() =>
            MorDeltUttakEttBarnetter1Juli2024Med80ProsentDekning.run({
                args: {
                    ...MorDeltUttakEttBarnetter1Juli2024Med80ProsentDekning.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText(/Hvordan vil dere fordele fellesperioden på/)).toBeInTheDocument();
        await userEvent.click(screen.getByText('Jeg vil velge hvor mye av fellesperioden jeg skal ha'));
        expect(screen.getByText('Hvor mye av fellesperioden skal du ha?')).toBeInTheDocument();
        expect(screen.getByText('Uker')).toBeInTheDocument();
        expect(screen.getByText('Dager')).toBeInTheDocument();
    });
    it('skal ikke kunne gå videre uten å oppgi antall uker eller dager av fellesperioden', async () => {
        await act(() =>
            MorDeltUttakEttBarnetter1Juli2024Med80ProsentDekning.run({
                args: {
                    ...MorDeltUttakEttBarnetter1Juli2024Med80ProsentDekning.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText(/Hvordan vil dere fordele fellesperioden på/)).toBeInTheDocument();
        await userEvent.click(screen.getByText('Jeg vil velge hvor mye av fellesperioden jeg skal ha'));
        expect(screen.getByText('Hvor mye av fellesperioden skal du ha?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Du må oppgi en lengde på fellesperioden din.')).toHaveLength(4);
        const dagerInput = screen.getByLabelText('Dager');
        await userEvent.type(dagerInput, '1');
    });
    it('skal kunne gå videre uten å oppgi antall uker hvis man oppgir dager i fordelingen av fellesperioden', async () => {
        await act(() =>
            MorDeltUttakEttBarnetter1Juli2024Med80ProsentDekning.run({
                args: {
                    ...MorDeltUttakEttBarnetter1Juli2024Med80ProsentDekning.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText(/Hvordan vil dere fordele fellesperioden på/)).toBeInTheDocument();
        await userEvent.click(screen.getByText('Jeg vil velge hvor mye av fellesperioden jeg skal ha'));
        expect(screen.getByText('Hvor mye av fellesperioden skal du ha?')).toBeInTheDocument();
        const dagerInput = screen.getByLabelText('Dager');
        await userEvent.type(dagerInput, '1');
        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.queryByText('Du må oppgi en lengde på fellesperioden din.')).not.toBeInTheDocument();
    });
    it('skal kunne gå videre uten å oppgi antall dager hvis man oppgir uker i fordelingen av fellesperioden', async () => {
        await act(() =>
            MorDeltUttakEttBarnetter1Juli2024Med80ProsentDekning.run({
                args: {
                    ...MorDeltUttakEttBarnetter1Juli2024Med80ProsentDekning.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText(/Hvordan vil dere fordele fellesperioden på/)).toBeInTheDocument();
        await userEvent.click(screen.getByText('Jeg vil velge hvor mye av fellesperioden jeg skal ha'));
        expect(screen.getByText('Hvor mye av fellesperioden skal du ha?')).toBeInTheDocument();
        const ukerInput = screen.getByLabelText('Uker');
        await userEvent.type(ukerInput, '2');
        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.queryByText('Du må oppgi en lengde på fellesperioden din.')).not.toBeInTheDocument();
    });
    it.each([
        { beskrivelse: 'desimaltall', dagerVerdi: '1,4' },
        { beskrivelse: 'tekst', dagerVerdi: 'to' },
        { beskrivelse: 'negativt tall', dagerVerdi: '-2' },
    ])('skal ikke kunne oppgi $beskrivelse som antall dager', async ({ dagerVerdi }) => {
        await act(() =>
            MorDeltUttakEttBarnetter1Juli2024Med80ProsentDekning.run({
                args: {
                    ...MorDeltUttakEttBarnetter1Juli2024Med80ProsentDekning.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText(/Hvordan vil dere fordele fellesperioden på/)).toBeInTheDocument();
        await userEvent.click(screen.getByText('Jeg vil velge hvor mye av fellesperioden jeg skal ha'));
        expect(screen.getByText('Hvor mye av fellesperioden skal du ha?')).toBeInTheDocument();
        const dagerInput = screen.getByLabelText('Dager');
        await userEvent.type(dagerInput, dagerVerdi);
        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(
            screen.getAllByText('Antall dager du ønsker å ha av fellesperioden må være et heltall større enn 0.'),
        ).toHaveLength(2);
    });
    it('skal ikke kunne overskride antall dager  tilgjengelig', async () => {
        await act(() =>
            MorDeltUttakEttBarnetter1Juli2024Med80ProsentDekning.run({
                args: {
                    ...MorDeltUttakEttBarnetter1Juli2024Med80ProsentDekning.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText(/Hvordan vil dere fordele fellesperioden på/)).toBeInTheDocument();
        await userEvent.click(screen.getByText('Jeg vil velge hvor mye av fellesperioden jeg skal ha'));
        expect(screen.getByText('Hvor mye av fellesperioden skal du ha?')).toBeInTheDocument();
        const dagerInput = screen.getByLabelText('Dager');
        await userEvent.type(dagerInput, '102');
        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Fellesperioden kan være maksimalt 20 uker og 1 dag lang.')).toHaveLength(2);
    });
    it('skal ikke kunne overskride antall uker og dager tilgjengelig', async () => {
        await act(() =>
            MorDeltUttakEttBarnetter1Juli2024Med80ProsentDekning.run({
                args: {
                    ...MorDeltUttakEttBarnetter1Juli2024Med80ProsentDekning.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText(/Hvordan vil dere fordele fellesperioden på/)).toBeInTheDocument();
        await userEvent.click(screen.getByText('Jeg vil velge hvor mye av fellesperioden jeg skal ha'));
        expect(screen.getByText('Hvor mye av fellesperioden skal du ha?')).toBeInTheDocument();
        const dagerInput = screen.getByLabelText('Dager');
        await userEvent.type(dagerInput, '92');
        const ukerInput = screen.getByLabelText('Uker');
        await userEvent.type(ukerInput, '2');
        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Fellesperioden kan være maksimalt 20 uker og 1 dag lang.')).toHaveLength(4);
    });
});

describe('Fordeling - MorDeltUttakEttBarnTermin', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til mor med delt uttak som søker på termin', async () => {
        await act(() =>
            MorDeltUttakEttBarnTermin.run({
                args: {
                    ...MorDeltUttakEttBarnTermin.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.queryByText('Fødsel')).not.toBeInTheDocument();
        expect(screen.getByText('Termin')).toBeInTheDocument();
        expect(screen.getByText('Din del')).toBeInTheDocument();
        expect(screen.getByText('Fellesperiode')).toBeInTheDocument();
        expect(screen.getByText("Hans' del")).toBeInTheDocument();
        expect(screen.getByText('15 + 3 uker til deg')).toBeInTheDocument();
        expect(screen.getByText('kan kun brukes før fødsel.', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('6 uker')).toBeInTheDocument();
        expect(screen.getByText('er satt av til rett etter fødsel.', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('9 uker')).toBeInTheDocument();
        expect(screen.getByText('16 uker kan deles, fellesperiode')).toBeInTheDocument();
        expect(screen.getByText('15 uker til Hans', { exact: false })).toBeInTheDocument();
        expect(screen.getAllByText('kan brukes når som helst før barnet fyller 3 år.')).toHaveLength(2);
        expect(screen.getByText('2 av disse ukene')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Situasjoner som kan påvirke perioden med foreldrepenger'));
        expect(screen.getByText('Hvis barnet er innlagt på sykehus')).toBeInTheDocument();
        expect(screen.getByText('Hvis du blir syk de første seks ukene med foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Hvis du blir syk eller innlagt på helseinstitusjon')).toBeInTheDocument();
        expect(screen.getByText('Hvis dere får et nytt barn før det har gått tre år')).toBeInTheDocument();
        expect(screen.getByText('Hvis du jobber samtidig som du har foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Hvis dere har foreldrepenger samtidig')).toBeInTheDocument();
        expect(screen.getByText('Hvis barnet blir født før svangerskapsuke 33')).toBeInTheDocument();

        expect(screen.getByText(/Hvordan vil dere fordele fellesperioden på/)).toBeInTheDocument();
        expect(screen.getByText('Jeg vil ha hele fellesperioden')).toBeInTheDocument();

        expect(screen.getByText('Når vil du starte permisjonen din med foreldrepenger?')).toBeInTheDocument();
        expect(screen.getByText(/Tre uker før termin fra/)).toBeInTheDocument();

        await userEvent.click(screen.getByText('Neste steg'));

        await userEvent.click(screen.getByText('Jeg vil ha hele fellesperioden'));
        expect(screen.getByText('16 uker til deg')).toBeInTheDocument();

        expect(screen.getByText('Når vil du starte permisjonen din med foreldrepenger?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Jeg vil velge en annen dato'));
        const oppstart = screen.getByLabelText('Hvilken dato vil du starte?');
        await userEvent.type(oppstart, '21.06.2024');
        fireEvent.blur(oppstart);
        expect(screen.getByText('På termindato')).toBeInTheDocument();
        expect(screen.getByText('Du mister 3 uker.')).toBeInTheDocument();
        expect(screen.getByText('Du kan endre datoer senere, også etter du har sendt søknaden.')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Neste steg'));
        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);
        expect(gåTilNesteSide).toHaveBeenCalled();
    });
    it('skal vise riktig informasjon til mor ønsker å starte dagen før termin', async () => {
        await act(() =>
            MorDeltUttakEttBarnTermin.run({
                args: {
                    ...MorDeltUttakEttBarnTermin.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        await userEvent.click(screen.getByText('Jeg vil velge en annen dato'));
        const oppstart = screen.getByLabelText('Hvilken dato vil du starte?');
        expect(screen.getAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        await userEvent.type(oppstart, '20.06.2024');
        fireEvent.blur(oppstart);
        expect(screen.getByText('1 dag før termin.')).toBeInTheDocument();
        expect(screen.getByText('Du mister 2 uker og 4 dager.')).toBeInTheDocument();
    });

    it('skal vise riktig informasjon til mor skal bruke 1 dag av fellesperioden', async () => {
        await act(() =>
            MorDeltUttakEttBarnTermin.run({
                args: {
                    ...MorDeltUttakEttBarnTermin.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        await userEvent.click(screen.getByText('Jeg vil ha hele fellesperioden'));
        await userEvent.click(screen.getByText('Jeg vil velge en annen dato'));
        const oppstart = screen.getByLabelText('Hvilken dato vil du starte?');
        await userEvent.type(oppstart, '30.05.2024');
        fireEvent.blur(oppstart);
        expect(screen.getByText('3 uker og 1 dag før termin.')).toBeInTheDocument();
        expect(screen.getByText('1 dag tas fra fellesperioden.')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Neste steg'));
        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);
        expect(gåTilNesteSide).toHaveBeenCalled();
    });
    it('kan ikke angi for sen oppstartsdato', async () => {
        await act(() =>
            MorDeltUttakEttBarnTermin.run({
                args: {
                    ...MorDeltUttakEttBarnTermin.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        await userEvent.click(screen.getByText('Jeg vil velge en annen dato'));
        const oppstart = screen.getByLabelText('Hvilken dato vil du starte?');
        await userEvent.type(oppstart, '22.06.2024');
        fireEvent.blur(oppstart);

        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Oppstartsdato for foreldrepenger kan være senest 21.06.2024.')).toHaveLength(2);
    });
    it('kan ikke angi for tidlig oppstartsdato', async () => {
        await act(() =>
            MorDeltUttakEttBarnTermin.run({
                args: {
                    ...MorDeltUttakEttBarnTermin.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        await userEvent.click(screen.getByText('Jeg vil velge en annen dato'));
        const oppstart = screen.getByLabelText('Hvilken dato vil du starte?');
        await userEvent.type(oppstart, '28.03.2024');
        fireEvent.blur(oppstart);

        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Oppstartsdato for foreldrepenger kan være tidligst 29.03.2024.')).toHaveLength(2);
    });
});

describe('Fordeling - MorDeltUttakTvillingerFødt', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til mor med delt uttak som søker på fødsel av tvillinger', async () => {
        await act(() =>
            MorDeltUttakTvillingerFødt.run({
                args: {
                    ...MorDeltUttakTvillingerFødt.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.queryByText('Termin')).not.toBeInTheDocument();
        expect(screen.getByText('Fødsel')).toBeInTheDocument();
        expect(screen.getByText('33 uker kan deles, fellesperiode')).toBeInTheDocument();
        expect(screen.getAllByText('brukes når som helst før barna fyller 3 år.', { exact: false })).toHaveLength(3);

        await userEvent.click(screen.getByText('Situasjoner som kan påvirke perioden med foreldrepenger'));
        expect(screen.getByText('Hvis barna er innlagt på sykehus')).toBeInTheDocument();

        expect(
            screen.getByText(
                'Dere kan velge om dere vil ha foreldrepenger samtidig i opp til 17 uker fordi dere har fått tvillinger.',
                { exact: false },
            ),
        ).toBeInTheDocument();

        await userEvent.click(screen.getByText('Situasjoner som kan påvirke perioden med foreldrepenger'));
        expect(screen.queryByText('Hvis barnet blir født før svangerskapsuke 33')).not.toBeInTheDocument();
        expect(screen.getByText(/Hvordan vil dere fordele fellesperioden på/)).toBeInTheDocument();
        expect(screen.getByText('Jeg vil ha hele fellesperioden')).toBeInTheDocument();

        expect(screen.getByText('Når vil du starte permisjonen din med foreldrepenger?')).toBeInTheDocument();
        expect(screen.getByText(/Tre uker før fødsel fra/)).toBeInTheDocument();
    });
});

describe('Fordeling - MorDeltUttakFarSøkteMorsKvoteOgFellesperiode', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til mor med delt uttak som søker på termin etter far', async () => {
        await act(() =>
            MorDeltUttakFarSøkteMorsKvoteOgFellesperiode.run({
                args: {
                    ...MorDeltUttakFarSøkteMorsKvoteOgFellesperiode.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.queryByText('Fødsel')).not.toBeInTheDocument();
        expect(screen.getByText('Termin')).toBeInTheDocument();
        expect(screen.getByText('1 uke og 4 dager')).toBeInTheDocument();
        expect(
            screen.getByText('er allerede brukt av Hans fordi du er enten syk eller innlagt i helseinstitusjon.'),
        ).toBeInTheDocument();
        expect(screen.getByText('7 uker og 1 dag')).toBeInTheDocument();
        expect(screen.getAllByText('brukes når som helst før barnet fyller 3 år.', { exact: false })).toHaveLength(3);

        expect(screen.getByText('2 uker og 4 dager')).toBeInTheDocument();
        expect(
            screen.getByText(
                'allerede brukt av Hans. Dette kan endres. Det gjenstår 13 uker og 1 dag som kan brukes av deg eller Hans.',
                { exact: false },
            ),
        ).toBeInTheDocument();

        await userEvent.click(screen.getByText('Situasjoner som kan påvirke perioden med foreldrepenger'));
        expect(screen.getByText('Hvis barnet blir født før svangerskapsuke 33')).toBeInTheDocument();

        // Far (annen part) har allerede tatt ut perioder, så useUttaksplanForslag kan uansett
        // ikke generere noe forslag - da skal ikke spørsmålet om startdato vises.
        expect(screen.queryByText('Når vil du starte permisjonen din med foreldrepenger?')).not.toBeInTheDocument();
    });
});

describe('Fordeling - FarMedmorSøkerDeltUttakEttBarnFødtFør1Okt2021', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til far med delt uttak som søker på et barn født før 1 okt 2021', async () => {
        await act(() =>
            FarMedmorSøkerDeltUttakEttBarnFødtFør1Okt2021.run({
                args: {
                    ...FarMedmorSøkerDeltUttakEttBarnFødtFør1Okt2021.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('Fødsel')).toBeInTheDocument();
        expect(screen.getByText('Hannes del')).toBeInTheDocument();
        expect(screen.getByText('Din del')).toBeInTheDocument();

        expect(screen.getByText('9 uker', { exact: false })).toBeInTheDocument();
        expect(screen.getAllByText('15 uker', { exact: false })).toHaveLength(2);
        expect(screen.getAllByText('med foreldrepenger.', { exact: false })).toHaveLength(2);

        expect(
            screen.getByText('Siden dere har fått barn før 1. oktober 2021', {
                exact: false,
            }),
        ).toBeInTheDocument();

        expect(
            screen.getByRole('heading', { level: 3, name: 'Vi vet ikke når mor har sin siste dag med foreldrepenger' }),
        ).toBeInTheDocument();
        expect(screen.queryByText('På fødselsdato')).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Situasjoner som kan påvirke perioden med foreldrepenger'));
        expect(screen.queryByText('Hvis barnet er innlagt på sykehus')).not.toBeInTheDocument();
        expect(screen.queryByText('Hvis du blir syk de første seks ukene med foreldrepenger')).not.toBeInTheDocument();
        expect(screen.queryByText('Hvis du blir syk eller innlagt på helseinstitusjon')).not.toBeInTheDocument();
        expect(screen.getByText('Hvis dere får et nytt barn før det har gått tre år')).toBeInTheDocument();
        expect(screen.getByText('Hvis du jobber samtidig som du har foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Hvis dere har foreldrepenger samtidig')).toBeInTheDocument();
        expect(
            screen.getByText('Hvis du blir syk, eller hvis du eller barnet blir innlagt på helseinstitusjon'),
        ).toBeInTheDocument();
    });

    it('skal gå videre uten å oppgi startdato når fristen er passert', async () => {
        await act(() =>
            FarMedmorSøkerDeltUttakEttBarnFødtFør1Okt2021.run({
                args: {
                    ...FarMedmorSøkerDeltUttakEttBarnFødtFør1Okt2021.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(
            screen.queryByLabelText('Når vil du starte permisjonen din med foreldrepenger?'),
        ).not.toBeInTheDocument();
        await userEvent.click(screen.getByText('Neste steg'));
        expect(gåTilNesteSide).toHaveBeenCalled();
    });
});

describe('Fordeling - FarMedmorSøkerDeltUttakTrillingerFødtFørWLB', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til far med delt uttak som søker på trillinger født før 2 aug. 2022', async () => {
        await act(() =>
            FarMedmorSøkerDeltUttakTrillingerFødtFørWLB.run({
                args: {
                    ...FarMedmorSøkerDeltUttakTrillingerFødtFørWLB.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('Fødsel')).toBeInTheDocument();
        expect(screen.getByText('Hannes del')).toBeInTheDocument();
        expect(screen.getByText('Din del')).toBeInTheDocument();

        expect(screen.getByText('15 + 3 uker til Hanne')).toBeInTheDocument();
        expect(screen.getByText('74 uker kan deles, fellesperiode')).toBeInTheDocument();
        expect(screen.getByText('15 uker til deg')).toBeInTheDocument();

        expect(
            screen.getByText(
                'Dere kan velge om dere vil ha foreldrepenger samtidig i opp til 46 uker fordi dere har fått trillinger. ',
                {
                    exact: false,
                },
            ),
        ).toBeInTheDocument();

        expect(screen.getByText('Vi vet ikke når mor har sin siste dag med foreldrepenger')).toBeInTheDocument();
        expect(screen.queryByText('På fødselsdato')).not.toBeInTheDocument();
    });

    it('skal gå videre uten å oppgi startdato når fristen er passert', async () => {
        await act(() =>
            FarMedmorSøkerDeltUttakTrillingerFødtFørWLB.run({
                args: {
                    ...FarMedmorSøkerDeltUttakTrillingerFødtFørWLB.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(
            screen.queryByLabelText('Når vil du starte permisjonen din med foreldrepenger?'),
        ).not.toBeInTheDocument();
        await userEvent.click(screen.getByText('Neste steg'));
        expect(gåTilNesteSide).toHaveBeenCalled();
    });
});

describe('Fordeling - FarMedmorSøkerDeltUttakFireBarnTerminEtterWLB', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    afterEach(() => {
        vi.useRealTimers();
    });

    it.each(['2024-04-14', '2024-04-15'])('viser fødselsvalget til og med tremånedersgrensen %s', async (iDag) => {
        vi.setSystemTime(new Date(iDag));
        await act(() =>
            FarMedmorSøkerDeltUttakFireBarnTerminEtterWLB.run({
                args: {
                    ...FarMedmorSøkerDeltUttakFireBarnTerminEtterWLB.composed.args,
                    barnet: {
                        type: BarnType.FØDT,
                        antallBarn: 4,
                        fødselsdatoer: ['2024-01-15'],
                        termindato: '2024-01-15',
                    },
                },
            }),
        );

        expect(
            await screen.findByText('Vil du bruke to uker av fedrekvoten i forbindelse med fødselen?'),
        ).toBeInTheDocument();
        expect(screen.queryByText('Vi vet ikke når mor har sin siste dag med foreldrepenger')).not.toBeInTheDocument();
    });

    it.each(['far', 'medmor'] as const)('skjuler fødselsvalget for %s etter tre måneder', async (rolle) => {
        vi.setSystemTime(new Date('2024-04-16'));
        await act(() =>
            FarMedmorSøkerDeltUttakFireBarnTerminEtterWLB.run({
                args: {
                    ...FarMedmorSøkerDeltUttakFireBarnTerminEtterWLB.composed.args,
                    søkersituasjon: { situasjon: 'fødsel', rolle },
                    barnet: {
                        type: BarnType.FØDT,
                        antallBarn: 4,
                        fødselsdatoer: ['2024-01-15'],
                        termindato: '2024-01-15',
                    },
                },
            }),
        );

        expect(await screen.findByText('Vi vet ikke når mor har sin siste dag med foreldrepenger')).toBeInTheDocument();
        expect(screen.queryByRole('radiogroup')).not.toBeInTheDocument();
        expect(screen.queryByLabelText('Hvilken dato vil du starte?')).not.toBeInTheDocument();
        expect(screen.getByText('Neste steg')).toBeInTheDocument();
    });

    it('skal vise riktig informasjon til far med delt uttak som søker på trillinger født før 2 aug. 2022', async () => {
        await act(() =>
            FarMedmorSøkerDeltUttakFireBarnTerminEtterWLB.run({
                args: {
                    ...FarMedmorSøkerDeltUttakFireBarnTerminEtterWLB.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('15 uker til deg')).toBeInTheDocument();
        expect(screen.getByText('2 av disse ukene')).toBeInTheDocument();
        expect(
            screen.getByText('kan brukes i perioden rundt fødsel, samtidig med Hanne.', { exact: false }),
        ).toBeInTheDocument();
        expect(screen.getByText('Vil du bruke to uker av fedrekvoten i forbindelse med fødselen?')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Du kan bruke opptil to uker av fedrekvoten rundt fødselen, samtidig som mor bruker mødrekvoten. Mange får fri med lønn fra arbeidsgiveren i disse to ukene. Hvis du får lønn, kan du spare dagene fra kvoten din til senere.',
            ),
        ).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'Ja, jeg vil ha foreldrepenger i disse ukene' })).toBeInTheDocument();
        expect(
            screen.getByRole('radio', { name: 'Nei, jeg vil ikke ha foreldrepenger i disse ukene' }),
        ).toBeInTheDocument();
        expect(screen.queryByText('Fra termindato')).not.toBeInTheDocument();
        expect(screen.queryByText('Jeg vil velge en annen dato')).not.toBeInTheDocument();
        expect(screen.queryByLabelText('Hvilken dato vil du starte?')).not.toBeInTheDocument();
    });

    it('skal bruke medmors kvote i spørsmål og valideringsfeil når søker er medmor', async () => {
        await act(() =>
            FarMedmorSøkerDeltUttakFireBarnTerminEtterWLB.run({
                args: {
                    ...FarMedmorSøkerDeltUttakFireBarnTerminEtterWLB.composed.args,
                    søkersituasjon: { situasjon: 'fødsel', rolle: 'medmor' },
                },
            }),
        );

        expect(
            await screen.findByText('Vil du bruke to uker av medmors kvote i forbindelse med fødselen?'),
        ).toBeInTheDocument();
        expect(
            screen.getByText(
                'Du kan bruke opptil to uker av medmors kvote rundt fødselen, samtidig som mor bruker mødrekvoten. Mange får fri med lønn fra arbeidsgiveren i disse to ukene. Hvis du får lønn, kan du spare dagene fra kvoten din til senere.',
            ),
        ).toBeInTheDocument();
        await userEvent.click(screen.getByText('Neste steg'));
        expect(
            screen.getAllByText('Du må svare på om du vil bruke to uker av medmors kvote i forbindelse med fødselen.'),
        ).toHaveLength(2);
    });

    it('skal kreve svar og ikke vise datofelt ved valg av ja eller nei før termin', async () => {
        await act(() =>
            FarMedmorSøkerDeltUttakFireBarnTerminEtterWLB.run({
                args: {
                    ...FarMedmorSøkerDeltUttakFireBarnTerminEtterWLB.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        await userEvent.click(screen.getByText('Neste steg'));
        expect(
            screen.getAllByText('Du må svare på om du vil bruke to uker av fedrekvoten i forbindelse med fødselen.'),
        ).toHaveLength(2);
        await userEvent.click(screen.getByRole('radio', { name: 'Ja, jeg vil ha foreldrepenger i disse ukene' }));
        expect(screen.queryByLabelText('Hvilken dato vil du starte?')).not.toBeInTheDocument();
        await userEvent.click(screen.getByRole('radio', { name: 'Nei, jeg vil ikke ha foreldrepenger i disse ukene' }));
        expect(screen.queryByLabelText('Hvilken dato vil du starte?')).not.toBeInTheDocument();
    });
});

describe('Fordeling - FarMedmorSøkerDeltUttakEttBarnFødtPrematurt', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    afterEach(() => {
        vi.useRealTimers();
    });

    it('skal vise riktig informasjon til far med delt uttak der barnet er født prematurt', async () => {
        vi.setSystemTime(new Date('2024-02-25'));
        await act(() =>
            FarMedmorSøkerDeltUttakEttBarnFødtPrematurt.run({
                args: {
                    ...FarMedmorSøkerDeltUttakEttBarnFødtPrematurt.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('20 uker kan deles, fellesperiode')).toBeInTheDocument();
        expect(screen.getByText('12 uker og 4 dager av disse', { exact: false })).toBeInTheDocument();
        expect(
            screen.getByText('er lagt til i fellesperioden fordi barnet ble født før svangerskapsuke 33.', {
                exact: false,
            }),
        ).toBeInTheDocument();
        expect(screen.getByText('2 av disse ukene')).toBeInTheDocument();
        expect(
            screen.getByText('kan brukes i perioden rundt fødsel, samtidig med Hanne.', { exact: false }),
        ).toBeInTheDocument();
        expect(screen.queryByText('flerbarnsdager')).not.toBeInTheDocument();

        expect(screen.getByText('Vil du bruke to uker av fedrekvoten i forbindelse med fødselen?')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Du kan bruke opptil to uker av fedrekvoten rundt fødselen, samtidig som mor bruker mødrekvoten. Mange får fri med lønn fra arbeidsgiveren i disse to ukene. Hvis du får lønn, kan du spare dagene fra kvoten din til senere.',
            ),
        ).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'Ja, jeg vil ha foreldrepenger i disse ukene' })).toBeInTheDocument();
        expect(
            screen.getByRole('radio', { name: 'Nei, jeg vil ikke ha foreldrepenger i disse ukene' }),
        ).toBeInTheDocument();
        expect(screen.queryByText('Da barnet ble født')).not.toBeInTheDocument();
        expect(screen.queryByText('Jeg vil velge en annen dato')).not.toBeInTheDocument();
    });

    it('skal kunne velge nei uten å oppgi dato for prematurt født barn', async () => {
        vi.setSystemTime(new Date('2024-02-25'));
        await act(() =>
            FarMedmorSøkerDeltUttakEttBarnFødtPrematurt.run({
                args: {
                    ...FarMedmorSøkerDeltUttakEttBarnFødtPrematurt.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        await userEvent.click(screen.getByRole('radio', { name: 'Nei, jeg vil ikke ha foreldrepenger i disse ukene' }));
        expect(screen.queryByLabelText('Hvilken dato vil du starte?')).not.toBeInTheDocument();
        await userEvent.click(screen.getByText('Neste steg'));
        expect(gåTilNesteSide).toHaveBeenCalled();
        expect(gåTilNesteSide).toHaveBeenCalledWith({
            type: 'update',
            key: ContextDataType.FORDELING,
            data: { oppstartAvForeldrepengerValg: 'IKKE_VED_FØDSEL' },
        });
    });
});

describe('Fordeling - FarSøkerDerMorHarTattUtFedrekvoteOgFellesperiode', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    afterEach(() => {
        vi.useRealTimers();
    });

    it('skal vise riktig informasjon til far søker etter mor og mor har tatt ut deler av fellesperiode og hans kvote', async () => {
        vi.setSystemTime(new Date('2024-02-25'));
        await act(() =>
            FarSøkerDerMorHarTattUtFedrekvoteOgFellesperiode.run({
                args: {
                    ...FarSøkerDerMorHarTattUtFedrekvoteOgFellesperiode.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('15 + 3 uker til Hanne')).toBeInTheDocument();
        expect(screen.getByText('16 uker kan deles, fellesperiode')).toBeInTheDocument();

        expect(screen.getByText('1 dag', { exact: false })).toBeInTheDocument();
        expect(
            screen.getByText(
                'er allerede brukt av Hanne. Dette kan endres. Det gjenstår 15 uker og 4 dager som kan brukes av deg eller Hanne.',
                { exact: false },
            ),
        ).toBeInTheDocument();
        expect(screen.getByText('15 uker til deg')).toBeInTheDocument();
        expect(screen.getByText('2 uker og 3 dager', { exact: false })).toBeInTheDocument();
        expect(
            screen.getByText('er allerede brukt av Hanne fordi du er enten syk eller innlagt i helseinstitusjon.', {
                exact: false,
            }),
        ).toBeInTheDocument();
        expect(screen.getByText('Hannes siste dag med foreldrepenger er mandag 12. august 2024.')).toBeInTheDocument();
        expect(screen.getByText('Fra Hanne sin søknad.')).toBeInTheDocument();
        // Hanne (annen part) har allerede tatt ut perioder, så useUttaksplanForslag kan uansett
        // ikke generere noe forslag - da skal ikke spørsmålet om startdato vises.
        expect(screen.queryByText('Når vil du starte permisjonen din med foreldrepenger?')).not.toBeInTheDocument();
        expect(screen.queryByText('Da barnet ble født')).not.toBeInTheDocument();
        expect(screen.queryByText('Første dag etter Hanne, 13. august 2024')).not.toBeInTheDocument();
        expect(screen.queryByText('Jeg vil velge en annen dato')).not.toBeInTheDocument();
    });
});
describe('Fordeling - MorSøkerAdopsjonTreBarnFraUtlandetFør1Okt2021Dekningsgrad80', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktige oppstartsvalg til mor som søker adopsjon for tre barn adoptert fra utlandet før 1 okt 2021', async () => {
        await act(() =>
            MorSøkerAdopsjonTreBarnFraUtlandetFør1Okt2021Dekningsgrad80.run({
                args: {
                    ...MorSøkerAdopsjonTreBarnFraUtlandetFør1Okt2021Dekningsgrad80.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('Når vil du starte permisjonen din med foreldrepenger?')).toBeInTheDocument();
        expect(screen.getByText('På omsorgsovertakelsen, 21. februar 2021')).toBeInTheDocument();
        expect(screen.getByText('På ankomstdagen til Norge, 21. mai 2021')).toBeInTheDocument();
        expect(screen.getByText('Jeg vil velge en annen dato')).toBeInTheDocument();
    });
});

describe('Fordeling - MorSøkerFarHarRettIEØSTerminDekningsgrad80', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig EØS informasjon til mor som søker med far som har rett i EØS, dekningsgrad 80', async () => {
        await act(() =>
            MorSøkerFarHarRettIEØSTerminDekningsgrad80.run({
                args: {
                    ...MorSøkerFarHarRettIEØSTerminDekningsgrad80.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('19 + 3 uker til deg')).toBeInTheDocument();
        expect(screen.getByText("18 uker som påvirkes av Hans' foreldrepenger")).toBeInTheDocument();
        expect(
            screen.getByText('Når Hans skal ha dager fra denne perioden, må du være i aktivitet.', {
                exact: false,
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByText('Hvis Hans bruker mer enn 19 uker med foreldrepenger i et annet EØS land', {
                exact: false,
            }),
        ).toBeInTheDocument();
    });
});

describe('Fordeling - FarMedmorSøkerMorHarRettIEØSAdopsjon', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig EØS informasjon til far som søker på adopsjon og med mor som har rett i EØS', async () => {
        await act(() =>
            FarMedmorSøkerMorHarRettIEØSAdopsjon.run({
                args: {
                    ...FarMedmorSøkerMorHarRettIEØSAdopsjon.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('19 uker til deg')).toBeInTheDocument();
        expect(
            screen.getByText('kan brukes når som helst innen tre år etter omsorgsovertakelsen.', { exact: false }),
        ).toBeInTheDocument();
        expect(screen.getByText('18 uker som påvirkes av Hannes foreldrepenger')).toBeInTheDocument();
        expect(
            screen.getByText('Når du skal ha dager fra denne perioden, må Hanne være i aktivitet.', {
                exact: false,
            }),
        ).toBeInTheDocument();
        expect(
            screen.getByText('Hvis Hanne bruker mer enn 19 uker med foreldrepenger i et annet EØS land', {
                exact: false,
            }),
        ).toBeInTheDocument();
    });
});
describe('Fordeling - BareMorHarRettTermin', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til mor søker på termin, kun mor har rett', async () => {
        await act(() =>
            BareMorHarRettTermin.run({
                args: {
                    ...BareMorHarRettTermin.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('43 + 3 uker til deg')).toBeInTheDocument();
        expect(screen.getByText('6 uker')).toBeInTheDocument();
        expect(screen.getByText('er satt av til rett etter fødsel.', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('40 uker')).toBeInTheDocument();
        expect(screen.getByText('kan brukes når som helst før barnet fyller 3 år.')).toBeInTheDocument();
        expect(screen.getByText('Når vil du starte permisjonen din med foreldrepenger?')).toBeInTheDocument();
        expect(screen.getByText(/Tre uker før termin fra/)).toBeInTheDocument();
        expect(screen.getByText('Jeg vil velge en annen dato')).toBeInTheDocument();
    });
});
describe('Fordeling - BareMorHarRettAdopsjon', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til mor søker på adopsjon, kun mor har rett', async () => {
        await act(() =>
            BareMorHarRettAdopsjon.run({
                args: {
                    ...BareMorHarRettAdopsjon.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('46 uker til deg')).toBeInTheDocument();
        expect(
            screen.getByText('kan brukes når som helst innen tre år etter omsorgsovertakelsen.', { exact: false }),
        ).toBeInTheDocument();
        expect(screen.getByText('Når vil du starte permisjonen din med foreldrepenger?')).toBeInTheDocument();
        expect(screen.getByText('På omsorgsovertakelsen, 21. august 2022')).toBeInTheDocument();
        expect(screen.getByText('Jeg vil velge en annen dato')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Situasjoner som kan påvirke perioden med foreldrepenger'));
        expect(screen.getByText('Hvis du får et nytt barn før det har gått tre år')).toBeInTheDocument();
        expect(screen.getByText('Hvis du jobber samtidig som du har foreldrepenger')).toBeInTheDocument();
        expect(screen.queryByText('Hvis barnet er innlagt på sykehus før termindato')).not.toBeInTheDocument();
        expect(screen.queryByText('Hvis du blir syk de første seks ukene med foreldrepenger')).not.toBeInTheDocument();
        expect(screen.queryByText('Hvis du blir syk eller innlagt på helseinstitusjon')).not.toBeInTheDocument();
        expect(screen.queryByText('Hvis dere har foreldrepenger samtidig')).not.toBeInTheDocument();
        expect(
            screen.queryByText('Hvis du blir syk, eller hvis du eller barnet blir innlagt på helseinstitusjon'),
        ).not.toBeInTheDocument();
    });
});
describe('Fordeling - BareFarHarRettOgMorErUførTermin4Barn', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til far søker på termin, kun far har rett, mor er ufør, fire barn', async () => {
        await act(() =>
            BareFarHarRettOgMorErUførTermin4Barn.run({
                args: {
                    ...BareFarHarRettOgMorErUførTermin4Barn.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('106 uker til deg')).toBeInTheDocument();
        expect(screen.getByText('75 uker', { exact: false })).toBeInTheDocument();
        expect(
            screen.getByText('kan brukes av deg uten krav til Hannes aktivitet.', { exact: false }),
        ).toBeInTheDocument();
        expect(screen.getByText('31 uker', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('kan brukes av deg hvis Hanne er i aktivitet.', { exact: false })).toBeInTheDocument();
        expect(
            screen.getByText('Hvis Hanne ikke er i aktivitet, vil du tape dager.', {
                exact: false,
            }),
        ).toBeInTheDocument();

        expect(screen.getByText('Når vil du starte permisjonen din med foreldrepenger?')).toBeInTheDocument();
        expect(screen.getByText('Fra termindato')).toBeInTheDocument();
        expect(screen.getByText('Jeg vil velge en annen dato')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Situasjoner som kan påvirke perioden med foreldrepenger'));
        const prematurInfo = screen.getByText('Hvis barna blir født før svangerskapsuke 33');
        const jobbInfo = screen.getByText('Hvis du jobber samtidig som du har foreldrepenger');
        const nyttBarnInfo = screen.getByText('Hvis du får et nytt barn før det har gått tre år');

        expect(prematurInfo.compareDocumentPosition(jobbInfo)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
        expect(jobbInfo.compareDocumentPosition(nyttBarnInfo)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
        expect(screen.queryByText('Hvis du blir syk eller innlagt på helseinstitusjon')).not.toBeInTheDocument();
        expect(screen.queryByText('Hvis barnet er innlagt på sykehus før termindato')).not.toBeInTheDocument();
        expect(screen.queryByText('Hvis du blir syk de første seks ukene med foreldrepenger')).not.toBeInTheDocument();
        expect(screen.queryByText('Hvis dere har foreldrepenger samtidig')).not.toBeInTheDocument();
        expect(
            screen.queryByText('Hvis du blir syk, eller hvis du eller barnet blir innlagt på helseinstitusjon'),
        ).not.toBeInTheDocument();
    });
});

describe('Fordeling - BareFarHarRettOgMorErIkkeUførFødtBarn', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    afterEach(() => {
        vi.useRealTimers();
    });

    it('skal vise riktig informasjon til far søker på fødsel, kun far har rett, mor er ikke ufør, ett barn', async () => {
        vi.setSystemTime(new Date('2024-02-21'));
        await act(() =>
            BareFarHarRettOgMorErIkkeUførFødtBarn.run({
                args: {
                    ...BareFarHarRettOgMorErIkkeUførFødtBarn.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('50 uker til deg')).toBeInTheDocument();
        expect(screen.getByText('8 uker')).toBeInTheDocument();
        expect(
            screen.getByText('kan brukes av deg uten krav til Hannes aktivitet.', { exact: false }),
        ).toBeInTheDocument();
        expect(screen.getByText('42 uker')).toBeInTheDocument();
        expect(screen.getByText('kan brukes av deg hvis Hanne er i aktivitet.', { exact: false })).toBeInTheDocument();
        expect(
            screen.getByText('Hvis Hanne ikke er i aktivitet, vil du tape dager.', {
                exact: false,
            }),
        ).toBeInTheDocument();

        expect(screen.getByText('Når vil du starte permisjonen din med foreldrepenger?')).toBeInTheDocument();
        expect(screen.getByText('Da barnet ble født')).toBeInTheDocument();
        expect(screen.getByText('Jeg vil velge en annen dato')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Situasjoner som kan påvirke perioden med foreldrepenger'));
        const prematurInfo = screen.getByText('Hvis barnet blir født før svangerskapsuke 33');
        const jobbInfo = screen.getByText('Hvis du jobber samtidig som du har foreldrepenger');
        const nyttBarnInfo = screen.getByText('Hvis du får et nytt barn før det har gått tre år');

        expect(prematurInfo.compareDocumentPosition(jobbInfo)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
        expect(jobbInfo.compareDocumentPosition(nyttBarnInfo)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
        expect(screen.queryByText('Hvis du blir syk eller innlagt på helseinstitusjon')).not.toBeInTheDocument();
        expect(screen.queryByText('Hvis barnet er innlagt på sykehus')).not.toBeInTheDocument();
    });
    it('kan ikke starte tidligere enn 2 uker før fødsel', async () => {
        vi.setSystemTime(new Date('2024-02-21'));
        await act(() =>
            BareFarHarRettOgMorErIkkeUførFødtBarn.run({
                args: {
                    ...BareFarHarRettOgMorErIkkeUførFødtBarn.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        await userEvent.click(screen.getByText('Jeg vil velge en annen dato'));
        const oppstart = screen.getByLabelText('Hvilken dato vil du starte?');
        await userEvent.type(oppstart, '05.01.2024');
        fireEvent.blur(oppstart);

        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Oppstartsdato for foreldrepenger kan være tidligst 08.01.2024.')).toHaveLength(2);
    });
});

describe('Fordeling - BareFarHarRettTvillingerFødtFør1Okt2021', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    afterEach(() => {
        vi.useRealTimers();
    });

    it('skal vise riktig informasjon til far, kun far har rett, tvillinger født før 1 okt 2021', async () => {
        await act(() =>
            BareFarHarRettTvillingerFødtFør1Okt2021.run({
                args: {
                    ...BareFarHarRettTvillingerFødtFør1Okt2021.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('57 uker til deg')).toBeInTheDocument();
        expect(screen.getByText('kan brukes av deg hvis Hanne er i aktivitet.', { exact: false })).toBeInTheDocument();
        expect(
            screen.queryByText('kan brukes av deg uten krav til Hannes aktivitet.', { exact: false }),
        ).not.toBeInTheDocument();
        expect(
            screen.getByText(
                'Siden du har fått barn før 1. oktober 2021, må du bruke foreldrepengeperioden din sammenhengende eller søke om utsettelse.',
            ),
        ).toBeInTheDocument();
        expect(screen.getByText('Når vil du starte permisjonen din med foreldrepenger?')).toBeInTheDocument();
    });
});

describe('Fordeling - BareFarHarRettAdopsjonMorErUfør', () => {
    const gåTilNesteSide = vi.fn();
    const mellomlagreSøknadOgNaviger = vi.fn();

    it('skal vise riktig informasjon til far, kun far har rett, mor er ufør og barnet er adoptert', async () => {
        await act(() =>
            BareFarHarRettAdopsjonMorErUfør.run({
                args: {
                    ...BareFarHarRettAdopsjonMorErUfør.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        expect(screen.getByText('40 uker til deg')).toBeInTheDocument();
        expect(screen.getByText('Når vil du starte permisjonen din med foreldrepenger?')).toBeInTheDocument();
        expect(screen.getByText('På omsorgsovertakelsen, 21. februar 2024')).toBeInTheDocument();
        expect(screen.getByText('Jeg vil velge en annen dato')).toBeInTheDocument();
    });

    it('kan ikke starte tidligere enn adopsjonsdatoen', async () => {
        await act(() =>
            BareFarHarRettAdopsjonMorErUfør.run({
                args: {
                    ...BareFarHarRettAdopsjonMorErUfør.composed.args,
                    gåTilNesteSide,
                    mellomlagreSøknadOgNaviger,
                },
            }),
        );
        expect(await screen.findAllByText('Fordeling av foreldrepenger')).toHaveLength(2);
        await userEvent.click(screen.getByText('Jeg vil velge en annen dato'));
        const oppstart = screen.getByLabelText('Hvilken dato vil du starte?');
        await userEvent.type(oppstart, '20.02.2024');
        fireEvent.blur(oppstart);

        await userEvent.click(screen.getByText('Neste steg'));
        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Oppstartsdato for foreldrepenger kan være tidligst 21.02.2024.')).toHaveLength(2);
    });
});
