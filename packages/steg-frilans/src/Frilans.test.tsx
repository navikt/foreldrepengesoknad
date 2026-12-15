import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';

import * as stories from './Frilans.stories';

const { Default } = stories;

describe('<Arbeid som frilanser>', () => {
    it('skal vise feilmelding når ingenting er fylt eller huket av', async () => {
        render(<Default.Component />);

        expect(await screen.findByText('Når startet du som frilanser?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.getAllByText('Du må oppgi en startdato.')[0]).toBeInTheDocument();
        expect(screen.getAllByText('Du må oppgi om du fortsatt er frilanser.')[0]).toBeInTheDocument();
    });

    it('skal ikke vise feilmelding, alt er utfylt', async () => {
        const saveOnNext = vi.fn();

        render(<Default.Component saveOnNext={saveOnNext} />);

        expect(await screen.findByText('Når startet du som frilanser?')).toBeInTheDocument();
        expect(screen.getByText('Er du fortsatt frilanser?')).toBeInTheDocument();

        const frilansStartdatoInput = screen.getByLabelText('Når startet du som frilanser?');
        await userEvent.type(frilansStartdatoInput, dayjs('2023-12-30').format('DD.MM.YYYY'));
        await userEvent.tab();

        expect(screen.getByText('Er du fortsatt frilanser?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ja'));
        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.queryByText('Du må oppgi startdatoen for behov for tilrettelegging.')).not.toBeInTheDocument();
        expect(screen.queryByText('Du må oppgi hvor mye du kan jobbe.')).not.toBeInTheDocument();

        expect(saveOnNext).toHaveBeenCalledTimes(1);
        expect(saveOnNext).toHaveBeenNthCalledWith(1, {
            oppstart: '2023-12-30',
        });
    });

    it('skal forhåndsutfylle startdato fra registeret', async () => {
        render(<Default.Component forhåndsutfyltOppstart="2023-11-15" />);

        expect(await screen.findByLabelText('Når startet du som frilanser?')).toHaveValue('15.11.2023');
    });

    it('skal prioritere mellomlagret startdato foran registerdato', async () => {
        render(<Default.Component frilans={{ oppstart: '2024-02-20' }} forhåndsutfyltOppstart="2023-11-15" />);

        expect(await screen.findByLabelText('Når startet du som frilanser?')).toHaveValue('20.02.2024');
    });

    it('validering av dato på feil format', async () => {
        render(<Default.Component />);

        expect(await screen.findByText('Når startet du som frilanser?')).toBeInTheDocument();
        expect(screen.getByText('Er du fortsatt frilanser?')).toBeInTheDocument();

        const frilansStartdatoInput = screen.getByLabelText('Når startet du som frilanser?');
        await userEvent.type(frilansStartdatoInput, 'sjnkf');
        await userEvent.tab();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(
            screen.getAllByText('Startdatoen må være en gyldig dato på formatet dd.mm.åååå.')[0],
        ).toBeInTheDocument();
    });

    it('skal avslutte søknad', async () => {
        const onAvsluttOgSlett = vi.fn();

        render(<Default.Component onFortsettSenere={vi.fn()} onAvsluttOgSlett={onAvsluttOgSlett} />);

        expect(await screen.findByText('Når startet du som frilanser?')).toBeInTheDocument();

        await userEvent.click(screen.getAllByText('Slett søknaden')[0]!);
        await userEvent.click(screen.getAllByText('Slett søknaden')[1]!);

        expect(screen.getAllByText('Fortsett senere')[0]).toBeInTheDocument();
    });

    it('skal gå til et tidligere steg', async () => {
        const onStepChange = vi.fn();

        render(<Default.Component onStepChange={onStepChange} />);

        await userEvent.click(screen.getByText('Barnet'));

        expect(onStepChange).toHaveBeenCalledTimes(1);
        expect(onStepChange).toHaveBeenNthCalledWith(1, 'BARNET_PATH');
    });

    it('skal vise feilmelding når sluttdato er før startdato', async () => {
        render(<Default.Component />);

        expect(await screen.findByText('Når startet du som frilanser?')).toBeInTheDocument();

        const frilansStartdatoInput = screen.getByLabelText('Når startet du som frilanser?');
        await userEvent.type(frilansStartdatoInput, dayjs('2024-06-15').format('DD.MM.YYYY'));
        await userEvent.tab();

        await userEvent.click(screen.getByText('Nei'));

        const sluttdatoInput = screen.getByLabelText('Når sluttet du som frilanser?');
        await userEvent.type(sluttdatoInput, dayjs('2024-05-01').format('DD.MM.YYYY'));
        await userEvent.tab();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.getAllByText('Sluttdatoen kan ikke være før startdatoen.')[0]).toBeInTheDocument();
    });

    it('skal ikke vise feilmelding når sluttdato er lik startdato', async () => {
        const saveOnNext = vi.fn();

        render(<Default.Component saveOnNext={saveOnNext} />);

        expect(await screen.findByText('Når startet du som frilanser?')).toBeInTheDocument();

        const frilansStartdatoInput = screen.getByLabelText('Når startet du som frilanser?');
        await userEvent.type(frilansStartdatoInput, dayjs('2024-06-15').format('DD.MM.YYYY'));
        await userEvent.tab();

        await userEvent.click(screen.getByText('Nei'));

        const sluttdatoInput = screen.getByLabelText('Når sluttet du som frilanser?');
        await userEvent.type(sluttdatoInput, dayjs('2024-06-15').format('DD.MM.YYYY'));
        await userEvent.tab();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.queryByText('Sluttdatoen kan ikke være før startdatoen.')).not.toBeInTheDocument();

        expect(saveOnNext).toHaveBeenCalledTimes(1);
        expect(saveOnNext).toHaveBeenNthCalledWith(1, {
            oppstart: '2024-06-15',
            tom: '2024-06-15',
        });
    });
});
