import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import * as stories from './OppsummeringSteg.stories';

const { Default } = stories;

describe('<OppsummeringSteg>', () => {
    it('skal vise feilmelding når vilkår ikke er godkjent', async () => {
        render(<Default.Component />);

        expect(await screen.findByText('Søknad om svangerskapspenger')).toBeInTheDocument();
        expect(screen.getAllByText('Oppsummering')).toHaveLength(2);
        expect(screen.getByText('Send søknaden')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Send søknaden'));

        expect(screen.getByText('Du må bekrefte at du har oppgitt riktige opplysninger')).toBeInTheDocument();
    });
    it('skal ikke vise feilmelding, vilkår er godkjent', async () => {
        const sendSøknad = vi.fn();

        render(<Default.Component sendSøknad={sendSøknad} />);

        expect(
            await screen.findByText(
                'Opplysningene jeg har oppgitt stemmer og jeg har gjort meg kjent med vilkårene for å motta svangerskapspenger.',
            ),
        ).toBeInTheDocument();
        await userEvent.click(
            screen.getByLabelText(
                'Opplysningene jeg har oppgitt stemmer og jeg har gjort meg kjent med vilkårene for å motta svangerskapspenger.',
            ),
        );

        expect(screen.getByText('Send søknaden')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Send søknaden'));

        expect(screen.queryByText('Du må bekrefte at du har oppgitt riktige opplysninger')).not.toBeInTheDocument();

        expect(sendSøknad).toHaveBeenCalledTimes(1);
    });

    it('skal vise perioder, dokumentasjon, ferie og arbeid i utlandet', () => {
        render(<Default.Component />);

        const hentOppsummeringsdel = (tittel: string) =>
            within(screen.getByRole('heading', { name: tittel }).closest('.aksel-form-summary')!);

        const perioder = hentOppsummeringsdel('Periode med svangerskapspenger');
        const ingenTilrettelegging = within(
            perioder.getByText('Omsorgspartner Vestfold AS').closest('.aksel-form-summary__answer')!,
        );
        expect(ingenTilrettelegging.getByText('Du skal ikke jobbe')).toBeInTheDocument();
        expect(ingenTilrettelegging.getByText('Fra 01.01.2024 frem til tre uker før termin')).toBeInTheDocument();

        const variertePerioder = within(perioder.getByText('Re Kommune').closest('.aksel-form-summary__answer')!);
        expect(
            variertePerioder.getByText(/Fra 01\.01\.2024 til 28\.02\.2024\s*:\s*Du skal jobbe 50 %/),
        ).toBeInTheDocument();
        expect(
            variertePerioder.getByText(/Fra 01\.03\.2024 til 31\.03\.2024\s*:\s*Du skal tilbake i full stilling/),
        ).toBeInTheDocument();
        expect(
            variertePerioder.getByText(/Fra 01\.04\.2024 til 30\.04\.2024\s*:\s*Du skal ikke jobbe/),
        ).toBeInTheDocument();
        expect(
            variertePerioder.getByText(/Fra 01\.05\.2024 til 30\.06\.2024\s*:\s*Du skal jobbe 20 %/),
        ).toBeInTheDocument();
        expect(
            variertePerioder.getByText(/Fra 01\.07\.2024 frem til tre uker før termin\s*:\s*Du skal ikke jobbe/),
        ).toBeInTheDocument();

        expect(hentOppsummeringsdel('Dokumentasjon').getByText('vedlegg – Kopi (7).png')).toBeInTheDocument();

        const ferie = hentOppsummeringsdel('Ferie');
        const planlagtFerie = ferie
            .getByText('Har du planlagt ferie i perioden du skal ha svangerskapspenger?')
            .closest<HTMLElement>('.aksel-form-summary__answer')!;
        expect(within(planlagtFerie).getByRole('definition')).toHaveTextContent(/^Ja$/);
        expect(ferie.getByText('10.09.2024 - 10.10.2024')).toBeInTheDocument();

        const arbeidIUtlandet = hentOppsummeringsdel('Arbeid i utlandet');
        expect(arbeidIUtlandet.getByText('MUFC i Sverige')).toBeInTheDocument();
        expect(arbeidIUtlandet.getByText('01.01.2024 - Pågående')).toBeInTheDocument();
    });
});
