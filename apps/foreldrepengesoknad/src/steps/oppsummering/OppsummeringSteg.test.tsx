import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContextDataType } from 'appData/FpDataContext';
import { SøknadRoutes } from 'appData/routes';
import dayjs from 'dayjs';
import { AnnenForelder } from 'types/AnnenForelder';
import { vi } from 'vitest';

import { BarnType, DDMMYYYY_DATE_FORMAT } from '@navikt/fp-constants';
import { notEmpty } from '@navikt/fp-validation';

import * as stories from './OppsummeringSteg.stories';

const {
    Default,
    MorMedAnnenForelderUgift,
    FarMedUførMorUgift,
    FarMedUførMorUgiftMedTaptPeriode,
    FarMedMorSomHarRettIEØS,
    FarMedMorSomHarOppholdsSegIEØSMenIkkeHarRettIEØS,
    FarMedMorSomHarRettINorge,
    MorMedAdoptertBarn,
    MorMedUtenlandsopphold,
    FarMedMorSomHarVedtak,
    MorMedArbeidsforholdOgAndreInntekter,
    MorMedAndreInntekterJobbIUtlandet,
    MorMedAleneOmsorg,
    FarMedAleneOmsorg,
    ErEndringssøknad,
    FarSøkerMorMåIkkeDokumentereArbeid,
    FarSøkerMorMåDokumentereArbeid,
    FarSøkerMorMåIkkeDokumentereArbeidMåDokumenterUtdanning,
    FarErSøkerMorSøkerSamtidigUttakIFellesperiodeKreverDokumentasjon,
    FarErSøkerOgMorHarSøktUtenVedtak,
    ManglerUttaksplan,
    ManglerUttaksperioderVedInnsending,
    EndringssøknadMorHarLagtInnPerioderForFar,
    EndringssøknadMedUendredePerioderForFar,
    EndringssøknadMorHarSlettetSisteDelAvUttaket,
    MorSøkerInnenforSøknadsfristen,
    VisGradertOverføringsperiode,
} = stories;

describe('<Oppsummering>', () => {
    afterEach(() => {
        document.body.replaceChildren();
    });

    const getCardDiv = (element: HTMLElement) =>
        within(notEmpty(element.closest('div')?.parentElement?.closest('div')));
    const checkAndGetParentDiv = (element: HTMLElement) => {
        expect(element).toBeInTheDocument();
        return within(notEmpty(element.closest('div')));
    };

    it('Skal bekrefte vilkårene og sende inn søknad', async () => {
        const sendSøknad = vi.fn();

        await act(() => Default.run({ args: { ...Default.composed.args, sendSøknad } }));

        expect(screen.queryByText('Du må bekrefte at du har oppgitt riktige opplysninger')).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Send søknaden'));

        expect(screen.getByText('Du må bekrefte at du har oppgitt riktige opplysninger')).toBeInTheDocument();

        await userEvent.click(
            screen.getByText(
                'Jeg har gjort meg kjent med vilkårene for å motta foreldrepenger, og skal ha omsorgen for barnet i perioden jeg søker om.',
            ),
        );

        expect(screen.queryByText('Du må bekrefte at du har oppgitt riktige opplysninger')).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Send søknaden'));

        expect(sendSøknad).toHaveBeenCalledTimes(1);
    });

    it('Skal vise informasjon om barnet, men har ikke info om andre foreldre eller arbeidsforhold', () => {
        render(<Default.Component />);

        expect(screen.getAllByText('Barnet')).toHaveLength(2);
        const barnetDiv = getCardDiv(screen.getAllByText('Barnet')[1]!);

        expect(checkAndGetParentDiv(barnetDiv.getByText('Er barnet født?')).getByText('Ja')).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(barnetDiv.getByText('Hvor mange barn har du fått?')).getByText('Ett barn'),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(barnetDiv.getByText('Når ble barnet født?')).getByText('15.03.2021'),
        ).toBeInTheDocument();

        expect(screen.getByText('Jeg kan ikke oppgi den andre forelderen')).toBeInTheDocument();
        expect(screen.getByText(/Arbeidsgiver AS/)).toBeInTheDocument();
        expect(
            screen.getByText(
                'Arbeidsgiveren din blir kontaktet av Nav for å sende opplysninger om din inntekt. Dette vil skje fire uker før du skal starte permisjonen.',
            ),
        ).toBeInTheDocument();
    });

    it('Skal vise informasjon om annen forelder som mor deler omsorgen med', () => {
        render(<MorMedAnnenForelderUgift.Component />);

        expect(screen.getAllByText('Den andre forelderen')).toHaveLength(2);
        const denAndreForelderenDiv = getCardDiv(screen.getAllByText('Den andre forelderen')[1]!);

        expect(
            checkAndGetParentDiv(denAndreForelderenDiv.getByText('Navn og fødselsnummer')).getByText(
                'Espen Utvikler, 08099017784',
            ),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(denAndreForelderenDiv.getByText('Er dere sammen om omsorgen for barnet?')).getByText(
                'Ja',
            ),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(
                denAndreForelderenDiv.getByText('Har den andre forelderen rett til foreldrepenger i Norge?'),
            ).getByText('Ja'),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(
                denAndreForelderenDiv.getByText('Har du orientert den andre forelderen om søknaden din?'),
            ).getByText('Nei'),
        ).toBeInTheDocument();
    });

    it('Skal vise riktig informasjon om aleneomsorg', () => {
        render(<MorMedAleneOmsorg.Component />);

        expect(screen.getAllByText('Den andre forelderen')).toHaveLength(2);
        const denAndreForelderenDiv = getCardDiv(screen.getAllByText('Den andre forelderen')[1]!);

        expect(
            checkAndGetParentDiv(denAndreForelderenDiv.getByText('Navn og fødselsnummer')).getByText(
                'Ingen Omsorg, 08099017784',
            ),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(denAndreForelderenDiv.getByText('Er dere sammen om omsorgen for barnet?')).getByText(
                'Nei',
            ),
        ).toBeInTheDocument();
    });

    it('Skal vise riktig informasjon om aleneomsorg når far er søker', () => {
        render(<FarMedAleneOmsorg.Component />);

        expect(screen.getAllByText('Den andre forelderen')).toHaveLength(2);
        const denAndreForelderenDiv = getCardDiv(screen.getAllByText('Den andre forelderen')[1]!);

        expect(
            checkAndGetParentDiv(denAndreForelderenDiv.getByText('Navn og fødselsnummer')).getByText(
                'Ingen Omsorg, 02520489226',
            ),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(denAndreForelderenDiv.getByText('Er dere sammen om omsorgen for barnet?')).getByText(
                'Nei',
            ),
        ).toBeInTheDocument();
    });

    describe('informasjon om farskapserklæring', () => {
        it('skal vises til mor når barnet er ufødt og hun ikke er gift med faren', () => {
            render(<MorMedAnnenForelderUgift.Component />);

            expect(screen.getByText('Har du og far erklært farskap?')).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Her kan han erklære farskap digitalt.' })).toBeInTheDocument();
        });

        it('skal vises til far når barnet er ufødt og han ikke er gift', () => {
            render(<FarMedAleneOmsorg.Component />);

            expect(screen.getByText('Har du og mor erklært farskap?')).toBeInTheDocument();
            expect(screen.getByRole('link', { name: 'Her kan du erklære farskap digitalt.' })).toBeInTheDocument();
        });

        it.each([
            ['søker er gift', { søkerInfo: { ...MorMedAnnenForelderUgift.composed.args.søkerInfo, erGift: true } }],
            ['barnet er født', { barn: Default.composed.args.barn }],
            [
                'annen forelder er medmor',
                {
                    annenForelder: {
                        kanIkkeOppgis: false,
                        fornavn: 'Medmor',
                        etternavn: 'Medmorsen',
                        fnr: '00000000000',
                        harRettPåForeldrepengerINorge: true,
                        erAleneOmOmsorg: false,
                    } satisfies AnnenForelder,
                },
            ],
        ])('skal ikke vises til mor når %s', (_beskrivelse, avvik) => {
            render(<MorMedAnnenForelderUgift.Component {...avvik} />);

            expect(screen.getByText('Send søknaden')).toBeInTheDocument();
            expect(screen.queryByText('Har du og far erklært farskap?')).not.toBeInTheDocument();
        });
    });

    it('Skal vise informasjon om adoptert barn', async () => {
        render(<MorMedAdoptertBarn.Component />);

        expect(await screen.findAllByText('Oppsummering')).toHaveLength(2);

        expect(await screen.findAllByText('Barnet')).toHaveLength(2);
        const barnetDiv = getCardDiv(screen.getAllByText('Barnet')[1]!);

        expect(
            checkAndGetParentDiv(barnetDiv.getByText('Gjelder søknaden din stebarnsadopsjon?')).getByText('Ja'),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(barnetDiv.getByText('Oppgi datoen for stebarnsadopsjon')).getByText('01.10.2021'),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(barnetDiv.getByText('Hvor mange barn skal du adoptere?')).getByText('Ett barn'),
        ).toBeInTheDocument();
    });

    it('Skal vise informasjon om utenlandsopphold', async () => {
        render(<MorMedUtenlandsopphold.Component />);

        expect(await screen.findAllByText('Oppsummering')).toHaveLength(2);
        await userEvent.click(screen.getAllByText('Bo i utlandet')[1]!);

        expect(screen.getByText('Hvilket land har du bodd i de siste 12 månedene?')).toBeInTheDocument();
        expect(screen.getAllByText('Sverige')).toHaveLength(2);
        expect(
            screen.getByText(
                'Fra ' +
                    dayjs().subtract(10, 'months').format(DDMMYYYY_DATE_FORMAT) +
                    ' til ' +
                    dayjs().subtract(1, 'days').format(DDMMYYYY_DATE_FORMAT),
            ),
        ).toBeInTheDocument();

        expect(screen.getByText('Hvilket land skal du bo i de neste 12 månedene?')).toBeInTheDocument();
        expect(screen.getAllByText('Sverige')).toHaveLength(2);
        expect(
            screen.getByText('Fra i dag til ' + dayjs().add(100, 'days').format(DDMMYYYY_DATE_FORMAT)),
        ).toBeInTheDocument();
    });

    it('Skal vise informasjon om arbeidsforhold og andre inntekter', async () => {
        render(<MorMedArbeidsforholdOgAndreInntekter.Component />);

        expect(await screen.findAllByText('Arbeidsforhold og inntekt')).toHaveLength(2);
        expect(
            screen.getByText('blir kontaktet av Nav for å sende opplysninger om din inntekt', { exact: false }),
        ).toBeInTheDocument();

        const arbeidsforholdOgInntektDiv = getCardDiv(screen.getAllByText('Arbeidsforhold og inntekt')[1]!);

        expect(
            checkAndGetParentDiv(arbeidsforholdOgInntektDiv.getByText('Auto Joachim Bilpleie, 80%')).getByText(
                'Org nr: 1, 01.01.2015 - Pågående',
            ),
        ).toBeInTheDocument();
    });

    it('Skal vise landnavn og ikke landkode for jobb i utlandet', async () => {
        render(<MorMedAndreInntekterJobbIUtlandet.Component />);

        expect(await screen.findAllByText('Oppsummering')).toHaveLength(2);
        await userEvent.click(screen.getAllByText('Andre inntekter')[1]!);

        expect(
            checkAndGetParentDiv(screen.getByText('Hvilket land har du jobbet i?')).getByText('Sverige'),
        ).toBeInTheDocument();
        expect(screen.queryByText('SWE')).not.toBeInTheDocument();
    });

    it('Skal vise informasjon om uttaksplan', async () => {
        await act(() => FarMedUførMorUgift.run());

        const dinPlanDiv = getCardDiv(screen.getByText('Din plan'));
        await dinPlanDiv.findByText('3 uker av 10 uker med foreldrepenger uten aktivitetskrav');

        const duHarPlanlagtDiv = checkAndGetParentDiv(dinPlanDiv.getByText('Du har planlagt'));
        expect(
            duHarPlanlagtDiv.getByText('3 uker av 10 uker med foreldrepenger uten aktivitetskrav'),
        ).toBeInTheDocument();
        expect(
            duHarPlanlagtDiv.getByText('25 uker av 30 uker med foreldrepenger med aktivitetskrav'),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(dinPlanDiv.getByText('Onsdag 24.11.21 - tirsdag 14.12.21')).getByText(
                /Foreldrepenger uten aktivitetskrav/,
            ),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(dinPlanDiv.getByText('Onsdag 15.12.21 - tirsdag 07.06.22')).getByText(
                /Foreldrepenger med aktivitetskrav/,
            ),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(
                dinPlanDiv.getByText(
                    'Ønsker du at vi endrer perioden som starter ved termin til å starte fra fødselsdato når barnet blir født?',
                ),
            ).getByText('Nei'),
        ).toBeInTheDocument();
    });

    it('Skal vise «Du har planlagt» med far sine egne perioder når far er søker og har aleneomsorg', async () => {
        await act(() => FarMedAleneOmsorg.run());

        const dinPlanDiv = getCardDiv(screen.getByText('Din plan'));
        await dinPlanDiv.findByText('3 uker av 10 uker med foreldrepenger uten aktivitetskrav');

        const duHarPlanlagtDiv = checkAndGetParentDiv(dinPlanDiv.getByText('Du har planlagt'));
        expect(
            duHarPlanlagtDiv.getByText('3 uker av 10 uker med foreldrepenger uten aktivitetskrav'),
        ).toBeInTheDocument();
        expect(
            duHarPlanlagtDiv.getByText('25 uker av 30 uker med foreldrepenger med aktivitetskrav'),
        ).toBeInTheDocument();
    });

    it('Skal vise «Du har planlagt» med far sine egne perioder når mor har rett til foreldrepenger i EØS', async () => {
        await act(() => FarMedMorSomHarRettIEØS.run());

        const dinPlanDiv = getCardDiv(screen.getByText('Din plan'));
        await dinPlanDiv.findByText('6 uker og 4 dager av 15 uker av din kvote (fedrekvoten)');

        const duHarPlanlagtDiv = checkAndGetParentDiv(dinPlanDiv.getByText('Du har planlagt'));
        expect(
            duHarPlanlagtDiv.getByText('6 uker og 4 dager av 15 uker av din kvote (fedrekvoten)'),
        ).toBeInTheDocument();
        expect(duHarPlanlagtDiv.getByText('14 uker og 4 dager av 16 uker av fellesperioden')).toBeInTheDocument();
    });

    it('skal vise en gjenopprettingsside når uttaksplanen mangler', async () => {
        const gåTilNesteSide = vi.fn();
        render(<ManglerUttaksplan.Component gåTilNesteSide={gåTilNesteSide} />);

        expect(screen.getByRole('heading', { name: 'Planen din mangler' })).toBeInTheDocument();
        expect(screen.getByText('Du må fullføre planen før du kan se oppsummeringen.')).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Gå til planen' }));

        expect(gåTilNesteSide).toHaveBeenCalledWith({
            type: 'update',
            key: ContextDataType.APP_ROUTE,
            data: SøknadRoutes.UTTAKSPLAN,
        });
    });

    it('skal sende brukeren til planen når innsendingen stoppes fordi planen mangler perioder', async () => {
        const gåTilNesteSide = vi.fn();
        await act(() =>
            ManglerUttaksperioderVedInnsending.run({
                args: { ...ManglerUttaksperioderVedInnsending.composed.args, gåTilNesteSide },
            }),
        );

        await userEvent.click(
            screen.getByText(
                'Jeg har gjort meg kjent med vilkårene for å motta foreldrepenger, og skal ha omsorgen for barnet i perioden jeg søker om.',
            ),
        );
        await userEvent.click(screen.getByText('Send søknaden'));

        expect(await screen.findByRole('heading', { name: 'Planen din mangler perioder' })).toBeInTheDocument();
        expect(screen.getByText('Du må legge inn perioder i planen før du kan sende søknaden.')).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Gå til planen' }));

        expect(gåTilNesteSide).toHaveBeenCalledWith({
            type: 'update',
            key: ContextDataType.APP_ROUTE,
            data: SøknadRoutes.UTTAKSPLAN,
        });
    });

    it('Skal vise "Foreldrepenger uten aktivitetskrav" når mor er ufør', async () => {
        render(<FarMedUførMorUgift.Component />);

        const dinPlanDiv = getCardDiv(screen.getByText('Din plan'));
        const periodeRow = await screen.findByText('Onsdag 24.11.21 - tirsdag 14.12.21');

        expect(
            checkAndGetParentDiv(
                dinPlanDiv.getByText(
                    'Ønsker du at vi endrer perioden som starter ved termin til å starte fra fødselsdato når barnet blir født?',
                ),
            ).getByText('Nei'),
        ).toBeInTheDocument();
        expect(checkAndGetParentDiv(periodeRow).getByText(/Foreldrepenger uten aktivitetskrav/)).toBeInTheDocument();
    });

    it('Skal vise avslått periode som trekker dager som «Trekte dager», ikke som uttak', async () => {
        render(<FarMedUførMorUgiftMedTaptPeriode.Component />);

        const dinPlanDiv = getCardDiv(screen.getByText('Din plan'));
        const periodeRow = await dinPlanDiv.findByText('Onsdag 08.06.22 - tirsdag 21.06.22');

        const periodeDiv = checkAndGetParentDiv(periodeRow);
        expect(periodeDiv.getByText('Trekte dager')).toBeInTheDocument();
        expect(periodeDiv.queryByText(/Foreldrepenger med aktivitetskrav/)).not.toBeInTheDocument();
    });

    it('Skal vise arbeid og stillingsprosent for gradert overføringsperiode', async () => {
        await act(() => VisGradertOverføringsperiode.run());

        const dinPlanDiv = getCardDiv(screen.getByText('Din plan'));

        const gradertDiv = checkAndGetParentDiv(await dinPlanDiv.findByText('Onsdag 26.01.22 - tirsdag 15.02.22'));
        expect(gradertDiv.getByText(/Jeg skal kombinere perioden med arbeid/)).toBeInTheDocument();
        expect(gradertDiv.getByText('Ja')).toBeInTheDocument();
        expect(gradertDiv.getByText(/Stillingsprosent/)).toBeInTheDocument();
        expect(gradertDiv.getByText('50')).toBeInTheDocument();
        expect(gradertDiv.getByText(/Arbeidssted/)).toBeInTheDocument();

        const ugradertDiv = checkAndGetParentDiv(dinPlanDiv.getByText('Onsdag 16.02.22 - tirsdag 01.03.22'));
        expect(ugradertDiv.getByText(/Jeg skal kombinere perioden med arbeid/)).toBeInTheDocument();
        expect(ugradertDiv.getByText('Nei')).toBeInTheDocument();
        expect(ugradertDiv.queryByText(/Stillingsprosent/)).not.toBeInTheDocument();
    });

    it('Skal vise informasjon om at mor har rett til foreldrepenger i EØS', async () => {
        render(<FarMedMorSomHarRettIEØS.Component />);

        expect(await screen.findAllByText('Oppsummering')).toHaveLength(2);

        expect(screen.getAllByText('Den andre forelderen')).toHaveLength(2);
        const denAndreForelderenDiv = getCardDiv(screen.getAllByText('Den andre forelderen')[1]!);

        expect(
            checkAndGetParentDiv(denAndreForelderenDiv.getByText('Navn og fødselsnummer')).getByText(
                'Anne Forelder, 02520489226',
            ),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(denAndreForelderenDiv.getByText('Er dere sammen om omsorgen for barnet?')).getByText(
                'Ja',
            ),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(
                denAndreForelderenDiv.getByText('Har den andre forelderen rett til foreldrepenger i Norge?'),
            ).getByText('Nei'),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(
                denAndreForelderenDiv.getByText(
                    'Har den andre forelderen oppholdt seg fast i et annet EØS-land enn Norge ett år før barnet ble født?',
                ),
            ).getByText('Ja'),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(
                denAndreForelderenDiv.getByText(
                    'Har den andre forelderen rett til pengestøtte i et annet EØS-land som tilsvarer foreldrepenger i Norge?',
                ),
            ).getByText('Ja'),
        ).toBeInTheDocument();
    });

    it('Skal ikke vise spørsmål om annen forelder har rett hvis de har innvilget perioder fra vedtak', async () => {
        await act(() => FarMedMorSomHarVedtak.run());

        expect(screen.getAllByText('Den andre forelderen')).toHaveLength(2);
        await waitFor(() => {
            expect(
                screen.queryByText('Har den andre forelderen rett til foreldrepenger i Norge?', { exact: false }),
            ).not.toBeInTheDocument();
        });
    });

    it('Skal vise informasjon om at mor har hatt opphold men ikke rett til foreldrepenger i EØS', async () => {
        render(<FarMedMorSomHarOppholdsSegIEØSMenIkkeHarRettIEØS.Component />);

        expect(await screen.findAllByText('Oppsummering')).toHaveLength(2);

        expect(screen.getAllByText('Den andre forelderen')).toHaveLength(2);
        const denAndreForelderenDiv = getCardDiv(screen.getAllByText('Den andre forelderen')[1]!);

        expect(
            checkAndGetParentDiv(denAndreForelderenDiv.getByText('Navn og fødselsnummer')).getByText(
                'Anne Forelder, 02520489226',
            ),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(denAndreForelderenDiv.getByText('Er dere sammen om omsorgen for barnet?')).getByText(
                'Ja',
            ),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(
                denAndreForelderenDiv.getByText('Har den andre forelderen rett til foreldrepenger i Norge?'),
            ).getByText('Nei'),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(
                denAndreForelderenDiv.getByText(
                    'Har den andre forelderen oppholdt seg fast i et annet EØS-land enn Norge ett år før barnet ble født?',
                ),
            ).getByText('Ja'),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(
                denAndreForelderenDiv.getByText(
                    'Har den andre forelderen rett til pengestøtte i et annet EØS-land som tilsvarer foreldrepenger i Norge?',
                ),
            ).getByText('Nei'),
        ).toBeInTheDocument();
    });

    it('Skal vise informasjon om at mor har rett til foreldrepenger i Norge og ikke vise info om EØS eller uføretrygd', async () => {
        render(<FarMedMorSomHarRettINorge.Component />);

        expect(await screen.findAllByText('Oppsummering')).toHaveLength(2);

        const denAndreForelderenDiv = getCardDiv(screen.getAllByText('Den andre forelderen')[1]!);

        expect(
            checkAndGetParentDiv(denAndreForelderenDiv.getByText('Navn og fødselsnummer')).getByText(
                'Frida Norsk, 02520489226',
            ),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(denAndreForelderenDiv.getByText('Er dere sammen om omsorgen for barnet?')).getByText(
                'Ja',
            ),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(
                denAndreForelderenDiv.getByText('Har den andre forelderen rett til foreldrepenger i Norge?'),
            ).getByText('Ja'),
        ).toBeInTheDocument();
        expect(
            checkAndGetParentDiv(
                denAndreForelderenDiv.getByText('Har du orientert den andre forelderen om søknaden din?'),
            ).getByText('Nei'),
        ).toBeInTheDocument();
    });

    it('Skal gå til dokumentasjon når førstegangssøknad og en går til forrige steg', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        render(
            <Default.Component
                gåTilNesteSide={gåTilNesteSide}
                mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
            />,
        );

        expect(await screen.findAllByText('Oppsummering')).toHaveLength(2);
        await userEvent.click(screen.getByText('Forrige steg'));

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

        expect(gåTilNesteSide).toHaveBeenCalledTimes(1);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: SøknadRoutes.DOKUMENTASJON,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it('Skal gå til uttaksplan når endringssøknad og en går til forrige steg', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        render(
            <ErEndringssøknad.Component
                gåTilNesteSide={gåTilNesteSide}
                mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
            />,
        );

        expect(await screen.findAllByText('Oppsummering')).toHaveLength(2);
        await userEvent.click(screen.getByText('Forrige steg'));

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

        expect(gåTilNesteSide).toHaveBeenCalledTimes(1);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: SøknadRoutes.DOKUMENTASJON,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it('Far er hovedsøker - Skal vise krav om dokumentasjon for mors arbeid når hun jobber mindre enn 75%', async () => {
        await act(() => FarSøkerMorMåDokumentereArbeid.run());

        expect(await screen.findAllByText('Oppsummering')).toHaveLength(2);

        expect(screen.getByText('Navn og fødselsnummer')).toBeInTheDocument();
        expect(screen.getByText('Kari Nordmann, 02520489226')).toBeInTheDocument();
        expect(screen.getByText('Er dere sammen om omsorgen for barnet?')).toBeInTheDocument();
        expect(screen.getByText('Har den andre forelderen rett til foreldrepenger i Norge?')).toBeInTheDocument();
        expect(screen.getByText('Har du orientert den andre forelderen om søknaden din?')).toBeInTheDocument();
        expect(screen.getAllByText('Ja')).toHaveLength(4);

        expect(screen.getByText('Dokumentasjon på at mor er i arbeid (mangler)')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Du må legge ved bekreftelse fra Kari sin arbeidsgiver som viser hvilken periode hun skal jobbe og i hvilken stillingsprosent.' +
                    ' Dersom Kari er selvstendig næringsdrivende, frilanser eller er ansatt i eget AS skriver hun denne bekreftelsen selv.',
            ),
        ).toBeInTheDocument();
    });

    it('Far er hovedsøker - Skal vise krav om dokumentasjon for mors arbeid når far ønsker samtidig uttak i fellesperioden', async () => {
        await act(() => FarErSøkerMorSøkerSamtidigUttakIFellesperiodeKreverDokumentasjon.run());

        expect(await screen.findAllByText('Oppsummering')).toHaveLength(2);

        expect(await screen.findByText('5 uker av 16 uker av fellesperioden')).toBeInTheDocument();

        expect(screen.getByText('Navn og fødselsnummer')).toBeInTheDocument();
        expect(screen.getByText('Kari Nordmann, 02520489226')).toBeInTheDocument();
        expect(screen.getByText('Er dere sammen om omsorgen for barnet?')).toBeInTheDocument();
        expect(screen.getByText('Har den andre forelderen rett til foreldrepenger i Norge?')).toBeInTheDocument();
        expect(screen.getByText('Har du orientert den andre forelderen om søknaden din?')).toBeInTheDocument();
        expect(screen.getAllByText('Ja')).toHaveLength(6);

        expect(
            await screen.findByText('Den andre forelderen må selv sende oss en søknad for sine perioder.'),
        ).toBeInTheDocument();

        expect(screen.getByText('Periodene med foreldrepenger til den andre forelderen')).toBeInTheDocument();
        expect(screen.getAllByText('Fellesperiode', { selector: 'dd' })).toHaveLength(2);
        const samtidigUttakLabel = screen.getAllByText('Vi skal ha samtidig uttak:')[0]!;
        expect(samtidigUttakLabel).toBeInTheDocument();
        expect(samtidigUttakLabel.nextSibling).toHaveTextContent('Ja');
    });

    it('Far er hovedsøker - Skal ikke vise advarsel om annen parts perioder når mor har søkt selv', async () => {
        await act(() => FarErSøkerOgMorHarSøktUtenVedtak.run());

        expect(await screen.findByText('Periodene med foreldrepenger til den andre forelderen')).toBeInTheDocument();
        // Spørsmålet skjules først når uttaksplan-svaret med mors plan er kommet.
        await waitFor(() =>
            expect(
                screen.queryByText('Har den andre forelderen rett til foreldrepenger i Norge?'),
            ).not.toBeInTheDocument(),
        );
        expect(
            screen.queryByText('Den andre forelderen må selv sende oss en søknad for sine perioder.'),
        ).not.toBeInTheDocument();
    });

    it('Skal vise advarsel når mor har lagt inn perioder for far i endringssøknaden', async () => {
        await act(() => EndringssøknadMorHarLagtInnPerioderForFar.run());

        expect(await screen.findByText('Periodene med foreldrepenger til den andre forelderen')).toBeInTheDocument();
        expect(
            screen.getByText('Den andre forelderen må selv sende oss en søknad for sine perioder.'),
        ).toBeInTheDocument();
    });

    it('Skal ikke vise advarsel når fars perioder i endringssøknaden bare er delt opp', async () => {
        await act(() => EndringssøknadMedUendredePerioderForFar.run());

        expect(await screen.findByText('Periodene med foreldrepenger til den andre forelderen')).toBeInTheDocument();
        expect(
            screen.queryByText('Den andre forelderen må selv sende oss en søknad for sine perioder.'),
        ).not.toBeInTheDocument();
    });

    it('Skal informere om søknadsfristen når søkeren har søkt om foreldrepenger mer enn tre måneder tilbake i tid', async () => {
        await act(() => Default.run());

        expect(
            await screen.findByText(
                'Søknadsfristen er tre måneder. Du har søkt om foreldrepenger som er lenger tilbake i tid enn søknadsfristen. Vi vil nå vurdere om du har rett på foreldrepenger for perioden som er mer enn tre måneder siden.',
            ),
        ).toBeInTheDocument();
    });

    it('Skal ikke informere om søknadsfristen når uttaket er innenfor fristen', async () => {
        await act(() => MorSøkerInnenforSøknadsfristen.run());

        expect(await screen.findByText('Dine perioder med foreldrepenger')).toBeInTheDocument();
        expect(screen.queryByText('Søknadsfristen er tre måneder.', { exact: false })).not.toBeInTheDocument();
    });

    it('Skal forklare at søkeren ikke har foreldrepenger fra endringsdatoen når de siste periodene er slettet', async () => {
        await act(() => EndringssøknadMorHarSlettetSisteDelAvUttaket.run());

        expect(
            await screen.findByText(
                'Du har ikke lagt inn foreldrepenger fra og med 01.03.2022. Når du skal ta ut mer foreldrepenger, må du sende en ny søknad.',
            ),
        ).toBeInTheDocument();
    });

    it('Skal ikke forklare opphør når søkeren ikke har endret sine egne perioder', async () => {
        await act(() => EndringssøknadMedUendredePerioderForFar.run());

        expect(await screen.findByText('Periodene med foreldrepenger til den andre forelderen')).toBeInTheDocument();
        expect(screen.queryByText('Du har ikke lagt inn foreldrepenger', { exact: false })).not.toBeInTheDocument();
    });

    it('Far er hovedsøker - Skal ikke vise krav om dokumentasjon når mor jobber 75% eller mer', async () => {
        await act(() => FarSøkerMorMåIkkeDokumentereArbeid.run());

        expect(await screen.findAllByText('Den andre forelderen')).toHaveLength(2);

        expect(screen.getByText('Navn og fødselsnummer')).toBeInTheDocument();
        expect(screen.getByText('Kari Nordmann, 02520489226')).toBeInTheDocument();
        expect(screen.getByText('Er dere sammen om omsorgen for barnet?')).toBeInTheDocument();
        expect(screen.getByText('Har den andre forelderen rett til foreldrepenger i Norge?')).toBeInTheDocument();
        expect(screen.getByText('Har du orientert den andre forelderen om søknaden din?')).toBeInTheDocument();
        expect(screen.getAllByText('Ja')).toHaveLength(4);

        expect(screen.queryByText('Dokumentasjon på at mor er i arbeid (mangler)')).not.toBeInTheDocument();
        expect(
            screen.queryByText(
                'Du må legge ved bekreftelse fra Kari sin arbeidsgiver som viser hvilken periode hun skal jobbe og i hvilken stillingsprosent.' +
                    ' Dersom Kari er selvstendig næringsdrivende, frilanser eller er ansatt i eget AS skriver hun denne bekreftelsen selv.',
            ),
        ).not.toBeInTheDocument();
    });

    it('Far er hovedsøker - Skal vise krav om dokumentasjon for utdanning men ikke for arbeid', async () => {
        await act(() => FarSøkerMorMåIkkeDokumentereArbeidMåDokumenterUtdanning.run());

        expect(await screen.findAllByText('Oppsummering')).toHaveLength(2);

        expect(screen.getByText('Navn og fødselsnummer')).toBeInTheDocument();
        expect(screen.getByText('Kari Nordmann, 02520489226')).toBeInTheDocument();
        expect(screen.getByText('Er dere sammen om omsorgen for barnet?')).toBeInTheDocument();
        expect(screen.getByText('Har den andre forelderen rett til foreldrepenger i Norge?')).toBeInTheDocument();
        expect(screen.getByText('Har du orientert den andre forelderen om søknaden din?')).toBeInTheDocument();
        expect(screen.getAllByText('Ja')).toHaveLength(4);

        expect(screen.queryByText('Dokumentasjon på at mor er i arbeid')).not.toBeInTheDocument();
        expect(
            screen.queryByText(
                'Du må legge ved bekreftelse fra Kari sin arbeidsgiver som viser hvilken periode hun skal jobbe og i hvilken stillingsprosent.',
            ),
        ).not.toBeInTheDocument();
        expect(screen.queryByText('Dokumentasjon på at mor er i arbeid (mangler)')).not.toBeInTheDocument();
        expect(screen.getByText('Dokumentasjon på at mor studerer (mangler)')).toBeInTheDocument();

        expect(
            screen.getByText('Du må legge ved bekreftelse på at Kari er fulltidsstudent. Bekreftelsen må vise', {
                exact: false,
            }),
        ).toBeInTheDocument();

        expect(screen.getByText('navn og fødselsnummer')).toBeInTheDocument();
        expect(screen.getByText('studiested, fag eller studieprogram')).toBeInTheDocument();
        expect(screen.getByText('oppstart og varighet av studiet')).toBeInTheDocument();
        expect(
            screen.getByText('har mor søkt om permisjon fra studiet en periode må dette komme frem i dokumentasjonen'),
        ).toBeInTheDocument();
    });

    it('Skal ikke vise samtidig uttak når annen part har ferie i perioden', async () => {
        render(
            <FarMedMorSomHarRettINorge.Component
                uttaksplan={[
                    {
                        fom: '2022-04-13',
                        tom: '2022-04-26',
                        søker: {
                            forelder: 'FAR_MEDMOR',
                            kontoType: 'FEDREKVOTE',
                            samtidigUttak: 100,
                            flerbarnsdager: false,
                        },
                        annenPart: {
                            forelder: 'MOR',
                            utsettelseÅrsak: 'FERIE',
                            flerbarnsdager: false,
                        },
                    },
                ]}
            />,
        );

        expect(await screen.findAllByText('Oppsummering')).toHaveLength(2);
        expect(screen.queryByText('Vi skal ha samtidig uttak:')).not.toBeInTheDocument();
    });

    it('Skal vise samtidig uttak for begge foreldre selv om bare én har oppgitt prosent, men ikke når bare søker har uttak', async () => {
        render(
            <FarMedMorSomHarRettINorge.Component
                uttaksplan={[
                    {
                        fom: '2022-03-30',
                        tom: '2022-04-12',
                        søker: {
                            forelder: 'FAR_MEDMOR',
                            kontoType: 'FEDREKVOTE',
                            samtidigUttak: 50,
                            flerbarnsdager: false,
                        },
                        annenPart: {
                            forelder: 'MOR',
                            kontoType: 'MØDREKVOTE',
                            flerbarnsdager: false,
                        },
                    },
                    {
                        fom: '2022-04-13',
                        tom: '2022-04-26',
                        søker: {
                            forelder: 'FAR_MEDMOR',
                            kontoType: 'FEDREKVOTE',
                            samtidigUttak: 100,
                            flerbarnsdager: false,
                        },
                    },
                ]}
            />,
        );

        expect(await screen.findAllByText('Oppsummering')).toHaveLength(2);
        expect(screen.getAllByText('Vi skal ha samtidig uttak:')).toHaveLength(2);
    });
    it('Skal vise registrert valg om flerbarnsdager selv om perioden ikke lenger er samtidig uttak', async () => {
        render(
            <FarMedMorSomHarRettINorge.Component
                barn={{ type: BarnType.FØDT, fødselsdatoer: ['2021-03-15'], antallBarn: 2 }}
                uttaksplan={[
                    {
                        fom: '2022-03-30',
                        tom: '2022-04-12',
                        søker: { forelder: 'FAR_MEDMOR', kontoType: 'FEDREKVOTE', flerbarnsdager: false },
                    },
                    {
                        fom: '2022-04-13',
                        tom: '2022-04-26',
                        annenPart: {
                            forelder: 'MOR',
                            kontoType: 'MØDREKVOTE',
                            samtidigUttak: 100,
                            flerbarnsdager: true,
                        },
                    },
                ]}
            />,
        );

        expect(await screen.findAllByText('Oppsummering')).toHaveLength(2);
        expect(screen.getByText('Frida ønsker å benytte meg av flerbarnsdager:')).toBeInTheDocument();
        expect(screen.queryByText('Vi skal ha samtidig uttak:')).not.toBeInTheDocument();
    });
});
