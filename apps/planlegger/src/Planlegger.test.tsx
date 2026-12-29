import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs, { Dayjs } from 'dayjs';

import { DDMMYYYY_DATE_FORMAT } from '@navikt/fp-constants';
import { decompressFromUrl } from '@navikt/fp-utils';

import * as stories from './Planlegger.stories';

const {
    DefaultMockaStønadskvoterOgSatser,
    MedValidertKontoKall,
    MedUgyldigLenke,
    MedLenkeUtenData,
    MedGammelLenkeMedNavn,
} = stories;

const fyllUtDato = async (label: string, dato: Dayjs) => {
    const felt = screen.getByLabelText(label);
    await userEvent.type(felt, dato.format(DDMMYYYY_DATE_FORMAT));
    fireEvent.blur(felt);
};

const startPlanenForMorOgFar = async () => {
    await userEvent.click(await screen.findByText('Start'));
    await waitFor(() => expect(screen.getAllByText('Hvem planlegger?')).toHaveLength(2));
    await userEvent.click(screen.getByText('Mor og far'));
    await userEvent.click(screen.getByText('Neste'));
    await waitFor(() => expect(screen.getAllByText('Barnet')).toHaveLength(2));
};

const fyllUtFødtBarn = async (fødselsdato: Dayjs) => {
    await userEvent.click(screen.getByText('Fødsel'));
    await userEvent.click(screen.getByText('Ett'));
    await userEvent.click(screen.getByText('Ja'));
    await fyllUtDato('Når ble barnet født?', fødselsdato);
    await fyllUtDato('Når var termindato?', dayjs().subtract(20, 'day'));
    await userEvent.click(screen.getByText('Neste'));
};

describe('<Planlegger>', () => {
    it('skal vise navn fra gammel lenke, men fjerne dem fra lenken', async () => {
        await MedGammelLenkeMedNavn.run();

        expect(await screen.findByLabelText('Hva heter mor? (valgfritt)')).toHaveValue('Helga');
        await waitFor(() => {
            const data = new URLSearchParams(screen.getByTestId('gjeldende-lenke').textContent).get('data');
            expect(JSON.parse(decompressFromUrl(data ?? '') ?? '{}')).toEqual({
                HVEM_PLANLEGGER: { type: 'morOgFar' },
            });
        });
    });

    it('skal vise startsiden når lenken til et steg ikke har data', async () => {
        await MedLenkeUtenData.run();

        expect(await screen.findByText('Planleggeren består av to deler:')).toBeInTheDocument();
        expect(
            screen.queryByText('Vi kunne ikke lese planen fra lenken. Du kan lage en ny plan nedenfor.'),
        ).not.toBeInTheDocument();
    });

    it('skal starte ny plan og vise melding når lenken har ugyldige data', async () => {
        await MedUgyldigLenke.run();

        expect(await screen.findByText('Planleggeren består av to deler:')).toBeInTheDocument();
        expect(
            screen.getByText('Vi kunne ikke lese planen fra lenken. Du kan lage en ny plan nedenfor.'),
        ).toBeInTheDocument();

        await userEvent.click(screen.getByText('Start'));

        await waitFor(() => expect(screen.getAllByText('Hvem planlegger?')).toHaveLength(2));

        await userEvent.click(screen.getByText('Forrige'));

        expect(await screen.findByText('Planleggeren består av to deler:')).toBeInTheDocument();
        expect(
            screen.queryByText('Vi kunne ikke lese planen fra lenken. Du kan lage en ny plan nedenfor.'),
        ).not.toBeInTheDocument();
    });

    it('skal gå rett til oppsummering når ingen av foreldrene har rett', async () => {
        await DefaultMockaStønadskvoterOgSatser.run();
        await startPlanenForMorOgFar();
        await fyllUtFødtBarn(dayjs().subtract(20, 'day'));

        await waitFor(() => expect(screen.getAllByText('Barnehageplass')).toHaveLength(2));
        await userEvent.click(screen.getByText('Neste'));

        await waitFor(() => expect(screen.getAllByText('Arbeidssituasjon')).toHaveLength(2));
        expect(screen.getByText('Steg 4 av 9')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Er ufør'));
        await userEvent.click(screen.getByText('Nei'));
        await userEvent.click(screen.getByText('Neste'));

        expect(await screen.findByRole('heading', { name: 'Oppsummering' })).toBeInTheDocument();
        expect(screen.getByText('Ingen av dere har rett til foreldrepenger')).toBeInTheDocument();
        await userEvent.click(await screen.findByText('Tilbake til spørsmålene'));

        await waitFor(() => expect(screen.getAllByText('Arbeidssituasjon')).toHaveLength(2));
        expect(screen.getByText('Steg 4 av 5')).toBeInTheDocument();
    });

    it('skal gå rett til oppsummering når barnet er født for mer enn tre år siden', async () => {
        await DefaultMockaStønadskvoterOgSatser.run();
        await startPlanenForMorOgFar();
        await fyllUtFødtBarn(dayjs().subtract(20, 'year'));

        expect(await screen.findByRole('heading', { name: 'Oppsummering' })).toBeInTheDocument();
        expect(screen.getByText('Ingen av dere har rett til foreldrepenger')).toBeInTheDocument();
        await userEvent.click(await screen.findByText('Tilbake til spørsmålene'));

        await waitFor(() => expect(screen.getAllByText('Barnet')).toHaveLength(2));
        expect(screen.getByText('Steg 2 av 3')).toBeInTheDocument();
    });

    it('skal hoppe over barnehageplass-steget ved adopsjon', async () => {
        await DefaultMockaStønadskvoterOgSatser.run();
        await startPlanenForMorOgFar();

        await userEvent.click(screen.getByText('Adopsjon'));
        await userEvent.click(screen.getByText('Ett'));
        const dato = dayjs().subtract(20, 'day');
        await fyllUtDato('Når tar dere over omsorgen for barnet?', dato);
        await fyllUtDato('Når ble barnet født?', dato);
        await userEvent.click(screen.getByText('Neste'));

        await waitFor(() => expect(screen.getAllByText('Arbeidssituasjon')).toHaveLength(2));
        expect(screen.getByText('Steg 3 av 8')).toBeInTheDocument();
    });

    it('skal ikke vise feilside når bruker går tilbake fra om-barnet etter å ha endret til født uten å fylle inn fødselsdato', async () => {
        await MedValidertKontoKall.run();

        expect(await screen.findByText('Planleggeren består av to deler:')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Start'));

        await waitFor(() => expect(screen.getAllByText('Hvem planlegger?')).toHaveLength(2));
        await userEvent.click(screen.getByText('Mor og far'));
        await userEvent.click(screen.getByText('Neste'));

        await waitFor(() => expect(screen.getAllByText('Barnet')).toHaveLength(2));
        await userEvent.click(screen.getByText('Fødsel'));
        await userEvent.click(screen.getByText('Ett'));
        await userEvent.click(screen.getByText('Nei'));
        const termindato = screen.getByLabelText('Når er termindato?');
        await userEvent.type(termindato, dayjs().add(20, 'week').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(termindato);
        await userEvent.click(screen.getByText('Neste'));

        await waitFor(() => expect(screen.getAllByText('Barnehageplass')).toHaveLength(2));
        await userEvent.click(screen.getByText('Neste'));

        await waitFor(() => expect(screen.getAllByText('Arbeidssituasjon')).toHaveLength(2));
        await userEvent.click(
            screen.getByText(
                'Har jobbet minst 6 av de siste 10 månedene og har tjent 68 275 kr eller mer det siste året',
            ),
        );
        await userEvent.click(screen.getByText('Ja'));
        await userEvent.click(screen.getByText('Forrige'));

        await waitFor(() => expect(screen.getAllByText('Barnehageplass')).toHaveLength(2));
        await userEvent.click(screen.getByText('Forrige'));

        await waitFor(() => expect(screen.getAllByText('Barnet')).toHaveLength(2));
        await userEvent.click(screen.getByText('Ja'));

        await userEvent.click(screen.getByText('Forrige'));

        expect(
            screen.queryByText('Beklager, det ser ut som at noe har gått galt på grunn av en teknisk feil hos Nav'),
        ).not.toBeInTheDocument();
    });
});
