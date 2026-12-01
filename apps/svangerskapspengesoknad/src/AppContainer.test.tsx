import { composeStories } from '@storybook/react-vite';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';

import { DDMMYYYY_DATE_FORMAT } from '@navikt/fp-constants';

import * as stories from './AppContainer.stories';
import { forlatSøknaden } from './app-data/forlatSøknaden';

vi.mock('./app-data/forlatSøknaden', () => ({ forlatSøknaden: vi.fn() }));

const { VisAppKvinneMedArbeid, MellomlagringFeiler } = composeStories(stories);

const fortsettSenere = async () => {
    await userEvent.click(screen.getByRole('button', { name: 'Fortsett senere' }));
    await userEvent.click(screen.getByRole('button', { name: 'Ok' }));
};

const finnFeilmelding = () => screen.getByText(/Vi klarte ikke å lagre søknaden din nå/).closest('[tabindex="-1"]');

describe('<AppContainer>', () => {
    afterEach(() => {
        vi.mocked(forlatSøknaden).mockClear();
    });

    it('skal sende brukeren ut av søknaden ved «Fortsett senere» når mellomlagringen går bra', async () => {
        await VisAppKvinneMedArbeid.run();

        await userEvent.click(await screen.findByText('Ja, jeg har forstått mine plikter.'));
        await userEvent.click(screen.getByText('Start søknaden'));
        expect(await screen.findByText('Steg 1 av 7')).toBeInTheDocument();

        await fortsettSenere();

        await waitFor(() => expect(forlatSøknaden).toHaveBeenCalled());
    });

    it('skal bli værende i søknaden og flytte fokus til feilmeldingen hver gang «Fortsett senere» feiler', async () => {
        await MellomlagringFeiler.run();

        await userEvent.click(await screen.findByText('Ja, jeg har forstått mine plikter.'));
        await userEvent.click(screen.getByText('Start søknaden'));
        expect(await screen.findByText('Steg 1 av 7')).toBeInTheDocument();

        await fortsettSenere();

        await waitFor(() => expect(finnFeilmelding()).toHaveFocus(), { timeout: 5000 });
        expect(forlatSøknaden).not.toHaveBeenCalled();
        expect(screen.getByText('Steg 1 av 7')).toBeInTheDocument();

        await fortsettSenere();

        await waitFor(() => expect(finnFeilmelding()).toHaveFocus(), { timeout: 5000 });
        expect(forlatSøknaden).not.toHaveBeenCalled();
    });

    it('skal gå raskeste vei gjennom applikasjonen og så tilbake', async () => {
        await VisAppKvinneMedArbeid.run();

        expect(await screen.findByText('Søknad om svangerskapspenger')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ja, jeg har forstått mine plikter.'));
        await userEvent.click(screen.getByText('Start søknaden'));

        expect(await screen.findByText('Er barnet født?')).toBeInTheDocument();
        expect(screen.getByText('Steg 1 av 7')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ja'));
        const fødselsdato = screen.getByLabelText('Fødselsdato');
        await userEvent.type(fødselsdato, dayjs().subtract(20, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fødselsdato);
        const termindato = screen.getByLabelText('Termindato');
        await userEvent.type(termindato, dayjs().format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(termindato);
        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findByText('Steg 2 av 8')).toBeInTheDocument();
        expect(await screen.findAllByText('Bo i utlandet')).toHaveLength(2);
        await userEvent.click(screen.getByText('Jeg har bodd i Norge'));
        await userEvent.click(screen.getByText('Jeg skal bo i Norge'));
        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findByText('Steg 3 av 8')).toBeInTheDocument();
        expect(await screen.findAllByText('Arbeidsforhold og inntekt')).toHaveLength(2);
        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findByText('Steg 4 av 8')).toBeInTheDocument();
        expect(await screen.findAllByText('Velg bedrift')).toHaveLength(2);
        await userEvent.click(screen.getByText('Sykehuset i Vestfold'));
        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findByText('Steg 5 av 8')).toBeInTheDocument();
        expect(await screen.findAllByText('Last opp skjema')).toHaveLength(2);
        const file = new File(['hello'], 'hello.png', { type: 'image/png' });
        const fileInput = screen.getByLabelText('Last opp skjema for risiko og tilrettelegging i svangerskapet');
        await userEvent.upload(fileInput, file);

        // Vent til opplastinga er ferdig (pending = false) før vi går vidare.
        await waitFor(() => expect(screen.queryByText('Laster opp...')).not.toBeInTheDocument());

        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findByText('Steg 6 av 8')).toBeInTheDocument();
        expect(await screen.findAllByText('Behov for tilrettelegging')).toHaveLength(2);
        const behovDato = screen.getByLabelText(
            'Fra hvilken dato har du behov for tilrettelegging eller omplassering?',
        );
        await userEvent.type(behovDato, dayjs().subtract(1, 'month').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(behovDato);
        await userEvent.click(screen.getByText('Jeg kan jobbe redusert'));
        await userEvent.click(screen.getByText('Nei, jeg skal ha perioder med ulik arbeidsprosent'));
        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findByText('Steg 7 av 9')).toBeInTheDocument();
        expect(await screen.findAllByText('Perioder med tilrettelegging')).toHaveLength(2);
        const jobbeFra = screen.getByLabelText('Du skal jobbe fra:');
        await userEvent.type(jobbeFra, dayjs().subtract(1, 'month').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(jobbeFra);
        await userEvent.click(screen.getByText('Frem til tre uker før termin'));
        const stillingsprosent = screen.getByLabelText('Hvilken stillingsprosent skal du jobbe i denne perioden?');
        await userEvent.type(stillingsprosent, '50');
        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findByText('Steg 8 av 9')).toBeInTheDocument();
        expect(await screen.findAllByText('Ferie')).toHaveLength(2);
        await userEvent.click(screen.getByText('Nei'));
        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findByText('Hvor har du bodd de siste 12 månedene?')).toBeInTheDocument();
        expect(await screen.findAllByText('Oppsummering')).toHaveLength(2);
        expect(screen.getByText('Steg 9 av 9')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Forrige steg'));
        expect(screen.getAllByText('Ferie')).toHaveLength(2);

        await userEvent.click(screen.getByText('Forrige steg'));
        expect(screen.getAllByText('Perioder med tilrettelegging')).toHaveLength(2);

        await userEvent.click(screen.getByText('Forrige steg'));
        expect(screen.getAllByText('Behov for tilrettelegging')).toHaveLength(2);

        await userEvent.click(screen.getByText('Forrige steg'));
        expect(screen.getAllByText('Last opp skjema')).toHaveLength(2);

        await userEvent.click(screen.getByText('Forrige steg'));
        expect(screen.getAllByText('Velg bedrift')).toHaveLength(2);

        await userEvent.click(screen.getByText('Forrige steg'));
        expect(screen.getAllByText('Arbeidsforhold og inntekt')).toHaveLength(2);

        await userEvent.click(screen.getByText('Forrige steg'));
        expect(screen.getAllByText('Bo i utlandet')).toHaveLength(2);

        await userEvent.click(screen.getByText('Forrige steg'));
        expect(screen.getAllByText('Barnet')).toHaveLength(2);
    });
});
