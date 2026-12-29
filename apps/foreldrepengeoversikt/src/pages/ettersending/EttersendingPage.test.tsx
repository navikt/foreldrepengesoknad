import { QueryClient } from '@tanstack/react-query';
import { act, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect } from 'vitest';

import * as stories from './EttersendingPage.stories';

const { SkalIkkeFeileOpplasting, SkalFeileOpplasting, SkalSendeEttersending, SkalFeileInnsending } = stories;

const lastOppOgSend = async () => {
    await userEvent.selectOptions(await screen.findByLabelText('Hva inneholder dokumentene dine?'), 'I000060');
    await userEvent.upload(
        screen.getByLabelText('Last opp dokumenter'),
        new File(['hello'], 'hello.png', { type: 'image/png' }),
    );
    await userEvent.click(await screen.findByRole('button', { name: 'Legg ved sak' }));
};

afterEach(() => {
    document.body.replaceChildren();
    vi.restoreAllMocks();
});

vi.mock('react-router', async () => {
    const actual = await vi.importActual('react-router');
    return {
        ...actual,
        useParams: () => ({ saksnummer: '1' }),
    };
});

describe('<EttersendingPage>', () => {
    it('skal laste opp dokument uten feil', async () => {
        await act(() => SkalIkkeFeileOpplasting.run());

        expect(
            await screen.findByText(
                'Dokumentene du laster opp vil bli lagt ved søknaden din. ' +
                    'Du må velge hva dokumentene inneholder for at saksbehandlerene i Nav skal kunne behandle saken din.',
            ),
        ).toBeInTheDocument();

        await userEvent.selectOptions(screen.getByLabelText('Hva inneholder dokumentene dine?'), 'I000060');

        const file = new File(['hello'], 'hello.png', { type: 'image/png' });
        const fileInput = screen.getByLabelText('Last opp dokumenter');
        await userEvent.upload(fileInput, file);

        expect(await screen.findByText('Lastet opp (1) - Annet dokument')).toBeInTheDocument();
        expect(screen.getByText('hello.png')).toBeInTheDocument();
        expect(screen.queryByText('Ops noe gikk galt prøv igjen')).not.toBeInTheDocument();
    });

    it('skal få feil ved opplasting av dokument', async () => {
        await act(() => SkalFeileOpplasting.run());

        expect(
            await screen.findByText(
                'Dokumentene du laster opp vil bli lagt ved søknaden din. ' +
                    'Du må velge hva dokumentene inneholder for at saksbehandlerene i Nav skal kunne behandle saken din.',
            ),
        ).toBeInTheDocument();

        await userEvent.selectOptions(screen.getByLabelText('Hva inneholder dokumentene dine?'), 'I000060');

        const file = new File(['hello'], 'hello.png', { type: 'image/png' });
        const fileInput = screen.getByLabelText('Last opp dokumenter');
        await userEvent.upload(fileInput, file);

        expect(await screen.findByText('Vedlegg med feil')).toBeInTheDocument();
        expect(screen.getByText('hello.png')).toBeInTheDocument();
        expect(screen.getByText('Ops noe gikk galt prøv igjen')).toBeInTheDocument();
    });

    it('skal få ES-relevante dokumentvalg', async () => {
        await act(() => SkalIkkeFeileOpplasting.run());

        expect(
            await screen.findByText(
                'Dokumentene du laster opp vil bli lagt ved søknaden din. ' +
                    'Du må velge hva dokumentene inneholder for at saksbehandlerene i Nav skal kunne behandle saken din.',
            ),
        ).toBeInTheDocument();

        const select = screen.getByLabelText('Hva inneholder dokumentene dine?');
        const optionsTextContent = within(select)
            .getAllByRole('option')
            .map((o) => o.textContent);

        // ikke uttømmende
        expect(optionsTextContent).toContain('Dokumentasjon på oppholdstillatelse');
        expect(optionsTextContent).toContain('Dokumentasjon på reiser til og fra Norge');
        expect(optionsTextContent).toContain('Dokumentasjon på oppfølging i svangerskapet');
        expect(optionsTextContent).toContain('Dokumentasjon på inntekt');
    });

    it('skal sortere annet dokument nederst', async () => {
        await act(() => SkalIkkeFeileOpplasting.run());

        expect(
            await screen.findByText(
                'Dokumentene du laster opp vil bli lagt ved søknaden din. ' +
                    'Du må velge hva dokumentene inneholder for at saksbehandlerene i Nav skal kunne behandle saken din.',
            ),
        ).toBeInTheDocument();

        const select = screen.getByLabelText('Hva inneholder dokumentene dine?');
        const optionsTextContent = within(select)
            .getAllByRole('option')
            .map((o) => o.textContent);
        expect(optionsTextContent.at(-1)).toBe('Annet dokument');
    });

    it('skal filtrere bort irrelevante dokumenttyper basert på verdier i queryparam', () => {
        const utils = render(<SkalIkkeFeileOpplasting.Component skjematypeQueryParamValue="I000141,I000063" />);

        const select = utils.getByLabelText('Hva inneholder dokumentene dine?');
        const preselectedOption = within(select).getByRole('option', { selected: true });
        expect(preselectedOption.textContent).toBe('Velg type dokument');

        const optionsTextContent = within(select)
            .getAllByRole('option', { selected: false })
            .map((o) => o.textContent);

        expect(optionsTextContent).toContain('Terminbekreftelse');
        expect(optionsTextContent).toContain('Fødselsattest');
        expect(optionsTextContent).toHaveLength(2);
    });

    it('skal preselektere dokumenttype dersom kun én manglende dokumenttype i queryparam', () => {
        const utils = render(<SkalIkkeFeileOpplasting.Component skjematypeQueryParamValue="I000141" />);
        const select = utils.getByLabelText('Hva inneholder dokumentene dine?');
        const preselectedOption = () => within(select).getByRole('option', { selected: true });

        expect(preselectedOption().textContent).toBe('Terminbekreftelse');
    });

    it('skal lese opp kvittering i en statusregion som finnes før innsending', async () => {
        await act(() => SkalSendeEttersending.run());

        const statusregion = await screen.findByRole('status');
        expect(statusregion).toBeEmptyDOMElement();

        await lastOppOgSend();

        expect(await within(statusregion).findByText('Dokumentene er sendt')).toBeInTheDocument();
        expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });

    it('skal invalidere saker og sakens dokumenter, tidslinje og manglende vedlegg etter vellykket innsending', async () => {
        const invalidateQueries = vi.spyOn(QueryClient.prototype, 'invalidateQueries');
        await act(() => SkalSendeEttersending.run());

        await lastOppOgSend();

        expect(await screen.findByText('Dokumentene er sendt')).toBeInTheDocument();
        expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['DOKUMENTER', '1'] });
        expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['TIDSLINJEHENDELSER', '1'] });
        expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['MANGLENDE_VEDLEGG', '1'] });
        expect(invalidateQueries).toHaveBeenCalledWith({ queryKey: ['SAKER'], refetchType: 'none' });
    });

    it('skal varsle med alert når innsending feiler', async () => {
        const invalidateQueries = vi.spyOn(QueryClient.prototype, 'invalidateQueries');
        await act(() => SkalFeileInnsending.run());

        await lastOppOgSend();

        const varsel = await screen.findByRole('alert');
        expect(varsel).toHaveTextContent('Dokumentene ble ikke sendt');
        expect(varsel).toHaveTextContent('Vi klarte ikke å sende inn dokumentasjonen din.');
        expect(screen.getByRole('status')).toBeEmptyDOMElement();
        expect(invalidateQueries).not.toHaveBeenCalled();
    });
});
