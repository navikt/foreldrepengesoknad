import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';
import { afterEach, beforeEach, vi } from 'vitest';

import { BarnType } from '@navikt/fp-constants';
import { UttakPeriodeDto } from '@navikt/fp-types';

import * as stories from './Uttaksplankalender.stories';

const {
    MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering,
    FarSøkerMedSamtidigUttakMorUtsettelseMorOgGradering,
    MorSøkerMedGradertMødrekvote,
    FødselOgBarnehagestartIMødrekvoten,
    FødselUtenforPerioder,
    MorAvslåttPeriodeUtenTapteDager,
    FarSøkerMedTapteDagerOgFerie,
    MorSøkerMedFlereUtsettelser,
    HarPeriode11UkerFørFamiliehendelseDato,
    VisFarsAktivitetsfriKvote,
    MorOverførerFarsKvote,
    SamtidigUttak,
    MorSøkerOgFarHarEøsPeriode,
    MorSøkerSamtidigMedFarsEøsPeriode,
    FarSøkerOgMorHarEøsPeriode,
    MarkerPeriodeNårFarHarFellesperiodeOgMorsAktivitetMåFyllesUt,
    MarkerFødselsdatoNårGraderingsaktivitetMangler,
    MarkerPeriodeNårGraderingsaktivitetMangler,
    FarsUttakMorForSyk,
    FarSøkerEtterAtMorHarSøkt,
    MedArbeidsforhold,
    SkalHaPeriodeMedFratrekkForPleiepenger,
    HarUtsettelse,
    FlerbarnMorOgFar,
    SkalIkkeViseAvslåttePerioderSomOverlapperMedAndrePerioder,
    KunFarHarRettOgHarPauseperiode,
    SkalViseAvslåttPeriodeKorrekt,
    SkalIkkeMarkereAvslåttePerioderMedVarselOmMorsAktivitet,
} = stories;

const INGEN_DAGER_VALGT = 'Ingen dager er valgt. Velg en dag hvis du vil endre planen.';

const historiskKalenderArgs = {
    erEndringssøknad: true,
    barn: { type: BarnType.FØDT as const, fødselsdatoer: ['2026-06-01'], antallBarn: 1 },
    perioder: stories.MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.composed.args.perioder
        .filter((periode) => periode.fom >= '2024-05-31')
        .map((periode) => ({
            ...periode,
            fom: dayjs(periode.fom).add(118, 'week').format('YYYY-MM-DD'),
            tom: dayjs(periode.tom).add(118, 'week').format('YYYY-MM-DD'),
        })),
};

describe('UttaksplanKalender', () => {
    let opprinneligTid: Date;
    beforeEach(() => {
        opprinneligTid = new Date();
        // Testene er skrevet for mobilvisning, der redigeringspanelet starter minimert.
        vi.stubGlobal('matchMedia', (query: string) => ({
            matches: false,
            media: query,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        }));
    });
    afterEach(() => {
        vi.setSystemTime(opprinneligTid);
        vi.unstubAllGlobals();
    });

    it('skal ikke vise samtidig uttak der bare søker har samtidigUttak etter at annen part har fjernet sin del', () => {
        render(
            <MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component
                perioder={[
                    {
                        fom: '2024-04-04',
                        tom: '2024-04-17',
                        søker: { forelder: 'MOR', kontoType: 'MØDREKVOTE', samtidigUttak: 100, flerbarnsdager: false },
                        annenPart: { forelder: 'FAR_MEDMOR', kontoType: 'FEDREKVOTE', flerbarnsdager: false },
                    },
                    {
                        fom: '2024-04-18',
                        tom: '2024-05-01',
                        søker: { forelder: 'MOR', kontoType: 'MØDREKVOTE', samtidigUttak: 100, flerbarnsdager: false },
                    },
                ]}
            />,
        );

        const april = screen.getByTestId('year:2024;month:3');
        expect(within(april).getByTestId('day:17;dayColor:LIGHTGREENBLUE')).toBeInTheDocument();
        expect(within(april).getByTestId('day:18;dayColor:BLUE')).toBeInTheDocument();
        expect(within(april).getAllByTestId('dayColor:LIGHTGREENBLUE', { exact: false })).toHaveLength(10);
        expect(within(april).getByTestId('day:17;dayColor:LIGHTGREENBLUE')).toHaveAccessibleName(
            expect.stringContaining('Samtidig uttaksperiode'),
        );
        expect(within(april).getByTestId('day:18;dayColor:BLUE')).toHaveAccessibleName(
            expect.stringContaining('Mødrekvote'),
        );
    });

    it('skal vise 100 % for forelderen uten samtidigUttak, uten å forhåndsfylle prosenten i skjemaet', async () => {
        render(
            <MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component
                perioder={[
                    {
                        fom: '2024-04-04',
                        tom: '2024-04-17',
                        søker: { forelder: 'MOR', kontoType: 'MØDREKVOTE', flerbarnsdager: false },
                        annenPart: {
                            forelder: 'FAR_MEDMOR',
                            kontoType: 'FEDREKVOTE',
                            samtidigUttak: 100,
                            flerbarnsdager: false,
                        },
                    },
                ]}
            />,
        );

        const april = screen.getByTestId('year:2024;month:3');
        await userEvent.click(within(april).getByTestId('day:10;dayColor:LIGHTGREENBLUE'));
        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        const panel = screen.getByTestId('eksisterende-periode-2024-04-04-2024-04-17');
        expect(within(panel).getByText('Mor har 100 % mødrekvote')).toBeInTheDocument();
        expect(within(panel).getByText('Far har 100 % fedrekvote')).toBeInTheDocument();

        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByLabelText('Hvor mange prosent til mor?')).toHaveValue('');
        expect(screen.getByLabelText('Hvor mange prosent til far?')).toHaveValue('100');
    });

    it('skal lese opp valgte dager og fortelle at Tab går til endringspanelet', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const april = screen.getByTestId('year:2024;month:3');
        await userEvent.click(within(april).getByTestId('day:10;dayColor:BLUE'));

        expect(
            screen.getByText(
                /^10\. april 2024 er valgt\. Velg en sluttdato hvis du vil velge en periode, eller trykk Tab/,
            ),
        ).toBeInTheDocument();

        await userEvent.click(within(april).getByTestId('day:12;dayColor:BLUE'));

        expect(
            screen.getByText('3 dager valgt, fra 10. april 2024 til 12. april 2024. Trykk Tab for å endre.'),
        ).toBeInTheDocument();
        expect(screen.getByRole('region', { name: 'Hva vil du endre til?' })).toBeInTheDocument();
    });

    it('skal lese opp at ingen dager er valgt når brukeren fjerner siste valgte dag i kalenderen', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const april = screen.getByTestId('year:2024;month:3');
        await userEvent.click(within(april).getByTestId('day:10;dayColor:BLUE'));
        await userEvent.click(within(april).getByTestId('day:10;dayColor:DARKBLUE'));

        expect(screen.getByRole('status')).toHaveTextContent(INGEN_DAGER_VALGT);

        await userEvent.click(screen.getByText('Enkeltdager'));
        await userEvent.click(within(april).getByTestId('day:15;dayColor:BLUE'));
        await userEvent.click(within(april).getByTestId('day:15;dayColor:DARKBLUE'));

        expect(screen.getByRole('status')).toHaveTextContent(INGEN_DAGER_VALGT);
    });

    it('skal ikke lese opp at ingen dager er valgt ved første visning, bytte av modus, stopp av redigering eller fjerning i panelet', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        expect(screen.queryByText(INGEN_DAGER_VALGT)).not.toBeInTheDocument();

        const april = screen.getByTestId('year:2024;month:3');
        await userEvent.click(within(april).getByTestId('day:10;dayColor:BLUE'));
        await userEvent.click(screen.getByText('Enkeltdager'));

        expect(screen.getByRole('status')).toBeEmptyDOMElement();

        await userEvent.click(within(april).getByTestId('day:10;dayColor:BLUE'));
        await userEvent.click(screen.getByRole('button', { name: 'Stopp redigering' }));

        expect(screen.getByRole('status')).toBeEmptyDOMElement();

        await userEvent.click(within(april).getByTestId('day:10;dayColor:BLUE'));
        await userEvent.click(screen.getAllByRole('button', { name: /^1 dag valgt/ })[0]!);

        expect(within(april).getByTestId('day:10;dayColor:BLUE')).toBeInTheDocument();
        expect(screen.getByRole('status')).toBeEmptyDOMElement();
    });

    it('skal beholde periodeteksten og sette aria-selected på valgte dager', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const april = screen.getByRole('grid', { name: 'April 2024' });
        expect(april).toHaveAttribute('aria-multiselectable', 'true');
        expect(april).toHaveAccessibleDescription(expect.stringContaining('Bruk piltastene'));

        await userEvent.click(within(april).getByTestId('day:10;dayColor:BLUE'));

        const valgtDag = within(april).getByTestId('day:10;dayColor:DARKBLUE');
        expect(valgtDag.closest('td')).toHaveAttribute('aria-selected', 'true');
        expect(valgtDag).toHaveAccessibleName(expect.stringMatching(/Mødrekvote.*, valgt$/));
        expect(valgtDag).not.toHaveAccessibleName(expect.stringContaining('Har valgt'));
        expect(within(april).getByTestId('day:11;dayColor:BLUE').closest('td')).toHaveAttribute(
            'aria-selected',
            'false',
        );
    });

    it('skal vise medmorkvote for medmor som annen part i samtidig uttak', async () => {
        render(
            <MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component
                foreldreInfo={{
                    rettighetType: 'BEGGE_RETT',
                    søker: 'MOR',
                    navnPåForeldre: { mor: 'Hanne', farMedmor: 'Hilde' },
                    erMedmorDelAvSøknaden: true,
                }}
                perioder={[
                    {
                        fom: '2024-04-04',
                        tom: '2024-04-17',
                        søker: { forelder: 'MOR', kontoType: 'MØDREKVOTE', flerbarnsdager: false },
                        annenPart: {
                            forelder: 'FAR_MEDMOR',
                            kontoType: 'FEDREKVOTE',
                            samtidigUttak: 100,
                            flerbarnsdager: false,
                        },
                    },
                ]}
            />,
        );

        const april = screen.getByTestId('year:2024;month:3');
        await userEvent.click(within(april).getByTestId('day:10;dayColor:LIGHTGREENBLUE'));
        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        const panel = screen.getByTestId('eksisterende-periode-2024-04-04-2024-04-17');
        expect(within(panel).getByText('Mor har 100 % mødrekvote')).toBeInTheDocument();
        expect(within(panel).getByText('Medmor har 100 % medmorkvote')).toBeInTheDocument();
    });

    it('skal vise riktige labels og farger på periodene i kalender med gradering, samtidig uttak og tapte dager', () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        expect(screen.getByText('Din periode')).toBeInTheDocument();
        expect(screen.getByText('Fødsel')).toBeInTheDocument();
        expect(screen.getByText('Dager du kan miste')).toBeInTheDocument();
        expect(screen.getByText('Du har jobb og foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Du og Hans har permisjon samtidig')).toBeInTheDocument();
        expect(screen.getByText("Hans' periode")).toBeInTheDocument();
        expect(screen.getByText('Helg')).toBeInTheDocument();
        const mars = screen.getByTestId('year:2024;month:2');
        expect(within(mars).getByTestId('day:15;dayColor:BLUE')).toBeInTheDocument();
        expect(within(mars).getAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(12);
        expect(within(mars).getByTestId('day:29;dayColor:BLUE')).toBeInTheDocument();
        const april = screen.getByTestId('year:2024;month:3');
        expect(within(april).getByTestId('day:3;dayColor:BLUE')).toBeInTheDocument();
        expect(within(april).getByTestId('day:4;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(within(april).getByTestId('day:5;dayColor:BLUE')).toBeInTheDocument();
        expect(within(april).getAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(14);
        expect(within(april).getByTestId('day:18;dayColor:BLUE')).toBeInTheDocument();
        expect(within(april).getByTestId('day:19;dayColor:BLACK')).toBeInTheDocument();
        expect(within(april).getAllByTestId('dayColor:BLACK', { exact: false })).toHaveLength(8);
        const mai = screen.getByTestId('year:2024;month:4');
        expect(within(mai).getByTestId('day:1;dayColor:BLACK')).toBeInTheDocument();
        expect(within(mai).getAllByTestId('dayColor:BLACK', { exact: false })).toHaveLength(11);
        expect(within(mai).getByTestId('day:15;dayColor:BLACK')).toBeInTheDocument();
        expect(within(mai).getAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(6);
        expect(within(mai).getByTestId('day:31;dayColor:BLUE')).toBeInTheDocument();
        const juni = screen.getByTestId('year:2024;month:5');
        expect(within(juni).getByTestId('day:3;dayColor:BLUE')).toBeInTheDocument();
        expect(within(juni).getByTestId('day:13;dayColor:BLUE')).toBeInTheDocument();
        expect(within(juni).getByTestId('day:14;dayColor:BLUESTRIPED')).toBeInTheDocument();
        expect(within(juni).getByTestId('day:17;dayColor:BLUESTRIPED')).toBeInTheDocument();
        expect(within(juni).getByTestId('day:27;dayColor:BLUESTRIPED')).toBeInTheDocument();
        expect(within(juni).getAllByTestId('dayColor:BLUESTRIPED', { exact: false })).toHaveLength(10);
        expect(within(juni).getByTestId('day:28;dayColor:LIGHTGREENBLUE')).toBeInTheDocument();
        expect(within(juni).getAllByTestId('dayColor:LIGHTGREENBLUE', { exact: false })).toHaveLength(1);
        const juli = screen.getByTestId('year:2024;month:6');
        expect(within(juli).getByTestId('day:1;dayColor:LIGHTGREENBLUE')).toBeInTheDocument();
        expect(within(juli).getAllByTestId('dayColor:LIGHTGREENBLUE', { exact: false })).toHaveLength(2);
        expect(within(juli).getByTestId('day:2;dayColor:LIGHTGREENBLUE')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:3;dayColor:GREEN')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:15;dayColor:GREEN')).toBeInTheDocument();
    });

    it('Skal vise ha tapte dager i perioden 6 uker etter fam-dato frem til ferie', () => {
        render(<FarSøkerMedTapteDagerOgFerie.Component />);
        expect(screen.getByText('Din periode')).toBeInTheDocument();
        expect(screen.getByText('Fødsel')).toBeInTheDocument();
        expect(screen.getByText('Dager du kan miste')).toBeInTheDocument();
        expect(screen.getByText('Ferie')).toBeInTheDocument();
        expect(screen.getByText('Helg')).toBeInTheDocument();
        const juli = screen.getByTestId('year:2021;month:6');
        expect(within(juli).getByTestId('day:9;dayColor:NONE')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:12;dayColor:BLACK')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:28;dayColor:BLACK')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:29;dayColor:BLUEOUTLINE')).toBeInTheDocument();
    });
    it('Skal ikke vise utsettelsegrunn i label når en har flere typer utsettelser i planen', () => {
        render(<MorSøkerMedFlereUtsettelser.Component />);
        expect(screen.getByText('Din periode')).toBeInTheDocument();
        expect(screen.getByText('Fødsel')).toBeInTheDocument();
        expect(screen.getByText('Ferie')).toBeInTheDocument();
        expect(screen.getByText('Helg')).toBeInTheDocument();
        const juni = screen.getByTestId('year:2021;month:5');
        expect(within(juni).getByTestId('day:15;dayColor:BLUEOUTLINE')).toBeInTheDocument();
        expect(within(juni).getAllByTestId('dayColor:BLUEOUTLINE', { exact: false })).toHaveLength(10);
        expect(within(juni).getByTestId('day:29;dayColor:BLACK')).toBeInTheDocument();
        expect(within(juni).getByTestId('day:30;dayColor:BLACK')).toBeInTheDocument();

        const juli = screen.getByTestId('year:2021;month:6');
        expect(within(juli).getByTestId('day:1;dayColor:BLACK')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:9;dayColor:BLACK')).toBeInTheDocument();
        expect(within(juli).getAllByTestId('dayColor:BLACK', { exact: false })).toHaveLength(7);
    });

    it('skal markere en periode som ikke overlapper med eksisterende perioder', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const mars = screen.getByTestId('year:2024;month:2');

        await userEvent.click(within(mars).getByText('29'));

        await userEvent.click(screen.getByRole('button', { name: 'Vis tidligere måneder' }));

        await userEvent.click(within(mars).getByText('29'));

        const januar = screen.getByTestId('year:2024;month:0');

        await userEvent.click(within(januar).getByText('10'));
        await userEvent.click(within(januar).getByText('26'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        expect(screen.getAllByText('2 uker og 3 dager valgt')).toHaveLength(2);
        expect(
            screen.getByText(
                "Du har markert dager som ikke er lagt til i planen ennå. Velg 'Ny periode' for å opprette en ny periode.",
            ),
        ).toBeInTheDocument();
        expect(screen.queryByText('Valgte datoer inneholder eksisterende perioder:')).not.toBeInTheDocument();

        expect(within(januar).getByTestId('day:9;dayColor:NONE')).toBeInTheDocument();
        expect(within(januar).getByTestId('day:10;dayColor:DARKBLUE')).toBeInTheDocument();
        expect(within(januar).getByTestId('day:26;dayColor:DARKBLUE')).toBeInTheDocument();
        expect(within(januar).getByTestId('day:27;dayColor:GRAY')).toBeInTheDocument();
        expect(within(januar).getByTestId('day:29;dayColor:NONE')).toBeInTheDocument();
        expect(within(januar).getAllByTestId('dayColor:DARKBLUE', { exact: false })).toHaveLength(13);
    });

    it('skal velge enkeltperioder', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const mars = screen.getByTestId('year:2024;month:2');
        await userEvent.click(within(mars).getByText('28'));

        expect(await screen.findByText('Velg dager eller periode')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Enkeltdager'));

        await userEvent.click(screen.getByRole('button', { name: 'Vis tidligere måneder' }));

        const januar = screen.getByTestId('year:2024;month:0');

        await userEvent.click(within(januar).getByText('10'));
        await userEvent.click(within(januar).getByText('26'));

        expect(await screen.findAllByText('2 dager valgt')).toHaveLength(2);

        expect(within(januar).getByTestId('day:9;dayColor:NONE')).toBeInTheDocument();
        expect(within(januar).getByTestId('day:10;dayColor:DARKBLUE')).toBeInTheDocument();
        expect(within(januar).getByTestId('day:11;dayColor:NONE')).toBeInTheDocument();
        expect(within(januar).getByTestId('day:25;dayColor:NONE')).toBeInTheDocument();
        expect(within(januar).getByTestId('day:26;dayColor:DARKBLUE')).toBeInTheDocument();
        expect(within(januar).getByTestId('day:27;dayColor:GRAY')).toBeInTheDocument();
        expect(within(januar).getAllByTestId('dayColor:DARKBLUE', { exact: false })).toHaveLength(2);
    });

    it('skal markere en periode som overlapper med eksisterende perioder', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const mars = screen.getByTestId('year:2024;month:2');
        const mai = screen.getByTestId('year:2024;month:4');

        await userEvent.click(within(mars).getByTestId('day:14;dayColor:BLUE'));
        await userEvent.click(within(mai).getByTestId('day:31;dayColor:BLUE'));

        expect(screen.getAllByText('11 uker og 2 dager valgt')).toHaveLength(2);

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        expect(screen.getByText('Valgte datoer inneholder eksisterende perioder:')).toBeInTheDocument();
        expect(
            screen.queryByText(
                "Du har markert dager som ikke er lagt til i planen ennå. Velg 'Ny periode' for å opprette en ny periode.",
            ),
        ).not.toBeInTheDocument();

        const fpFørFødselPeriode = within(screen.getByTestId(`eksisterende-periode-2024-03-14-2024-04-03`));
        expect(fpFørFødselPeriode.getByText('Mor')).toBeInTheDocument();
        expect(fpFørFødselPeriode.getByText('Foreldrepenger før fødsel')).toBeInTheDocument();
        expect(fpFørFødselPeriode.getByText('3 uker')).toBeInTheDocument();

        const foreldrepengerPeriode = within(screen.getByTestId(`eksisterende-periode-2024-04-04-2024-04-18`));
        expect(foreldrepengerPeriode.getByText('Mor')).toBeInTheDocument();
        expect(foreldrepengerPeriode.getByText('Mors kvote')).toBeInTheDocument();
        expect(foreldrepengerPeriode.getByText('2 uker 1 dag')).toBeInTheDocument();

        const arbeidPeriode = within(screen.getByTestId(`eksisterende-periode-2024-05-17-2024-05-23`));
        expect(arbeidPeriode.getByText('Ferie')).toBeInTheDocument();
        expect(arbeidPeriode.getByText('1 uke')).toBeInTheDocument();

        const fellesperiode = within(screen.getByTestId(`eksisterende-periode-2024-05-31-2024-06-13`));
        expect(fellesperiode.getByText('Mor')).toBeInTheDocument();
        expect(fellesperiode.getByText('Fellesperiode')).toBeInTheDocument();
        expect(fellesperiode.getByText('1 dag')).toBeInTheDocument();
    });

    it('skal vise infomelding når en velger dag før fødselsdato', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const mars = screen.getByTestId('year:2024;month:2');

        await userEvent.click(within(mars).getByText('28'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        expect(
            await screen.findByText(
                'Du mister dager hvis du ikke har foreldrepenger før termin eller i de seks første ukene etter fødsel.',
            ),
        ).toBeInTheDocument();
    });

    it('skal vise infomelding når en velger dag i de første 6 ukene etter fødselsdato', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const april = screen.getByTestId('year:2024;month:3');

        await userEvent.click(within(april).getByText('12'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        expect(
            await screen.findByText(
                'Du mister dager hvis du ikke har foreldrepenger før termin eller i de seks første ukene etter fødsel.',
            ),
        ).toBeInTheDocument();
    });

    it('skal vise infomelding når valg av dager krysser familiehendelsedato', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const mars = screen.getByTestId('year:2024;month:2');
        const april = screen.getByTestId('year:2024;month:3');

        await userEvent.click(within(mars).getByTestId('day:13;dayColor:NONE'));
        await userEvent.click(within(april).getByTestId('day:12;dayColor:BLUE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(
            await screen.findByText(
                'Du kan ikke endre planen når du markerer dager både før og etter fødselsdato. ' +
                    'Du må først endre planen før fødselsdato, og så endre planen fra og med fødselsdatoen.',
            ),
        ).toBeInTheDocument();
    });

    it('skal vise endre-knapp og preutfylte felter når en velger en del av en eksisterende periode', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const april = screen.getByTestId('year:2024;month:3');

        await userEvent.click(within(april).getByTestId('day:4;dayColor:BLUE;with-icon'));
        await userEvent.click(within(april).getByTestId('day:18;dayColor:BLUE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(await screen.findByText('Hvem skal ha foreldrepenger?')).toBeInTheDocument();
        expect(screen.getByLabelText('Mor')).toBeChecked();

        expect(screen.getByText('Mor skal ha?')).toBeInTheDocument();
        expect(screen.getByLabelText('Mors kvote')).toBeChecked();

        expect(screen.getByText('Skal mor kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        expect(screen.getByLabelText('Nei')).toBeChecked();
    });

    it('skal slette foreldrepenger før fødsel og fremdeles beholde markering for dagene etter fødsel', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const mars = screen.getByTestId('year:2024;month:2');
        const april = screen.getByTestId('year:2024;month:3');

        await userEvent.click(within(mars).getByTestId('day:18;dayColor:BLUE'));
        await userEvent.click(within(april).getByTestId('day:18;dayColor:BLUE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        const foreldrepengerFørFødsel = within(screen.getByTestId(`eksisterende-periode-2024-03-14-2024-04-03`));

        await userEvent.click(foreldrepengerFørFødsel.getByRole('button', { name: 'Slett dager fra periode' }));

        expect(within(mars).getByTestId('day:18;dayColor:NONE')).toBeInTheDocument();
        expect(within(mars).getAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(2);
        expect(within(april).getByTestId('day:1;dayColor:NONE')).toBeInTheDocument();
        expect(within(april).getByTestId('day:3;dayColor:NONE')).toBeInTheDocument();
        expect(within(april).getByTestId('day:4;dayColor:DARKBLUE')).toBeInTheDocument();
        expect(within(april).getAllByTestId('dayColor:DARKBLUE', { exact: false })).toHaveLength(11);
    });

    it('skal be om bekreftelse før historisk sletting og beholde utvalget når brukeren avbryter', async () => {
        vi.setSystemTime(new Date('2026-10-16T12:00:00.000Z'));
        render(
            <MorAvslåttPeriodeUtenTapteDager.Component
                barn={{ type: BarnType.FØDT, fødselsdatoer: ['2026-06-01'], antallBarn: 1 }}
                perioder={[
                    {
                        fom: '2026-09-07',
                        tom: '2026-09-30',
                        søker: { kontoType: 'FORELDREPENGER', forelder: 'MOR', flerbarnsdager: false },
                    },
                ]}
            />,
        );

        const juli = screen.getByTestId('year:2026;month:8');
        await userEvent.click(within(juli).getByTestId('day:14;dayColor:BLUE'));
        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        const periode = within(screen.getByTestId('eksisterende-periode-2026-09-07-2026-09-30'));
        await userEvent.click(periode.getByRole('button', { name: 'Slett dager fra periode' }));

        expect(screen.getByRole('dialog')).toHaveTextContent(
            'Er du sikker på at du skal slette foreldrepenger tilbake i tid?',
        );
        expect(screen.getByRole('button', { name: 'Slett' })).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Avbryt' }));

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(screen.getByTestId('eksisterende-periode-2026-09-07-2026-09-30')).toBeInTheDocument();

        await userEvent.click(
            within(screen.getByTestId('eksisterende-periode-2026-09-07-2026-09-30')).getByRole('button', {
                name: 'Slett dager fra periode',
            }),
        );
        await userEvent.click(screen.getByRole('button', { name: 'Slett' }));

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(screen.queryByTestId('eksisterende-periode-2026-09-07-2026-09-30')).not.toBeInTheDocument();
    });

    it('skal vise flere måneder i starten av kalender', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const mars = screen.getByTestId('year:2024;month:2');
        await userEvent.click(within(mars).getByTestId('day:18;dayColor:BLUE'));

        expect(screen.getByRole('button', { name: 'Vis tidligere måneder' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Vis senere måneder' })).toBeInTheDocument();

        expect(screen.getByTestId('year:2024;month:2')).toBeInTheDocument();
        expect(screen.queryByTestId('year:2024;month:1')).not.toBeInTheDocument();
        expect(screen.queryByTestId('year:2024;month:0')).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Vis tidligere måneder' }));

        expect(screen.getByTestId('year:2024;month:1')).toBeInTheDocument();
        expect(screen.getByTestId('year:2024;month:0')).toBeInTheDocument();

        expect(screen.queryByRole('button', { name: 'Vis tidligere måneder' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Vis senere måneder' })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'mandag 1. januar 2024, Uke 1' })).toHaveFocus();
    });

    it('skal ikke kunne legge til flere måneder på starten når en allerede viser maks antall måneder', async () => {
        render(<HarPeriode11UkerFørFamiliehendelseDato.Component />);

        const juli = screen.getByTestId('year:2024;month:6');

        await userEvent.click(within(juli).getByTestId('day:3;dayColor:GREEN'));

        expect(screen.queryByRole('button', { name: 'Vis tidligere måneder' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Vis senere måneder' })).toBeInTheDocument();

        expect(screen.getByTestId('year:2024;month:2')).toBeInTheDocument();
        expect(screen.getByTestId('year:2024;month:1')).toBeInTheDocument();
        expect(screen.getByTestId('year:2024;month:0')).toBeInTheDocument();
    });

    it('skal legge til nye måneder på slutten helt til maks antall måneder er nådd', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const juli = screen.getByTestId('year:2024;month:6');

        await userEvent.click(within(juli).getByTestId('day:3;dayColor:GREEN'));

        expect(screen.getByTestId('year:2024;month:6')).toBeInTheDocument();
        expect(screen.queryByTestId('year:2025;month:0')).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Vis senere måneder' }));

        expect(screen.getByTestId('year:2025;month:0')).toBeInTheDocument();
        expect(screen.getByTestId('year:2025;month:1')).toBeInTheDocument();
        expect(screen.getByTestId('year:2025;month:2')).toBeInTheDocument();
        expect(screen.queryByTestId('year:2025;month:3')).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Vis senere måneder' }));

        expect(screen.getByTestId('year:2025;month:3')).toBeInTheDocument();
        expect(screen.getByTestId('year:2025;month:4')).toBeInTheDocument();
        expect(screen.getByTestId('year:2025;month:5')).toBeInTheDocument();
        expect(screen.queryByTestId('year:2025;month:6')).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Vis senere måneder' }));

        expect(screen.getByTestId('year:2025;month:6')).toBeInTheDocument();
        expect(screen.getByTestId('year:2025;month:7')).toBeInTheDocument();
        expect(screen.getByTestId('year:2025;month:8')).toBeInTheDocument();
        expect(screen.queryByTestId('year:2025;month:9')).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Vis senere måneder' }));

        expect(screen.getByTestId('year:2025;month:9')).toBeInTheDocument();
        expect(screen.getByTestId('year:2025;month:10')).toBeInTheDocument();
        expect(screen.getByTestId('year:2025;month:11')).toBeInTheDocument();
        expect(screen.queryByTestId('year:2026;month:0')).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Vis senere måneder' }));

        expect(screen.getByTestId('year:2026;month:0')).toBeInTheDocument();
        expect(screen.getByTestId('year:2026;month:1')).toBeInTheDocument();
        expect(screen.getByTestId('year:2026;month:2')).toBeInTheDocument();
        expect(screen.queryByTestId('year:2026;month:3')).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Vis senere måneder' }));

        expect(screen.getByTestId('year:2026;month:3')).toBeInTheDocument();
        expect(screen.getByTestId('year:2026;month:4')).toBeInTheDocument();
        expect(screen.getByTestId('year:2026;month:5')).toBeInTheDocument();
        expect(screen.queryByTestId('year:2026;month:6')).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Vis senere måneder' }));

        expect(screen.getByTestId('year:2026;month:6')).toBeInTheDocument();
        expect(screen.getByTestId('year:2026;month:7')).toBeInTheDocument();
        expect(screen.getByTestId('year:2026;month:8')).toBeInTheDocument();
        expect(screen.queryByTestId('year:2026;month:9')).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Vis senere måneder' }));

        expect(screen.getByTestId('year:2026;month:9')).toBeInTheDocument();
        expect(screen.getByTestId('year:2026;month:10')).toBeInTheDocument();
        expect(screen.getByTestId('year:2026;month:11')).toBeInTheDocument();
        expect(screen.queryByTestId('year:2027;month:0')).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Vis senere måneder' }));

        expect(screen.getByTestId('year:2027;month:0')).toBeInTheDocument();
        expect(screen.getByTestId('year:2027;month:1')).toBeInTheDocument();
        expect(screen.getByTestId('year:2027;month:2')).toBeInTheDocument();
        expect(screen.queryByTestId('year:2027;month:3')).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'Vis senere måneder' })).toHaveFocus();

        await userEvent.click(screen.getByRole('button', { name: 'Vis senere måneder' }));

        expect(screen.getByTestId('year:2027;month:3')).toBeInTheDocument();

        expect(screen.getByText('Du viser maks antall måneder (3 år)')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: 'Vis senere måneder' })).not.toBeInTheDocument();
        expect(screen.getByRole('button', { name: 'torsdag 1. april 2027, Uke 13' })).toHaveFocus();
    });

    it('skal vise perioder med aktivitetsfri kvote', async () => {
        render(<VisFarsAktivitetsfriKvote.Component />);

        const juni = screen.getByTestId('year:2024;month:5');

        await userEvent.click(within(juni).getByTestId('day:14;dayColor:GREENSTRIPED'));
        await userEvent.click(within(juni).getByTestId('day:21;dayColor:GREENOUTLINE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        expect(await screen.findAllByText('Foreldrepenger uten aktivitetskrav')).toHaveLength(2);
        expect(screen.getByText('Gradering: 50 %')).toBeInTheDocument();
    });

    it('skal legge til samtidig uttak, så fjerne det igjen', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const juni = screen.getByTestId('year:2024;month:5');

        await userEvent.click(within(juni).getByText('10'));
        await userEvent.click(within(juni).getByText('13'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByText('Hvem skal ha foreldrepenger?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Begge'));

        expect(screen.getByText('Mor skal ha?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Mors kvote'));

        expect(screen.getByText('Far skal ha?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Fars kvote'));

        const samtidigprosentMor = screen.getByLabelText('Hvor mange prosent til mor?');
        await userEvent.type(samtidigprosentMor, '60');
        const samtidigprosentFar = screen.getByLabelText('Hvor mange prosent til far?');
        await userEvent.type(samtidigprosentFar, '40');

        expect(screen.getByText('Skal mor kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Nei')[0]!);

        expect(screen.getByText('Skal far kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Nei')[1]!);

        await userEvent.click(screen.getByText('Fortsett'));

        expect(screen.getByText('Hva skal skje med resten av planen?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Endre uten å flytte resten av planen'));

        await userEvent.click(screen.getByText('Lagre'));

        expect(within(juni).getByTestId('day:10;dayColor:LIGHTGREENBLUE')).toBeInTheDocument();
        expect(within(juni).getByTestId('day:11;dayColor:LIGHTGREENBLUE')).toBeInTheDocument();
        expect(within(juni).getByTestId('day:12;dayColor:LIGHTGREENBLUE')).toBeInTheDocument();
        expect(within(juni).getByTestId('day:13;dayColor:LIGHTGREENBLUE')).toBeInTheDocument();
        expect(within(juni).getAllByTestId('dayColor:LIGHTGREENBLUE', { exact: false })).toHaveLength(5);

        //Velg periode på nytt
        await userEvent.click(within(juni).getByText('10'));
        await userEvent.click(within(juni).getByText('13'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        expect(screen.getByText('Begge')).toBeInTheDocument();
        expect(screen.getByText('Mor har 60 % mødrekvote')).toBeInTheDocument();
        expect(screen.getByText('Far har 40 % fedrekvote')).toBeInTheDocument();
        expect(screen.getAllByText('4 dager valgt')).toHaveLength(2);
        expect(screen.getByText('4 dager')).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Slett dager fra periode' }));

        expect(within(juni).getByTestId('day:10;dayColor:NONE')).toBeInTheDocument();
        expect(within(juni).getByTestId('day:11;dayColor:NONE')).toBeInTheDocument();
        expect(within(juni).getByTestId('day:12;dayColor:NONE')).toBeInTheDocument();
        expect(within(juni).getByTestId('day:13;dayColor:NONE')).toBeInTheDocument();
    });

    it('mor vil overføre fars kvote', async () => {
        render(<MorOverførerFarsKvote.Component />);

        const september = screen.getByTestId('year:2026;month:8');

        await userEvent.click(within(september).getByText('7', { exact: true }));
        await userEvent.click(within(september).getByText('18'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByText('Hvem skal ha foreldrepenger?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Mor'));

        expect(screen.getByText('Mor skal ha?')).toBeInTheDocument();

        await userEvent.click(screen.getAllByText('Fars kvote')[1]!);

        expect(screen.getByText('Hvorfor skal du overta fars kvote?')).toBeInTheDocument();
        expect(screen.getByText('Far er innlagt på sykehus eller annen helseinstitusjon')).toBeInTheDocument();
        expect(
            screen.getByText('I noen tilfeller kan du søke om å overta den andre forelderens kvote.'),
        ).toBeInTheDocument();

        await userEvent.click(screen.getByText('Far er innlagt på sykehus eller annen helseinstitusjon'));
        await userEvent.click(screen.getByRole('radio', { name: 'Nei' }));

        await userEvent.click(screen.getByText('Fortsett'));

        expect(screen.getByText('Hva skal skje med resten av planen?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Endre uten å flytte resten av planen'));

        await userEvent.click(screen.getByText('Lagre'));

        expect(within(september).getByTestId('day:7;dayColor:BLUE')).toBeInTheDocument();
        expect(within(september).getAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(10);
    });

    it('skal vise advarsel om at en mister dager om en velger å gradere i treukersperioden før fødsel som mor', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const mars = screen.getByTestId('year:2024;month:2');

        await userEvent.click(within(mars).getByText('14', { exact: true }));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));
        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByText('Skal mor kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ja'));

        expect(
            screen.getByText(
                'Arbeid i tidsrommet 3 uker før termin og 6 uker etter fødsel,' +
                    ' betyr at foreldrepengene vil reduseres det du jobber uten at du får dagene til gode til senere.',
            ),
        ).toBeInTheDocument();

        await userEvent.click(screen.getByText('Nei'));

        expect(
            screen.queryByText(
                'Arbeid i tidsrommet 3 uker før termin og 6 uker etter fødsel,' +
                    ' betyr at foreldrepengene vil reduseres det du jobber uten at du får dagene til gode til senere.',
            ),
        ).not.toBeInTheDocument();
    });

    it('skal vise advarsel om at en mister dager om en velger å gradere i seksukersperioden etter fødsel som mor', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const mai = screen.getByTestId('year:2024;month:4');

        await userEvent.click(within(mai).getByText('15', { exact: true }));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));
        await userEvent.click(screen.getByText('Ny periode'));

        expect(screen.getByText('Hvem skal ha foreldrepenger?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Mor'));

        expect(screen.getByText('Mor skal ha?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Mors kvote'));

        expect(screen.getByText('Skal mor kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ja'));

        expect(
            screen.getByText(
                'Arbeid i tidsrommet 3 uker før termin og 6 uker etter fødsel,' +
                    ' betyr at foreldrepengene vil reduseres det du jobber uten at du får dagene til gode til senere.',
            ),
        ).toBeInTheDocument();

        await userEvent.click(screen.getByText('Nei'));

        expect(
            screen.queryByText(
                'Arbeid i tidsrommet 3 uker før termin og 6 uker etter fødsel,' +
                    ' betyr at foreldrepengene vil reduseres det du jobber uten at du får dagene til gode til senere.',
            ),
        ).not.toBeInTheDocument();
    });

    it('skal kunne legge inn eget uttak i en periode der annen part har EØS-uttak, med advarsel om avslag', async () => {
        render(<MorSøkerOgFarHarEøsPeriode.Component />);

        const juli = screen.getByTestId('year:2024;month:6');

        await userEvent.click(within(juli).getByText('15', { exact: true }));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        expect(screen.getByText('Fars kvote')).toBeInTheDocument();
        expect(screen.getByText('EU/EØS-periode')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Den andre forelderen mottar pengestøtte i et annet EU/EØS-land. Hvis dere ønsker å motta ' +
                    'foreldrepenger samtidig, kan dette medføre avslag. Årsaken er at saken må vurderes i ' +
                    'samsvar med norske regelverk for foreldrepenger.',
            ),
        ).toBeInTheDocument();
        expect(screen.getByText('Endre')).toBeInTheDocument();
        expect(screen.getByText('Endre til ferie')).toBeInTheDocument();
    });

    it('mor og far tar samtidig uttak - far fellesperiode med 100 % samtidig uttak skal trigge aktivitetskrav', async () => {
        render(<SamtidigUttak.Component />);

        const september = screen.getByTestId('year:2026;month:8');

        await userEvent.click(within(september).getByText('7', { exact: true }));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));
        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByText('Hvem skal ha foreldrepenger?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Begge'));

        expect(screen.getByText('Mor skal ha?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Mors kvote'));

        expect(screen.getByText('Far skal ha?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Fellesperiode')[1]!);

        const samtidigprosentMor = screen.getByLabelText('Hvor mange prosent til mor?');
        await userEvent.type(samtidigprosentMor, '50');

        const samtidigprosentFar = screen.getByLabelText('Hvor mange prosent til far?');
        await userEvent.type(samtidigprosentFar, '50');

        expect(screen.queryByText('Hva skal mor gjøre i denne perioden?')).not.toBeInTheDocument();

        expect(screen.getByText('Skal mor kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Nei')[0]!);

        expect(screen.getByText('Hva skal mor gjøre i denne perioden?')).toBeInTheDocument();

        expect(screen.getByText('Skal far kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Nei')[1]!);

        await userEvent.click(screen.getByText('Fortsett'));

        expect(screen.getByText('Du må oppgi hva mor skal gjøre i denne perioden')).toBeInTheDocument();

        const aktivitetskravSelect = screen.getByLabelText('Hva skal mor gjøre i denne perioden?');
        expect(within(aktivitetskravSelect).queryByRole('option', { name: 'Arbeid' })).not.toBeInTheDocument();
        await userEvent.selectOptions(aktivitetskravSelect, 'UTDANNING');

        await userEvent.click(screen.getByText('Fortsett'));

        expect(screen.getByText('Hva skal skje med resten av planen?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Endre uten å flytte resten av planen'));

        await userEvent.click(screen.getByText('Lagre'));

        expect(within(september).getByTestId('day:7;dayColor:LIGHTGREENBLUE')).toBeInTheDocument();
    });

    it('mor og far tar samtidig uttak - lagret ARBEID som mors aktivitet må velges på nytt ved endring', async () => {
        render(
            <SamtidigUttak.Component
                perioder={[
                    ...SamtidigUttak.composed.args.perioder.slice(0, 3),
                    {
                        fom: '2026-08-26',
                        tom: '2026-09-04',
                        annenPart: { forelder: 'FAR_MEDMOR', kontoType: 'FEDREKVOTE', flerbarnsdager: false },
                    },
                    {
                        fom: '2026-09-07',
                        tom: '2026-09-11',
                        søker: { forelder: 'MOR', kontoType: 'MØDREKVOTE', samtidigUttak: 50, flerbarnsdager: false },
                        annenPart: {
                            forelder: 'FAR_MEDMOR',
                            kontoType: 'FELLESPERIODE',
                            samtidigUttak: 50,
                            morsAktivitet: 'ARBEID',
                            flerbarnsdager: false,
                        },
                    },
                ]}
            />,
        );

        const september = screen.getByTestId('year:2026;month:8');

        await userEvent.click(within(september).getByText('7', { exact: true }));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));
        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByLabelText('Hva skal mor gjøre i denne perioden?')).toHaveValue('');

        await userEvent.click(screen.getByText('Fortsett'));

        expect(screen.getByText('Du må oppgi hva mor skal gjøre i denne perioden')).toBeInTheDocument();
    });

    it('mor og far tar samtidig uttak - mindre enn 100 % samtidig uttak skal trigge krav om gradering', async () => {
        render(<SamtidigUttak.Component />);

        const september = screen.getByTestId('year:2026;month:8');

        await userEvent.click(within(september).getByText('7', { exact: true }));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));
        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByText('Hvem skal ha foreldrepenger?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Begge'));

        expect(screen.getByText('Mor skal ha?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Mors kvote'));

        expect(screen.getByText('Far skal ha?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Fellesperiode')[1]!);

        const samtidigprosentMor = screen.getByLabelText('Hvor mange prosent til mor?');
        await userEvent.type(samtidigprosentMor, '40');

        const samtidigprosentFar = screen.getByLabelText('Hvor mange prosent til far?');
        await userEvent.type(samtidigprosentFar, '40');

        expect(screen.getByText('Skal mor kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Nei')[0]!);
        await userEvent.selectOptions(screen.getByLabelText('Hva skal mor gjøre i denne perioden?'), 'UTDANNING');

        expect(screen.getByText('Skal far kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Nei')[1]!);

        await userEvent.click(screen.getByText('Fortsett'));

        expect(
            screen.getByText(
                'Når dere har mindre enn 100 % foreldrepenger til sammen, ' +
                    'må dere også jobbe slik at summen av arbeid og foreldrepenger blir 100 % per forelder',
            ),
        ).toBeInTheDocument();

        expect(screen.getByText('Skal mor kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Ja')[0]!);

        expect(screen.getByText('Skal far kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Ja')[1]!);

        const arbeidsprosentMor = screen.getByLabelText('Hvor mange prosent skal mor jobbe?');
        await userEvent.type(arbeidsprosentMor, '60');

        const arbeidsprosentFar = screen.getByLabelText('Hvor mange prosent skal far jobbe?');
        await userEvent.type(arbeidsprosentFar, '60');

        await userEvent.click(screen.getByText('Fortsett'));

        expect(screen.getByText('Hva skal skje med resten av planen?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Endre uten å flytte resten av planen'));

        await userEvent.click(screen.getByText('Lagre'));

        expect(within(september).getByTestId('day:7;dayColor:LIGHTGREENBLUE')).toBeInTheDocument();
    });

    it('mor og far tar samtidig uttak - dersom kombinert uttak er mer enn 100 % skal man ikke kunne ta mer enn 50 % fellesperiode', async () => {
        render(<SamtidigUttak.Component />);

        const september = screen.getByTestId('year:2026;month:8');

        await userEvent.click(within(september).getByText('7', { exact: true }));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));
        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByText('Hvem skal ha foreldrepenger?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Begge'));

        expect(screen.getByText('Mor skal ha?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Mors kvote'));

        expect(screen.getByText('Far skal ha?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Fellesperiode')[1]!);

        const samtidigprosentMor = screen.getByLabelText('Hvor mange prosent til mor?');
        await userEvent.type(samtidigprosentMor, '60');

        const samtidigprosentFar = screen.getByLabelText('Hvor mange prosent til far?');
        await userEvent.type(samtidigprosentFar, '51');

        expect(screen.getByText('Skal mor kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Nei')[0]!);
        await userEvent.selectOptions(screen.getByLabelText('Hva skal mor gjøre i denne perioden?'), 'UTDANNING');

        expect(screen.getByText('Skal far kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Nei')[1]!);

        await userEvent.click(screen.getByText('Fortsett'));

        expect(screen.getByText('Du kan maksimalt ha 50 % fellesperiode')).toBeInTheDocument();

        await userEvent.clear(samtidigprosentFar);
        await userEvent.type(samtidigprosentFar, '50');

        await userEvent.click(screen.getByText('Fortsett'));

        expect(
            screen.getByText(
                'Når dere har mindre enn 100 % foreldrepenger til sammen, må dere også jobbe' +
                    ' slik at summen av arbeid og foreldrepenger blir 100 % per forelder',
            ),
        ).toBeInTheDocument();

        expect(screen.getByText('Skal mor kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Ja')[0]!);

        expect(screen.getByText('Skal far kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Ja')[1]!);

        const arbeidsprosentMor = screen.getByLabelText('Hvor mange prosent skal mor jobbe?');
        await userEvent.type(arbeidsprosentMor, '40');

        const arbeidsprosentFar = screen.getByLabelText('Hvor mange prosent skal far jobbe?');
        await userEvent.type(arbeidsprosentFar, '50');

        await userEvent.click(screen.getByText('Fortsett'));

        expect(screen.getByText('Hva skal skje med resten av planen?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Endre uten å flytte resten av planen'));

        await userEvent.click(screen.getByText('Lagre'));

        expect(within(september).getByTestId('day:7;dayColor:LIGHTGREENBLUE')).toBeInTheDocument();
    });

    it('mor og far tar samtidig uttak - fedrekvote + mødrekvote kan ikke være mer enn 100 % til sammen', async () => {
        render(<SamtidigUttak.Component />);

        const september = screen.getByTestId('year:2026;month:8');

        await userEvent.click(within(september).getByText('7', { exact: true }));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));
        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByText('Hvem skal ha foreldrepenger?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Begge'));

        expect(screen.getByText('Mor skal ha?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Mors kvote'));

        expect(screen.getByText('Far skal ha?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Fars kvote')[1]!);

        const samtidigprosentMor = screen.getByLabelText('Hvor mange prosent til mor?');
        await userEvent.type(samtidigprosentMor, '50');

        const samtidigprosentFar = screen.getByLabelText('Hvor mange prosent til far?');
        await userEvent.type(samtidigprosentFar, '51');

        expect(screen.getByText('Skal mor kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Nei')[0]!);

        expect(screen.getByText('Skal far kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Nei')[1]!);

        await userEvent.click(screen.getByText('Fortsett'));

        expect(
            screen.getByText('Bare en kan ha kvote når dere skal ha mer enn 100 % foreldrepenger til sammen'),
        ).toBeInTheDocument();

        await userEvent.clear(samtidigprosentFar);
        await userEvent.type(samtidigprosentFar, '50');

        await userEvent.click(screen.getByText('Fortsett'));

        expect(screen.getByText('Hva skal skje med resten av planen?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Endre uten å flytte resten av planen'));

        await userEvent.click(screen.getByText('Lagre'));

        expect(within(september).getByTestId('day:7;dayColor:LIGHTGREENBLUE')).toBeInTheDocument();
    });

    it('skal lese opp at mors aktivitet mangler på dager med varselikon', async () => {
        render(<MarkerPeriodeNårFarHarFellesperiodeOgMorsAktivitetMåFyllesUt.Component />);

        const juli = await screen.findByTestId('year:2024;month:6');

        expect(within(juli).getByTestId('day:3;dayColor:GREEN;with-icon')).toHaveAccessibleName(
            expect.stringContaining('Du må fylle ut informasjon om mors aktivitet i denne perioden'),
        );
    });

    it('skal lese opp at arbeidsgiver mangler, også på fødselsdatoen med varsel i hjørnet', async () => {
        render(<MarkerFødselsdatoNårGraderingsaktivitetMangler.Component />);

        const januar = await screen.findByTestId('year:2027;month:0');
        const varseltekst = 'Du må velge hvor du skal jobbe samtidig som du har foreldrepenger i denne perioden';

        expect(
            within(januar).getByTestId('day:6;dayColor:GREENSTRIPED;with-icon;with-corner-icon'),
        ).toHaveAccessibleName(expect.stringContaining(varseltekst));
        expect(within(januar).getByTestId('day:7;dayColor:GREENSTRIPED;with-icon')).toHaveAccessibleName(
            expect.stringContaining(varseltekst),
        );
    });

    it('skal lese opp hele perioden på dagene rundt fødsel og barnehagestart', () => {
        render(<FødselOgBarnehagestartIMødrekvoten.Component />);

        const periodetekst = 'Perioden til Hanne. Mødrekvote fra den 1. april 2024 til den 28. juni 2024';
        const april = screen.getByTestId('year:2024;month:3');
        const mai = screen.getByTestId('year:2024;month:4');

        expect(within(april).getByTestId('day:9;dayColor:BLUE')).toHaveAccessibleName(
            expect.stringContaining(periodetekst),
        );
        expect(within(april).getByTestId('day:11;dayColor:BLUE')).toHaveAccessibleName(
            expect.stringContaining(periodetekst),
        );
        expect(within(mai).getByTestId('day:14;dayColor:BLUE')).toHaveAccessibleName(
            expect.stringContaining(periodetekst),
        );
        expect(within(mai).getByTestId('day:16;dayColor:BLUE')).toHaveAccessibleName(
            expect.stringContaining(periodetekst),
        );
    });

    it('skal lese opp hendelsen og perioden på fødselsdagen og barnehagestarten, uten å gjenta datoen', () => {
        render(<FødselOgBarnehagestartIMødrekvoten.Component />);

        const periodetekst = 'Perioden til Hanne. Mødrekvote fra den 1. april 2024 til den 28. juni 2024';
        const april = screen.getByTestId('year:2024;month:3');
        const mai = screen.getByTestId('year:2024;month:4');

        expect(within(april).getByTestId('day:10;dayColor:BLUE;with-icon')).toHaveAccessibleName(
            expect.stringMatching(new RegExp(`^onsdag 10\\. april 2024, Fødsel\\. ${periodetekst}, Uke 15$`)),
        );
        expect(within(mai).getByTestId('day:15;dayColor:BLUE;with-icon')).toHaveAccessibleName(
            expect.stringMatching(new RegExp(`^onsdag 15\\. mai 2024, Barnehageplass\\. ${periodetekst}, Uke 20$`)),
        );
    });

    it('skal bare lese opp hendelsen når fødselen ikke ligger i en periode', () => {
        render(<FødselUtenforPerioder.Component />);

        const april = screen.getByTestId('year:2024;month:3');

        expect(within(april).getByTestId(/^day:13;.*;with-icon$/)).toHaveAccessibleName(
            'lørdag 13. april 2024, Fødsel, Uke 15, helg',
        );
    });

    it('skal lese opp gradering for mødrekvote, men ikke for ugradert mødrekvote', () => {
        render(<MorSøkerMedGradertMødrekvote.Component />);

        const april = screen.getByTestId('year:2024;month:3');

        expect(within(april).getByTestId('day:24;dayColor:BLUESTRIPED')).toHaveAccessibleName(
            expect.stringContaining('Perioden til Hanne. Mødrekvote, kombinert med 40 % jobb fra den'),
        );
        expect(within(april).getByTestId('day:10;dayColor:BLUE')).toHaveAccessibleName(
            expect.stringContaining('Perioden til Hanne. Mødrekvote fra den'),
        );
    });

    it('skal lese opp gradering for fedrekvote', () => {
        render(<FarSøkerMedSamtidigUttakMorUtsettelseMorOgGradering.Component />);

        const juni = screen.getByTestId('year:2024;month:5');

        expect(within(juni).getByTestId('day:18;dayColor:GREENSTRIPED', { exact: false })).toHaveAccessibleName(
            expect.stringContaining('Perioden til Hans. Fedrekvote, kombinert med 50 % jobb fra den'),
        );
    });

    it('skal lese opp gradering for fellesperiode', () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const juni = screen.getByTestId('year:2024;month:5');

        expect(within(juni).getByTestId('day:18;dayColor:BLUESTRIPED')).toHaveAccessibleName(
            expect.stringContaining('Perioden til Hanne. Fellesperiode, kombinert med 50 % jobb fra den'),
        );
    });

    it('skal lese opp at perioden til annen part er en EØS-periode', () => {
        render(<MorSøkerOgFarHarEøsPeriode.Component />);

        const juli = screen.getByTestId('year:2024;month:6');

        expect(within(juli).getByTestId('day:10;dayColor:GREEN_WITH_BLACK_OUTLINE')).toHaveAccessibleName(
            expect.stringContaining('EØS-perioden til Hans. Fedrekvote fra den'),
        );
    });

    it('skal lese opp EØS-perioden til annen part når søker har uttak i samme periode', () => {
        render(<MorSøkerSamtidigMedFarsEøsPeriode.Component />);

        const april = screen.getByTestId('year:2024;month:3');

        expect(within(april).getByTestId('day:10;dayColor:GREEN_WITH_BLACK_OUTLINE')).toHaveAccessibleName(
            expect.stringContaining('Perioden til Hanne. Mødrekvote. EØS-perioden til Hans. Fedrekvote fra den'),
        );
    });

    it('skal lese opp mor som eier av EØS-perioden når far søker', () => {
        render(<FarSøkerOgMorHarEøsPeriode.Component />);

        const april = screen.getByTestId('year:2024;month:3');
        const eøsDag = within(april).getByTestId('day:10', { exact: false });

        expect(eøsDag).toHaveAccessibleName(expect.stringContaining('EØS-perioden til Hanne.'));
        expect(eøsDag).not.toHaveAccessibleName(expect.stringContaining('Hans'));
    });

    it('skal lese opp far som den som kan miste tapte dager når far søker', () => {
        render(<FarSøkerMedTapteDagerOgFerie.Component />);

        const juli = screen.getByTestId('year:2021;month:6');

        expect(within(juli).getByTestId('day:12;dayColor:BLACK')).toHaveAccessibleName(
            expect.stringContaining('Dager Hans kan miste'),
        );
    });

    it('skal vise meldinger om at en må fylle ut mors aktivitet når en har stjernemerkede perioder', async () => {
        render(<MarkerPeriodeNårFarHarFellesperiodeOgMorsAktivitetMåFyllesUt.Component />);

        expect(
            await screen.findByText('Du må fylle ut informasjon om mors aktivitet i de markerte periodene'),
        ).toBeInTheDocument();

        const juli = screen.getByTestId('year:2024;month:6');

        await userEvent.click(within(juli).getByTestId('day:3;dayColor:GREEN;with-icon'));
        await userEvent.click(within(juli).getByTestId('day:15;dayColor:GREEN;with-icon'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        expect(screen.getByText('Mors aktivitet er ikke oppgitt')).toBeInTheDocument();

        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByText('Du må velge mors aktivitet før du kan gå videre.')).toBeInTheDocument();

        await userEvent.selectOptions(screen.getByLabelText('Hva skal mor gjøre i denne perioden?'), 'ARBEID');

        await userEvent.click(screen.getByText('Lagre'));

        expect(screen.getByText('16 uker og 4 dager til mor')).toBeInTheDocument();
        expect(screen.getByText('19 uker til far')).toBeInTheDocument();
        expect(screen.getByText('16 uker og 2 dager fellesperiode')).toBeInTheDocument();

        expect(screen.queryByText('Stjernemerkede perioder i kalenderen mangler valg')).not.toBeInTheDocument();
    });

    it('skal vise melding om at gradering manglar arbeidsgiver når plan kjem frå planleggar', async () => {
        render(<MarkerPeriodeNårGraderingsaktivitetMangler.Component />);

        expect(
            await screen.findByText(
                'Du må velge hvor du skal jobbe samtidig som du har foreldrepenger i de markerte periodene',
            ),
        ).toBeInTheDocument();
    });

    it('skal vise varseltrekant på fødselsdatoen når den ligger i en periode der gradering mangler arbeidsgiver', async () => {
        render(<MarkerFødselsdatoNårGraderingsaktivitetMangler.Component />);

        const januar = await screen.findByTestId('year:2027;month:0');

        expect(
            within(januar).getByTestId('day:6;dayColor:GREENSTRIPED;with-icon;with-corner-icon'),
        ).toBeInTheDocument();
        expect(within(januar).getByTestId('day:7;dayColor:GREENSTRIPED;with-icon')).toBeInTheDocument();

        await userEvent.click(within(januar).getByTestId('day:7;dayColor:GREENSTRIPED;with-icon'));
        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        const periode = within(screen.getByTestId('eksisterende-periode-2027-01-04-2027-01-15'));
        expect(periode.getByText('Gradering: 50 %')).toBeInTheDocument();
    });

    it('skal ikke som far kunne overskrive en dag i perioden to->tre uker før fødselsdato', async () => {
        render(<FarSøkerEtterAtMorHarSøkt.Component />);

        const mars = screen.getByTestId('year:2024;month:2');

        await userEvent.click(within(mars).getByTestId('day:14;dayColor:BLUE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getByText('Ny periode'));

        expect(
            screen.getByText(
                'Du har valgt en kombinasjon av dager som inkluderer en periode som kun annen part kan endre.',
            ),
        ).toBeInTheDocument();
    });

    it('skal kunne legge til sin egen periode over perioden til annen part', async () => {
        render(<FarSøkerEtterAtMorHarSøkt.Component />);

        const mars = screen.getByTestId('year:2024;month:2');

        await userEvent.click(within(mars).getByTestId('day:28;dayColor:BLUE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getByText('Ny periode'));

        expect(screen.queryByRole('radio', { name: 'Mor' })).not.toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'Far' })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'Begge' })).toBeInTheDocument();
    });

    it('skal ikke kunne slette periodene til annen part', async () => {
        render(<FarSøkerEtterAtMorHarSøkt.Component />);

        const mars = screen.getByTestId('year:2024;month:2');

        await userEvent.click(within(mars).getByTestId('day:28;dayColor:BLUE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        const foreldrepengerFørFødsel = within(screen.getByTestId(`eksisterende-periode-2024-03-14-2024-04-03`));

        expect(
            foreldrepengerFørFødsel.queryByRole('button', { name: 'Slett dager fra periode' }),
        ).not.toBeInTheDocument();
    });

    it('skal automatisk få opp mor sin gradering når far velger BEGGE etter å ha trykket på mors periode', async () => {
        render(<FarSøkerEtterAtMorHarSøkt.Component />);

        const juni = screen.getByTestId('year:2024;month:5');

        await userEvent.click(within(juni).getByTestId('day:14;dayColor:BLUESTRIPED'));
        await userEvent.click(within(juni).getByTestId('day:27;dayColor:BLUESTRIPED'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getByText('Ny periode'));

        expect(screen.queryByRole('radio', { name: 'Mor' })).not.toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'Far' })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: 'Begge' })).toBeInTheDocument();

        await userEvent.click(screen.getByText('Begge'));

        expect(screen.getByText('Mor skal ha?')).toBeInTheDocument();

        expect(screen.getByLabelText('Mors kvote')).toBeDisabled();
        expect(screen.getAllByLabelText('Fellesperiode')[0]).toBeDisabled();
        expect(screen.getAllByLabelText('Fellesperiode')[0]).toBeChecked();
        expect(screen.getAllByText('Ja')).toHaveLength(2);
        expect(screen.getAllByLabelText('Ja')[0]).toBeChecked();

        expect(screen.getByLabelText('Hvor mange prosent skal mor jobbe?')).toHaveValue('50');

        await userEvent.click(screen.getByText('Fars kvote'));

        const samtidigprosentMor = screen.getByLabelText('Hvor mange prosent til mor?');
        await userEvent.type(samtidigprosentMor, '50');
        const samtidigprosentFar = screen.getByLabelText('Hvor mange prosent til far?');
        await userEvent.type(samtidigprosentFar, '50');

        expect(screen.getAllByText('Nei')).toHaveLength(2);
        await userEvent.click(screen.getAllByText('Nei')[1]!);

        await userEvent.click(screen.getByText('Lagre'));

        // Mor sine senere perioder er låst, så «Endre uten å flytte resten av
        // planen» er eneste mulige valg. Da skal spørsmålet ikke vises, og
        // endringen utføres direkte uten å flytte resten av planen.
        expect(screen.queryByText('Hva skal skje med resten av planen?')).not.toBeInTheDocument();

        const juniEtter = screen.getByTestId('year:2024;month:5');
        expect(await within(juniEtter).findByTestId('day:14;dayColor:LIGHTBLUEGREEN')).toBeInTheDocument();
    });

    it('dersom far/medmor tar ut fedrekvoten i perioden rundt fødsel forbeholdt mor må han laste opp dokumentasjon', async () => {
        render(<FarsUttakMorForSyk.Component />);

        const februar = screen.getByTestId('year:2026;month:1');

        await userEvent.click(within(februar).getAllByText('9', { exact: true })[0]!);

        expect(
            screen.queryByText(
                'Hvis dere skal ha foreldrepenger ved fødsel, må du velge at begge skal ha' +
                    ' foreldrepenger. Hvis ikke søker du om å få foreldrepenger i stedet for mor.',
            ),
        ).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByText('Hvem skal ha foreldrepenger?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Far'));

        expect(screen.getByText('Far skal ha?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Fars kvote'));

        expect(
            screen.getByText(
                'Hvis dere skal ha foreldrepenger ved fødsel, må du velge at begge skal ha' +
                    ' foreldrepenger. Hvis ikke søker du om å få foreldrepenger i stedet for mor.',
            ),
        ).toBeInTheDocument();
    });

    it('skal kunne velge å forskyve periodene ved innlegging av ferie', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const juni = screen.getByTestId('year:2024;month:5');

        await userEvent.click(within(juni).getByTestId('day:3;dayColor:BLUE'));

        expect(within(juni).getByTestId('day:14;dayColor:BLUESTRIPED')).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getByText('Endre til ferie'));

        expect(await screen.findByText('Hva skal skje med resten av planen?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Endre og flytt resten av planen'));

        await userEvent.click(screen.getByText('Lagre'));

        expect(within(juni).getByTestId('day:3;dayColor:BLUEOUTLINE')).toBeInTheDocument();
        expect(within(juni).getByTestId('day:14;dayColor:BLUE')).toBeInTheDocument();
        expect(within(juni).getByTestId('day:17;dayColor:BLUESTRIPED')).toBeInTheDocument();
    });

    it.each([true, false])('skal bekrefte historisk ferie med bevart forskyvningsvalg (%s)', async (skalForskyve) => {
        vi.setSystemTime(new Date('2026-10-16T12:00:00.000Z'));
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component {...historiskKalenderArgs} />);

        const juni = screen.getByTestId('year:2026;month:8');
        await userEvent.click(within(juni).getByTestId('day:7;dayColor:BLUE'));
        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));
        await userEvent.click(screen.getByText('Endre til ferie'));

        const valg = skalForskyve ? 'Endre og flytt resten av planen' : 'Endre uten å flytte resten av planen';
        await userEvent.click(screen.getByText(valg));
        await userEvent.click(screen.getByText('Lagre'));
        expect(screen.getByRole('dialog')).toBeInTheDocument();

        await userEvent.keyboard('{Escape}');
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(screen.getByRole('radio', { name: new RegExp(valg) })).toBeChecked();
        expect(within(juni).getByTestId('day:7;dayColor:DARKBLUE')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Lagre'));
        await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Endre' }));

        expect(within(juni).getByTestId('day:7;dayColor:BLUEOUTLINE')).toBeInTheDocument();
        expect(
            within(juni).getByTestId(`day:18;dayColor:${skalForskyve ? 'BLUE' : 'BLUESTRIPED'}`),
        ).toBeInTheDocument();
    });

    describe('historisk bekreftelse med 2026-plan', () => {
        it('viser bekreftelse når forskyvning av ferie endrer senere historiske datoer', async () => {
            vi.setSystemTime(new Date('2026-10-16T12:00:00.000Z'));
            const perioder: UttakPeriodeDto[] = [
                {
                    fom: '2026-09-07',
                    tom: '2026-09-11',
                    søker: { forelder: 'MOR', kontoType: 'MØDREKVOTE', flerbarnsdager: false },
                },
                {
                    fom: '2026-09-14',
                    tom: '2026-09-18',
                    søker: { forelder: 'MOR', utsettelseÅrsak: 'FERIE', flerbarnsdager: false },
                },
            ];
            render(
                <MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component
                    {...historiskKalenderArgs}
                    perioder={perioder}
                />,
            );

            const september = screen.getByTestId('year:2026;month:8');
            await userEvent.click(within(september).getByTestId('day:14;dayColor:BLUEOUTLINE'));
            await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));
            await userEvent.click(screen.getByText('Endre til ferie'));
            await userEvent.click(screen.getByText('Endre og flytt resten av planen'));
            await userEvent.click(screen.getByText('Lagre'));

            expect(screen.getByRole('dialog')).toBeInTheDocument();
            await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Avbryt' }));
            await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        });
    });

    it('skal ikke vise «Endre til ferie»-knappen når en har valgt dager før familiehendelsesdato', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const april = screen.getByTestId('year:2024;month:3');

        await userEvent.click(within(april).getByTestId('day:1;dayColor:BLUE'));
        await userEvent.click(within(april).getByTestId('day:3;dayColor:BLUE'));

        expect(within(april).getByTestId('day:19;dayColor:BLACK')).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        // Ferie kan ikke legges til eller endres til før familiehendelsesdato —
        // knappen skal derfor ikke vises når valgte dager ligger før dette
        // tidspunktet.
        expect(screen.queryByText('Endre til ferie')).not.toBeInTheDocument();
        expect(screen.queryByText('Legg til ferie')).not.toBeInTheDocument();
    });

    it('skal kunne velge å forskyve periodene ved endring til fars periode', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const april = screen.getByTestId('year:2024;month:3');

        await userEvent.click(within(april).getByTestId('day:16;dayColor:BLUE'));
        await userEvent.click(within(april).getByTestId('day:18;dayColor:BLUE'));

        expect(within(april).getByTestId('day:19;dayColor:BLACK')).toBeInTheDocument();
        expect(within(april).getByTestId('day:22;dayColor:BLACK')).toBeInTheDocument();
        expect(within(april).getByTestId('day:23;dayColor:BLACK')).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByText('Hvem skal ha foreldrepenger?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Far'));

        expect(screen.getByText('Far skal ha?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Fars kvote'));

        expect(screen.getByText('Skal far kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Nei'));

        await userEvent.selectOptions(screen.getByLabelText('Hva skal mor gjøre i denne perioden?'), 'INNLAGT');

        await userEvent.click(screen.getByText('Fortsett'));

        expect(await screen.findByText('Hva skal skje med resten av planen?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Endre og flytt resten av planen'));

        await userEvent.click(screen.getByText('Lagre'));

        expect(within(april).getByTestId('day:16;dayColor:GREEN')).toBeInTheDocument();
        expect(within(april).getByTestId('day:17;dayColor:GREEN')).toBeInTheDocument();
        expect(within(april).getByTestId('day:18;dayColor:GREEN')).toBeInTheDocument();
        expect(within(april).getByTestId('day:19;dayColor:BLUE')).toBeInTheDocument();
        expect(within(april).getByTestId('day:22;dayColor:BLUE')).toBeInTheDocument();
        expect(within(april).getByTestId('day:23;dayColor:BLUE')).toBeInTheDocument();
    });

    it('skal slette periode direkte uten å spørre om forskyvning', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const mai = screen.getByTestId('year:2024;month:4');

        await userEvent.click(within(mai).getByTestId('day:17;dayColor:BLUEOUTLINE'));
        await userEvent.click(within(mai).getByTestId('day:20;dayColor:BLUEOUTLINE'));

        expect(within(mai).getByTestId('day:23;dayColor:BLUEOUTLINE')).toBeInTheDocument();
        expect(within(mai).getByTestId('day:24;dayColor:NONE')).toBeInTheDocument();
        expect(within(mai).getByTestId('day:31;dayColor:BLUE')).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        const ferie = within(screen.getByTestId(`eksisterende-periode-2024-05-17-2024-05-23`));

        await userEvent.click(ferie.getByRole('button', { name: 'Slett dager fra periode' }));

        // Perioden bak skal ikkje flytta (dag 31 er framleis BLUE på same plass)
        expect(within(mai).getByTestId('day:31;dayColor:BLUE')).toBeInTheDocument();
        // Forskyvspørsmålet skal ikkje visast
        expect(screen.queryByText('Hva vil du gjøre med dagene du sletter?')).not.toBeInTheDocument();
    });

    it('skal måtte oppgi arbeidsforhold når en graderer', async () => {
        render(<MedArbeidsforhold.Component />);

        const juni = screen.getByTestId('year:2024;month:5');

        await userEvent.click(within(juni).getByTestId('day:3;dayColor:BLUE'));
        await userEvent.click(within(juni).getByTestId('day:13;dayColor:BLUE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByText('Skal mor kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ja'));

        const arbeidsprosentMor = screen.getByText('Hvor mange prosent skal mor jobbe?');
        await userEvent.type(arbeidsprosentMor, '60');

        expect(screen.getByText('Hvor skal du jobbe?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Bedrift AS'));

        await userEvent.click(screen.getByText('Fortsett'));

        expect(screen.getByText('Hva skal skje med resten av planen?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Endre uten å flytte resten av planen'));

        await userEvent.click(screen.getByText('Lagre'));

        await userEvent.click(within(juni).getByTestId('day:3;dayColor:BLUESTRIPED'));
        await userEvent.click(within(juni).getByTestId('day:13;dayColor:BLUESTRIPED'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByRole('radio', { name: /Bedrift AS/i })).toBeChecked();
    });

    it('skal beholde skjemaverdier og erstatningsvalg når historisk gradering avbrytes', async () => {
        vi.setSystemTime(new Date('2026-10-16T12:00:00.000Z'));
        render(<MedArbeidsforhold.Component {...historiskKalenderArgs} />);

        const juni = screen.getByTestId('year:2026;month:8');
        await userEvent.click(within(juni).getByTestId('day:7;dayColor:BLUE'));
        await userEvent.click(within(juni).getByTestId('day:17;dayColor:BLUE'));
        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));
        await userEvent.click(screen.getAllByText('Endre')[0]!);
        await userEvent.click(screen.getByText('Ja'));
        await userEvent.type(screen.getByText('Hvor mange prosent skal mor jobbe?'), '60');
        await userEvent.click(screen.getByText('Bedrift AS'));

        expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
        await userEvent.click(screen.getByText('Fortsett'));
        await userEvent.click(screen.getByText('Endre uten å flytte resten av planen'));
        await userEvent.click(screen.getByText('Lagre'));

        expect(screen.getByRole('dialog')).toHaveTextContent(
            'Er du sikker på at du skal endre foreldrepenger tilbake i tid?',
        );
        await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Avbryt' }));

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(screen.getByRole('radio', { name: /Endre uten å flytte resten av planen/ })).toBeChecked();
        expect(within(juni).getByTestId('day:7;dayColor:DARKBLUE')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Tilbake'));
        expect(screen.getByLabelText('Hvor mange prosent skal mor jobbe?')).toHaveValue('60');
        expect(screen.getByRole('radio', { name: /Bedrift AS/ })).toBeChecked();

        await userEvent.click(screen.getByText('Fortsett'));
        await userEvent.click(screen.getByText('Endre uten å flytte resten av planen'));
        await userEvent.click(screen.getByText('Lagre'));
        await userEvent.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Endre' }));

        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(within(juni).getByTestId('day:7;dayColor:BLUESTRIPED')).toBeInTheDocument();
        expect(screen.queryByText('Hvor mange prosent skal mor jobbe?')).not.toBeInTheDocument();
    });

    it('skal kunne minimere og maksimere redigeringspanelet med tastatur', async () => {
        render(<SkalHaPeriodeMedFratrekkForPleiepenger.Component />);

        const april = screen.getByTestId('year:2024;month:3');
        await userEvent.click(within(april).getByTestId('day:24;dayColor:BLACKOUTLINE'));
        await userEvent.click(within(april).getByTestId('day:29;dayColor:BLACKOUTLINE'));

        const utvidKnapp = screen.getByRole('button', { name: 'Utvid panel' });
        expect(utvidKnapp).toHaveAttribute('aria-expanded', 'false');
        expect(document.getElementById(utvidKnapp.getAttribute('aria-controls')!)).toBeInTheDocument();
        expect(screen.queryByText('+ Utsettelse')).not.toBeInTheDocument();

        utvidKnapp.focus();
        await userEvent.keyboard('{Enter}');

        const minimerKnapp = screen.getByRole('button', { name: 'Minimer panel' });
        expect(minimerKnapp).toHaveAttribute('aria-expanded', 'true');
        expect(minimerKnapp).toHaveFocus();
        expect(screen.getByText('+ Utsettelse')).toBeInTheDocument();

        await userEvent.keyboard('{Enter}');

        expect(screen.getByRole('button', { name: 'Utvid panel' })).toHaveAttribute('aria-expanded', 'false');
        expect(screen.queryByText('+ Utsettelse')).not.toBeInTheDocument();
    });

    it('skal vise perioder for avslag av pleiepenger og annet', async () => {
        render(<SkalHaPeriodeMedFratrekkForPleiepenger.Component />);

        const april = screen.getByTestId('year:2024;month:3');

        await userEvent.click(within(april).getByTestId('day:17;dayColor:DARKGRAY'));
        await userEvent.click(within(april).getByTestId('day:23;dayColor:DARKGRAY'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        const div = within(
            screen.getByText('Valgte datoer inneholder en eksisterende periode:').closest('div')!.parentElement!
                .parentElement!,
        );

        expect(div.getByText('Denne perioden er avslått grunnet pleiepenger')).toBeInTheDocument();
        expect(
            screen.getByText('Perioder som er avslått grunnet pleiepenger kan ikke slettes eller endres'),
        ).toBeInTheDocument();

        expect(div.queryByText('Endre')).not.toBeInTheDocument();
        expect(div.queryByText('Endre til ferie')).not.toBeInTheDocument();
        expect(div.queryByText('Ny periode')).not.toBeInTheDocument();
        expect(div.queryByText('+ Utsettelse')).not.toBeInTheDocument();
        expect(div.getByText('Avbryt')).toBeInTheDocument();

        await userEvent.click(div.getByText('Avbryt'));

        await userEvent.click(within(april).getByTestId('day:24;dayColor:BLACKOUTLINE'));
        await userEvent.click(within(april).getByTestId('day:29;dayColor:BLACKOUTLINE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        const div2 = within(
            screen.getByText('Valgte datoer inneholder en eksisterende periode:').closest('div')!.parentElement!
                .parentElement!,
        );
        expect(div2.getByText('Avslått periode')).toBeInTheDocument();

        expect(div2.getAllByText('Endre')).toHaveLength(1);
        expect(div2.getByText('+ Utsettelse')).toBeInTheDocument();
    });

    it('skal lukke dialog for forskyv/erstatt om en endrer på dager i kalender', async () => {
        render(<MedArbeidsforhold.Component />);

        const juni = screen.getByTestId('year:2024;month:5');

        await userEvent.click(within(juni).getByTestId('day:3;dayColor:BLUE'));
        await userEvent.click(within(juni).getByTestId('day:12;dayColor:BLUE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByText('Mor skal ha?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Mors kvote'));

        await userEvent.click(screen.getByText('Fortsett'));

        expect(screen.getByText('Hva skal skje med resten av planen?')).toBeInTheDocument();

        await userEvent.click(within(juni).getByTestId('day:13;dayColor:BLUE'));

        expect(screen.getByText('Hvem skal ha foreldrepenger?')).toBeInTheDocument();
        expect(screen.queryByText('Hva skal skje med resten av planen?')).not.toBeInTheDocument();
    });

    it('skal gjøre samtidig uttak om til annen parts låste periode når søker sletter sin del', async () => {
        render(
            <FarSøkerEtterAtMorHarSøkt.Component
                perioder={[
                    {
                        fom: '2024-04-04',
                        tom: '2024-04-18',
                        søker: {
                            forelder: 'FAR_MEDMOR',
                            kontoType: 'FEDREKVOTE',
                            samtidigUttak: 50,
                            flerbarnsdager: false,
                        },
                        annenPart: {
                            forelder: 'MOR',
                            kontoType: 'MØDREKVOTE',
                            samtidigUttak: 50,
                            flerbarnsdager: false,
                        },
                    },
                ]}
            />,
        );

        const april = await screen.findByTestId('year:2024;month:3');

        await userEvent.click(within(april).getByTestId('day:4;dayColor:LIGHTBLUEGREEN;with-icon'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getByRole('button', { name: 'Slett dager fra periode' }));

        expect(within(april).queryByTestId('day:4;dayColor:NONE;with-icon')).not.toBeInTheDocument();
        expect(within(april).getByTestId('day:4;dayColor:BLUE;with-icon')).toBeInTheDocument();

        await userEvent.click(within(april).getByTestId('day:4;dayColor:BLUE;with-icon'));
        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        const morsPeriode = within(screen.getByTestId(/^eksisterende-periode-2024-04-04/));
        expect(morsPeriode.getByRole('heading', { name: 'Mor' })).toBeInTheDocument();
        expect(morsPeriode.queryByText('Begge')).not.toBeInTheDocument();
    });

    it('skal ikke kunne legge ferie over annen parts låste periode', async () => {
        render(<FarSøkerEtterAtMorHarSøkt.Component />);

        const april = await screen.findByTestId('year:2024;month:3');
        await userEvent.click(within(april).getByTestId('day:8;dayColor:BLUE'));
        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        expect(screen.getByRole('button', { name: 'Legg til ferie' })).toBeDisabled();
    });

    it('skal kunne legge ferie på dager uten annen parts låste perioder', async () => {
        render(<FarSøkerEtterAtMorHarSøkt.Component />);

        const april = await screen.findByTestId('year:2024;month:3');
        await userEvent.click(within(april).getByTestId('day:22;dayColor:NONE'));
        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        expect(screen.getByRole('button', { name: 'Legg til ferie' })).toBeEnabled();
    });

    it('skal kunne legge til samtidig uttak i annen parts låste periode', async () => {
        render(<FarSøkerEtterAtMorHarSøkt.Component />);

        const juni = await screen.findByTestId('year:2024;month:5');
        await userEvent.click(within(juni).getByTestId('day:3;dayColor:BLUE'));
        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));
        await userEvent.click(screen.getByRole('button', { name: 'Ny periode' }));
        await userEvent.click(screen.getByRole('radio', { name: 'Begge' }));
        await userEvent.click(screen.getByRole('radio', { name: 'Fars kvote' }));
        await userEvent.type(screen.getByLabelText('Hvor mange prosent til mor?'), '50');
        await userEvent.type(screen.getByLabelText('Hvor mange prosent til far?'), '50');
        await userEvent.click(screen.getAllByRole('radio', { name: 'Nei' })[1]!);
        await userEvent.click(screen.getByRole('button', { name: 'Lagre' }));

        expect(await within(juni).findByTestId('day:3;dayColor:LIGHTBLUEGREEN')).toBeInTheDocument();
    });

    it('skal ikke få spørsmål om forskyv/erstatt når en sletter siste dag i kalenderen', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        const juli = screen.getByTestId('year:2024;month:6');

        await userEvent.click(within(juli).getByTestId('day:15;dayColor:GREEN'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getByRole('button', { name: 'Slett dager fra periode' }));

        expect(within(juli).getByTestId('day:15;dayColor:NONE')).toBeInTheDocument();
    });

    it('skal vise årsak for utsettelse på grunn av arbeid i detaljene for valgt periode', async () => {
        render(
            <HarUtsettelse.Component
                perioder={[
                    ...HarUtsettelse.composed.args.perioder.slice(0, 2),
                    {
                        fom: '2026-01-23',
                        tom: '2026-01-29',
                        søker: { forelder: 'MOR', utsettelseÅrsak: 'ARBEID', flerbarnsdager: false },
                    },
                    HarUtsettelse.composed.args.perioder[3]!,
                ]}
            />,
        );

        const januar = screen.getByTestId('year:2026;month:0');
        await userEvent.click(within(januar).getByTestId('day:23;dayColor:BEIGEOUTLINE'));
        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        expect(screen.getByText('Heltidsarbeid')).toBeInTheDocument();
    });

    it('skal vise overføringsårsak i detaljene for valgt periode', async () => {
        render(
            <MorOverførerFarsKvote.Component
                perioder={[
                    ...MorOverførerFarsKvote.composed.args.perioder.slice(0, 3),
                    {
                        fom: '2026-08-26',
                        tom: '2026-12-08',
                        søker: {
                            forelder: 'MOR',
                            kontoType: 'FEDREKVOTE',
                            overføringÅrsak: 'SYKDOM_ANNEN_FORELDER',
                            flerbarnsdager: false,
                        },
                    },
                ]}
            />,
        );

        const september = screen.getByTestId('year:2026;month:8');
        await userEvent.click(within(september).getByText('7', { exact: true }));
        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        expect(screen.getByText('Overført fordi Hans er for syk til å ta seg av barnet')).toBeInTheDocument();
    });

    it('skal ha utsettelse og så legge til en ekstra dag med utsettelse', async () => {
        render(<HarUtsettelse.Component />);

        expect(await screen.findByText('Du har utsatt uttaket av foreldrepenger')).toBeInTheDocument();

        const januar = screen.getByTestId('year:2026;month:0');

        await userEvent.click(within(januar).getByTestId('day:23;dayColor:BEIGEOUTLINE'));
        await userEvent.click(within(januar).getByTestId('day:29;dayColor:BEIGEOUTLINE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        expect(screen.getByText('Barnet er innlagt')).toBeInTheDocument();
        expect(screen.getByText('+ Utsettelse')).toBeInTheDocument();

        await userEvent.click(within(januar).getByTestId('day:22;dayColor:BLUE'));

        await userEvent.click(screen.getByText('+ Utsettelse'));

        await userEvent.selectOptions(screen.getByLabelText('Velg hvorfor du skal utsette'), 'SØKER_SYKDOM');

        await userEvent.click(screen.getByText('Lagre'));

        expect(within(januar).getByTestId('day:22;dayColor:BEIGEOUTLINE')).toBeInTheDocument();
    });

    it('skal fjerne utsettelse-dialog når en velger ny dag', async () => {
        render(<HarUtsettelse.Component />);

        expect(await screen.findByText('Du har utsatt uttaket av foreldrepenger')).toBeInTheDocument();

        const januar = screen.getByTestId('year:2026;month:0');

        await userEvent.click(within(januar).getByTestId('day:22;dayColor:BLUE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getByText('+ Utsettelse'));

        expect(screen.getByText('Velg hvorfor du skal utsette')).toBeInTheDocument();

        await userEvent.click(within(januar).getByTestId('day:23;dayColor:BEIGEOUTLINE'));

        expect(screen.getByText('Valgte datoer inneholder eksisterende perioder:')).toBeInTheDocument();
        expect(screen.queryByText('Velg hvorfor du skal utsette')).not.toBeInTheDocument();
    });

    it('skal kunne legge til utsettelse så lenge minst en dag i 6-ukersperioden er valgt', async () => {
        render(<HarUtsettelse.Component />);

        expect(await screen.findByText('Du har utsatt uttaket av foreldrepenger')).toBeInTheDocument();

        const januar = screen.getByTestId('year:2026;month:0');

        await userEvent.click(within(januar).getByTestId('day:20;dayColor:BLUE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        // Dag 20 ligger før familiehendelsesdato (2026-01-21) — ferie kan ikke
        // legges til eller endres til her, så knappen skal ikke vises.
        expect(screen.queryByText('Endre til ferie')).not.toBeInTheDocument();

        await userEvent.click(within(januar).getByTestId('day:22;dayColor:BLUE'));

        expect(screen.getByText('+ Utsettelse')).toBeInTheDocument();
    });

    it('skal starte redigeringsmodus når en trykker på knapp Start redigering og fjerne valg når en trykker Stopp redigering', async () => {
        render(<MorSøkerMedSamtidigUttakFarUtsettelseFarOgGradering.Component />);

        expect(await screen.findByText('Start redigering')).toBeInTheDocument();

        expect(screen.queryByText('Du kan velge datoer i kalenderen')).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Start redigering'));

        expect(await screen.findAllByText('Du kan velge datoer i kalenderen')).toHaveLength(2);

        const mars = screen.getByTestId('year:2024;month:2');

        await userEvent.click(within(mars).getByTestId('day:14;dayColor:BLUE'));

        expect(await within(mars).findByTestId('day:14;dayColor:DARKBLUE')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Stopp redigering'));

        expect(await within(mars).findByTestId('day:14;dayColor:BLUE')).toBeInTheDocument();
    });

    it('skal spørre om flerbarnsdager', async () => {
        render(<FlerbarnMorOgFar.Component />);

        expect(await screen.findByText('Start redigering')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Start redigering'));

        const juni = screen.getByTestId('year:2026;month:5');

        await userEvent.click(within(juni).getByTestId('day:8;dayColor:BLUE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByText('Hvem skal ha foreldrepenger?')).toBeInTheDocument();

        expect(screen.queryByText('Ønsker du å bruke flerbarnsdager for denne perioden?')).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Far'));

        expect(screen.getByText('Ønsker du å bruke flerbarnsdager for denne perioden?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Begge'));

        expect(screen.getByText('Ønsker du å bruke flerbarnsdager for denne perioden?')).toBeInTheDocument();
    });

    it('skal ikke spørre om aktivitetskrav for far dersom flerbarnsdager er valgt', async () => {
        render(<FlerbarnMorOgFar.Component />);

        expect(await screen.findByText('Start redigering')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Start redigering'));

        const juni = screen.getByTestId('year:2026;month:5');

        await userEvent.click(within(juni).getByTestId('day:8;dayColor:BLUE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByText('Hvem skal ha foreldrepenger?')).toBeInTheDocument();

        expect(screen.queryByText('Ønsker du å bruke flerbarnsdager for denne perioden?')).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Far'));

        expect(screen.getByText('Ønsker du å bruke flerbarnsdager for denne perioden?')).toBeInTheDocument();

        await userEvent.click(screen.getAllByText('Ja')[0]!);

        expect(screen.getByText('Far skal ha?')).toBeInTheDocument();

        await userEvent.click(screen.getAllByText('Fellesperiode')[1]!);

        expect(screen.queryByText('Hva skal mor gjøre i denne perioden?')).not.toBeInTheDocument();
    });

    it('skal tillate 200 % samtidig uttak', async () => {
        render(<FlerbarnMorOgFar.Component />);

        expect(await screen.findByText('Start redigering')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Start redigering'));

        const juni = screen.getByTestId('year:2026;month:5');

        await userEvent.click(within(juni).getByTestId('day:8;dayColor:BLUE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByText('Hvem skal ha foreldrepenger?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Begge'));

        expect(screen.getByText('Ønsker du å bruke flerbarnsdager for denne perioden?')).toBeInTheDocument();

        await userEvent.click(screen.getAllByText('Ja')[0]!);

        expect(screen.getByText('Mor skal ha?')).toBeInTheDocument();

        await userEvent.click(screen.getAllByText('Fellesperiode')[1]!);

        expect(screen.getByText('Far skal ha?')).toBeInTheDocument();

        await userEvent.click(screen.getAllByText('Fellesperiode')[2]!);

        expect(screen.queryByText('Hva skal mor gjøre i denne perioden?')).not.toBeInTheDocument();

        expect(screen.getByText('Hvor mange prosent til mor?')).toBeInTheDocument();
        expect(screen.getByText('Hvor mange prosent til far?')).toBeInTheDocument();

        const arbeidsprosentMor = screen.getByText('Hvor mange prosent til mor?');
        await userEvent.type(arbeidsprosentMor, '100');

        const arbeidsprosentFar = screen.getByText('Hvor mange prosent til far?');
        await userEvent.type(arbeidsprosentFar, '100');

        expect(screen.getByText('Skal mor kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        expect(screen.getByText('Skal far kombinere foreldrepenger med arbeid?')).toBeInTheDocument();

        await userEvent.click(screen.getAllByText('Nei')[1]!);
        await userEvent.click(screen.getAllByText('Nei')[2]!);

        await userEvent.click(screen.getByText('Fortsett'));

        expect(screen.getByText('Hva skal skje med resten av planen?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Endre uten å flytte resten av planen'));

        await userEvent.click(screen.getByText('Lagre'));

        expect(await within(juni).findByTestId('day:8;dayColor:LIGHTGREENBLUE')).toBeInTheDocument();
    });

    it('skal ikke tillate mindre enn 100 % samtidig uttak dersom man bruker flerbarnsdager', async () => {
        render(<FlerbarnMorOgFar.Component />);

        expect(await screen.findByText('Start redigering')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Start redigering'));

        const juni = screen.getByTestId('year:2026;month:5');

        await userEvent.click(within(juni).getByTestId('day:8;dayColor:BLUE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getAllByText('Endre')[0]!);

        expect(screen.getByText('Hvem skal ha foreldrepenger?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Begge'));

        expect(screen.getByText('Ønsker du å bruke flerbarnsdager for denne perioden?')).toBeInTheDocument();

        await userEvent.click(screen.getAllByText('Ja')[0]!);

        expect(screen.getByText('Mor skal ha?')).toBeInTheDocument();

        await userEvent.click(screen.getAllByText('Fellesperiode')[1]!);

        expect(screen.getByText('Far skal ha?')).toBeInTheDocument();

        await userEvent.click(screen.getAllByText('Fellesperiode')[2]!);

        expect(screen.queryByText('Hva skal mor gjøre i denne perioden?')).not.toBeInTheDocument();

        expect(screen.getByText('Hvor mange prosent til mor?')).toBeInTheDocument();
        expect(screen.getByText('Hvor mange prosent til far?')).toBeInTheDocument();

        const arbeidsprosentMor = screen.getByText('Hvor mange prosent til mor?');
        await userEvent.type(arbeidsprosentMor, '45');

        const arbeidsprosentFar = screen.getByText('Hvor mange prosent til far?');
        await userEvent.type(arbeidsprosentFar, '45');

        expect(screen.getByText('Skal mor kombinere foreldrepenger med arbeid?')).toBeInTheDocument();
        expect(screen.getByText('Skal far kombinere foreldrepenger med arbeid?')).toBeInTheDocument();

        await userEvent.click(screen.getAllByText('Nei')[1]!);
        await userEvent.click(screen.getAllByText('Nei')[2]!);

        await userEvent.click(screen.getByText('Fortsett'));

        expect(
            screen.getByText(
                'Dere kan ikke ha mindre enn 100 % foreldrepenger til sammen når du har valgt flerbarnsdager',
            ),
        ).toBeInTheDocument();
    });

    it('skal ikke vise avslåtte perioder som overlapper med andre perioder', async () => {
        render(<SkalIkkeViseAvslåttePerioderSomOverlapperMedAndrePerioder.Component />);

        const desember = screen.getByTestId('year:2025;month:11');
        const januar = screen.getByTestId('year:2026;month:0');

        expect(within(desember).getAllByTestId('dayColor:GREEN', { exact: false })).toHaveLength(23);
        expect(within(januar).getAllByTestId('dayColor:GREEN', { exact: false })).toHaveLength(22);

        await userEvent.click(within(desember).getByTestId('day:1;dayColor:GREEN'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        expect(screen.getByText('Far')).toBeInTheDocument();
        expect(screen.getByText('Fars kvote')).toBeInTheDocument();
    });

    it('bekrefter pause som erstatter historisk gradering og beholder skjemaet ved avbrudd', async () => {
        vi.setSystemTime(new Date('2026-10-16T12:00:00.000Z'));
        const user = userEvent.setup();
        render(
            <KunFarHarRettOgHarPauseperiode.Component
                erEndringssøknad
                barn={{ type: BarnType.FØDT, fødselsdatoer: ['2026-06-01'], antallBarn: 1 }}
                perioder={[
                    {
                        fom: '2026-09-14',
                        tom: '2026-09-18',
                        søker: {
                            forelder: 'FAR_MEDMOR',
                            kontoType: 'FORELDREPENGER',
                            flerbarnsdager: false,
                            morsAktivitet: 'ARBEID',
                            gradering: { arbeidstidprosent: 50 },
                        },
                    },
                ]}
            />,
        );
        const september = screen.getByTestId('year:2026;month:8');
        await user.click(within(september).getByTestId('day:14;dayColor:GREENSTRIPED'));
        await user.click(within(september).getByTestId('day:18;dayColor:GREENSTRIPED'));
        await user.click(screen.getByRole('button', { name: 'Utvid panel' }));
        await user.click(screen.getByText('Legg til pause'));
        await user.selectOptions(screen.getByLabelText('Hva gjør mor i denne perioden?'), 'ARBEID');
        await user.click(screen.getByRole('button', { name: 'Lagre' }));

        expect(screen.getByRole('dialog')).toHaveTextContent(
            'Er du sikker på at du skal endre foreldrepenger tilbake i tid?',
        );
        expect(within(september).queryByTestId('day:14;dayColor:BEIGEOUTLINE')).not.toBeInTheDocument();
        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Avbryt' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(screen.getByLabelText('Hva gjør mor i denne perioden?')).toHaveValue('ARBEID');
        expect(within(september).getByTestId('day:14;dayColor:DARKBLUE')).toBeInTheDocument();

        await user.click(screen.getByRole('button', { name: 'Lagre' }));
        await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Endre' }));
        await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
        expect(within(september).getAllByTestId('dayColor:BEIGEOUTLINE', { exact: false })).toHaveLength(5);
        expect(screen.queryByLabelText('Hva gjør mor i denne perioden?')).not.toBeInTheDocument();
    });

    it('skal vise pause og legge til ny pause', async () => {
        render(<KunFarHarRettOgHarPauseperiode.Component />);

        expect(screen.getByText('Du har satt uttaket på pause')).toBeInTheDocument();

        const mai = screen.getByTestId('year:2024;month:4');

        expect(within(mai).getAllByTestId('dayColor:BEIGEOUTLINE', { exact: false })).toHaveLength(3);

        await userEvent.click(within(mai).getByTestId('day:24;dayColor:BEIGEOUTLINE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        expect(screen.getByText('Far')).toBeInTheDocument();
        expect(screen.getByText('Pause')).toBeInTheDocument();

        await userEvent.click(within(mai).getByTestId('day:24;dayColor:DARKBLUE'));
        await userEvent.click(within(mai).getByTestId('day:30;dayColor:BLACK'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        await userEvent.click(screen.getByText('Legg til pause'));

        expect(screen.getByText('Aktivitetskrav gjelder i denne perioden')).toBeInTheDocument();

        const aktivitetskravSelect = screen.getByLabelText('Hva gjør mor i denne perioden?');
        await userEvent.selectOptions(aktivitetskravSelect, 'ARBEID');

        await userEvent.click(screen.getByText('Lagre'));

        expect(within(mai).getAllByTestId('dayColor:BEIGEOUTLINE', { exact: false })).toHaveLength(4);
    });

    it('skal skjule forelder-spørsmålet og sette verdien bak panseret når kun far har rett', async () => {
        render(<KunFarHarRettOgHarPauseperiode.Component />);

        const juni = screen.getByTestId('year:2024;month:5');

        await userEvent.click(within(juni).getByText('17', { exact: true }));
        await userEvent.click(within(juni).getByText('20', { exact: true }));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));
        await userEvent.click(screen.getByText('Ny periode'));

        // Når kun far har rett til foreldrepenger, skal spørsmålet om hvem som
        // skal ha foreldrepenger ikke vises. Verdien settes bak panseret, og vi
        // går rett til kvotetype-spørsmålet "Far skal ha?".
        expect(screen.getByText('Far skal ha?')).toBeInTheDocument();
        expect(screen.queryByText('Hvem skal ha foreldrepenger?')).not.toBeInTheDocument();
    });

    it('skal vise melding om at far ikke kan søke tidligere enn to uker før fødsel', async () => {
        render(<KunFarHarRettOgHarPauseperiode.Component />);

        const mars = screen.getByTestId('year:2024;month:2');

        await userEvent.click(within(mars).getByText('18', { exact: true }));
        await userEvent.click(within(mars).getByText('19', { exact: true }));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));
        await userEvent.click(screen.getByText('Ny periode'));

        expect(
            screen.getByText('Du kan ikke søke om foreldrepenger tidligere enn to uker før fødsels- eller termindato'),
        ).toBeInTheDocument();
        expect(
            screen.queryByText('Du har valgt en kombinasjon av dager som ikke er gyldig for noen foreldre.'),
        ).not.toBeInTheDocument();
    });

    it('skal vise avslåtte periode korrekt og så markere som hull når en sletter', async () => {
        render(<SkalViseAvslåttPeriodeKorrekt.Component />);

        const juli = screen.getByTestId('year:2026;month:6');

        expect(within(juli).getAllByTestId('dayColor:BLACKOUTLINE', { exact: false })).toHaveLength(13);

        await userEvent.click(within(juli).getByTestId('day:14;dayColor:BLACKOUTLINE'));

        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        expect(screen.getByText('Avslått periode')).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Slett dager fra periode' }));

        await userEvent.click(screen.getByRole('button', { name: 'Slett' }));

        expect(within(juli).getByTestId('day:14;dayColor:BLACK')).toBeInTheDocument();
    });

    it('skal ikke markere avslåtte perioder med varsel om mors aktivitet', () => {
        render(<SkalIkkeMarkereAvslåttePerioderMedVarselOmMorsAktivitet.Component />);

        const juni = screen.getByTestId('year:2024;month:5');

        expect(within(juni).getByTestId('day:3;dayColor:BLACKOUTLINE')).toBeInTheDocument();
        expect(within(juni).getByTestId('day:14;dayColor:DARKGRAY')).toBeInTheDocument();

        expect(
            screen.queryByText('Du må fylle ut informasjon om mors aktivitet i de markerte periodene'),
        ).not.toBeInTheDocument();
    });
});
