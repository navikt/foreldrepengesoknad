import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContextDataType } from 'appData/EsDataContext';
import { Path } from 'appData/paths';
import dayjs from 'dayjs';

import { AttachmentType, DDMMYYYY_DATE_FORMAT, ISO_DATE_FORMAT, Skjemanummer } from '@navikt/fp-constants';
import { Attachment } from '@navikt/fp-types';

import * as stories from './DokumentasjonSteg.stories';

const { Terminbekreftelse, Adopsjonsbekreftelse } = stories;

describe('<DokumentasjonSteg>', () => {
    it('skal laste opp terminbekreftelse', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreOgNaviger = vi.fn();
        await Terminbekreftelse.run({
            args: { ...Terminbekreftelse.composed.args, gåTilNesteSide, mellomlagreOgNaviger },
        });
        expect(await screen.findByText('Søknad om engangsstønad')).toBeInTheDocument();

        expect(screen.getAllByText('Bekreft termin')).toHaveLength(2);
        expect(screen.getByText('Steg 3 av 5')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Du må oppgi terminbekreftelse dato')).toHaveLength(2);

        const terminbekreftelse = screen.getByLabelText('Når fikk du terminbekreftelsen?');
        await userEvent.type(terminbekreftelse, dayjs().format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(terminbekreftelse);

        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findByText('Du må laste opp bekreftelse på termindato')).toBeInTheDocument();

        const file = new File(['hello'], 'hello.png', { type: 'image/png' });
        const fileInput = screen.getByLabelText('Last opp bekreftelse på termindato');

        await userEvent.upload(fileInput, file);

        // Vent til opplastingen er ferdig før vi går videre, ellers sender vi steget med et uferdig vedlegg.
        await waitFor(() => expect(screen.queryByText('Laster opp...')).not.toBeInTheDocument());

        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                terminbekreftelsedato: dayjs().format(ISO_DATE_FORMAT),
                vedlegg: [
                    expect.objectContaining({
                        filename: 'hello.png',
                        filesize: 5,
                        pending: false,
                        skjemanummer: Skjemanummer.TERMINBEKREFTELSE,
                        type: AttachmentType.TERMINBEKREFTELSE,
                        uploaded: true,
                        uuid: 'uuid-test',
                        innsendingsType: 'LASTET_OPP',
                        id: expect.any(String),
                        file: expect.any(Object),
                    } satisfies Attachment),
                ],
            },
            key: ContextDataType.DOKUMENTASJON,
            type: 'update',
        });

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: Path.UTENLANDSOPPHOLD,
            key: ContextDataType.CURRENT_PATH,
            type: 'update',
        });

        expect(mellomlagreOgNaviger).toHaveBeenCalledOnce();
    });

    it('skal laste opp adopsjonsbekreftelse', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreOgNaviger = vi.fn();
        await Adopsjonsbekreftelse.run({
            args: { ...Adopsjonsbekreftelse.composed.args, gåTilNesteSide, mellomlagreOgNaviger },
        });
        expect(await screen.findByText('Søknad om engangsstønad')).toBeInTheDocument();

        expect(screen.getAllByText('Bekreft adopsjon')).toHaveLength(2);
        expect(screen.getByText('Steg 3 av 5')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findByText('Du må laste opp bekreftelse på adopsjon')).toBeInTheDocument();

        const file = new File(['hello'], 'hello.png', { type: 'image/png' });
        const fileInput = screen.getByLabelText('Bekreftelse på adopsjon');
        await userEvent.upload(fileInput, file);

        // Vent til opplastingen er ferdig før vi går videre.
        await waitFor(() => expect(screen.queryByText('Laster opp...')).not.toBeInTheDocument());

        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                vedlegg: [
                    expect.objectContaining({
                        filename: 'hello.png',
                        filesize: 5,
                        pending: false,
                        skjemanummer: Skjemanummer.OMSORGSOVERTAKELSE,
                        type: AttachmentType.OMSORGSOVERTAKELSE,
                        uploaded: true,
                        innsendingsType: 'LASTET_OPP',
                        uuid: 'uuid-test',
                        id: expect.any(String),
                        file: expect.any(Object),
                    } satisfies Attachment),
                ],
            },
            key: 'DOKUMENTASJON',
            type: 'update',
        });

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: Path.UTENLANDSOPPHOLD,
            key: ContextDataType.CURRENT_PATH,
            type: 'update',
        });

        expect(mellomlagreOgNaviger).toHaveBeenCalledOnce();
    });

    it.each([
        {
            dato: '2023-05-29',
            forventetFeil: true,
        },
        {
            dato: '2023-05-30',
            forventetFeil: false,
        },
    ])('skal validere terminbekreftelsesdato $dato mot grensen for uke 22', async ({ dato, forventetFeil }) => {
        await Terminbekreftelse.run({
            args: {
                ...Terminbekreftelse.composed.args,
                omBarnet: { type: 'termin', antallBarn: 1, termindato: '2023-10-06' },
                mellomlagreOgNaviger: vi.fn(),
            },
        });
        expect(await screen.findByText('Søknad om engangsstønad')).toBeInTheDocument();

        const terminbekreftelse = screen.getByLabelText('Når fikk du terminbekreftelsen?');
        await userEvent.type(terminbekreftelse, dayjs(dato).format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(terminbekreftelse);
        await userEvent.click(screen.getByText('Neste steg'));

        const datoFeilVist =
            screen.queryAllByText('Terminbekreftelsen må vise at du er i 22. svangerskapsuke eller senere').length > 0;
        const vedleggFeilVist = screen.queryAllByText('Du må laste opp bekreftelse på termindato').length > 0;

        expect(datoFeilVist).toBe(forventetFeil);
        expect(vedleggFeilVist).toBe(!forventetFeil);
    });
});
