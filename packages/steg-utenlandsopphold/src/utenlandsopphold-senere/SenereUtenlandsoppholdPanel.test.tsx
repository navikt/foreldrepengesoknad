import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import dayjs from 'dayjs';

import { DDMMYYYY_DATE_FORMAT, ISO_DATE_FORMAT } from '@navikt/fp-constants';

import * as stories from './SenereUtenlandsoppholdPanel.stories';

const { Default } = stories;

describe('<SenereUtenlandsoppholdPanel>', () => {
    it('skal vise feilmeldinger når en prøver å gå videre uten å oppgi obligatoriske felter', async () => {
        render(<Default.Component />);

        expect(await screen.findAllByText('Skal bo i utlandet')).toHaveLength(2);
        expect(screen.getByText('Steg 2 av 2')).toBeInTheDocument();

        expect(screen.getByText('Hvilket land skal du bo i?')).toBeInTheDocument();
        expect(screen.getByText('Fra og med')).toBeInTheDocument();
        expect(screen.getByText('Til og med')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();

        expect(screen.getAllByText('Du må oppgi et land du skal oppholde deg i')).toHaveLength(2);
        expect(screen.getAllByText('Du må oppgi en fra og med dato')).toHaveLength(2);

        await userEvent.click(screen.getByText('Legg til flere opphold i utlandet'));

        expect(screen.getByText('Slett dette oppholdet')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.getAllByText('Du må oppgi et land du skal oppholde deg i')).toHaveLength(3);
        expect(screen.getAllByText('Du må oppgi en fra og med dato')).toHaveLength(3);
    });

    it('skal fylle ut to perioder og så gå videre', async () => {
        const saveOnNext = vi.fn();

        const utils = render(<Default.Component saveOnNext={saveOnNext} />);

        expect(await screen.findAllByText('Skal bo i utlandet')).toHaveLength(2);

        await userEvent.selectOptions(utils.getByLabelText('Hvilket land skal du bo i?'), 'CAN');

        const fraOgMed = utils.getByLabelText('Fra og med');
        await userEvent.type(fraOgMed, dayjs().add(1, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fraOgMed);

        const tilOgMed = utils.getByLabelText('Til og med');
        await userEvent.type(tilOgMed, dayjs().add(20, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(tilOgMed);

        await userEvent.click(screen.getByText('Legg til flere opphold i utlandet'));

        await userEvent.selectOptions(utils.getAllByLabelText('Hvilket land skal du bo i?')[1]!, 'ASM');

        const fraOgMedP2 = utils.getAllByLabelText('Fra og med')[1]!;
        await userEvent.type(fraOgMedP2, dayjs().add(22, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fraOgMedP2);

        const tilOgMedP2 = utils.getAllByLabelText('Til og med')[1]!;
        await userEvent.type(tilOgMedP2, dayjs().add(30, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(tilOgMedP2);

        await userEvent.click(screen.getByText('Neste steg'));

        expect(saveOnNext).toHaveBeenCalledTimes(1);
        expect(saveOnNext).toHaveBeenNthCalledWith(1, [
            {
                landkode: 'CAN',
                fom: dayjs().add(1, 'day').format(ISO_DATE_FORMAT),
                tom: dayjs().add(20, 'day').format(ISO_DATE_FORMAT),
            },
            {
                landkode: 'ASM',
                fom: dayjs().add(22, 'day').format(ISO_DATE_FORMAT),
                tom: dayjs().add(30, 'day').format(ISO_DATE_FORMAT),
            },
        ]);
    });

    it('skal fylle ut to perioder og kryssvalidere', async () => {
        const saveOnNext = vi.fn();

        const utils = render(<Default.Component saveOnNext={saveOnNext} />);

        expect(await screen.findAllByText('Skal bo i utlandet')).toHaveLength(2);

        await userEvent.selectOptions(utils.getByLabelText('Hvilket land skal du bo i?'), 'CAN');

        const fraOgMed = utils.getByLabelText('Fra og med');
        await userEvent.type(fraOgMed, dayjs().add(1, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fraOgMed);

        const tilOgMed = utils.getByLabelText('Til og med');
        await userEvent.type(tilOgMed, dayjs().add(20, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(tilOgMed);

        await userEvent.click(screen.getByText('Legg til flere opphold i utlandet'));

        await userEvent.selectOptions(utils.getAllByLabelText('Hvilket land skal du bo i?')[1]!, 'ASM');

        const fraOgMedP2 = utils.getAllByLabelText('Fra og med')[1]!;
        await userEvent.type(fraOgMedP2, dayjs().add(15, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fraOgMedP2);

        const tilOgMedP2 = utils.getAllByLabelText('Til og med')[1]!;
        await userEvent.type(tilOgMedP2, dayjs().add(29, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(tilOgMedP2);

        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Det kan ikke være flere utenlandsopphold i samme periode')).toHaveLength(5);
    });

    it('skal skjule og nullstille til og med når en krysser av at en ikke vet når en kommer tilbake', async () => {
        const saveOnNext = vi.fn();

        const utils = render(<Default.Component saveOnNext={saveOnNext} />);

        expect(await screen.findAllByText('Skal bo i utlandet')).toHaveLength(2);

        await userEvent.selectOptions(utils.getByLabelText('Hvilket land skal du bo i?'), 'CAN');

        const fraOgMed = utils.getByLabelText('Fra og med');
        await userEvent.type(fraOgMed, dayjs().add(1, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fraOgMed);

        const tilOgMed = utils.getByLabelText('Til og med');
        await userEvent.type(tilOgMed, dayjs().add(20, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(tilOgMed);

        await userEvent.click(utils.getByLabelText('Jeg vet ikke når jeg kommer tilbake til Norge'));

        expect(screen.queryByLabelText('Til og med')).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(saveOnNext).toHaveBeenCalledTimes(1);
        expect(saveOnNext).toHaveBeenNthCalledWith(1, [
            {
                landkode: 'CAN',
                fom: dayjs().add(1, 'day').format(ISO_DATE_FORMAT),
                tom: undefined,
            },
        ]);
    });

    it('skal krysse av og skjule til og med når en lagret periode har tom som tom streng', async () => {
        const fom = dayjs().add(1, 'day').format(ISO_DATE_FORMAT);

        render(
            <Default.Component
                senereUtenlandsopphold={[
                    {
                        landkode: 'CAN',
                        fom,
                        tom: '',
                    },
                ]}
            />,
        );

        expect(await screen.findAllByText('Skal bo i utlandet')).toHaveLength(2);

        expect(screen.getByLabelText('Jeg vet ikke når jeg kommer tilbake til Norge')).toBeChecked();
        expect(screen.queryByLabelText('Til og med')).not.toBeInTheDocument();
    });

    it('skal legge til periode og så fjerne den', async () => {
        render(<Default.Component />);

        expect(await screen.findAllByText('Skal bo i utlandet')).toHaveLength(2);

        await userEvent.click(screen.getByText('Legg til flere opphold i utlandet'));

        expect(screen.getAllByText('Hvilket land skal du bo i?')).toHaveLength(2);

        await userEvent.click(screen.getByText('Slett dette oppholdet'));

        expect(screen.getByText('Hvilket land skal du bo i?')).toBeInTheDocument();
    });

    it('skal gi slettknappene ulike navn med land og periode', async () => {
        const fom = dayjs().add(25, 'day').format(DDMMYYYY_DATE_FORMAT);
        const tom = dayjs().add(30, 'day').format(DDMMYYYY_DATE_FORMAT);
        render(<Default.Component />);

        await userEvent.click(await screen.findByText('Legg til flere opphold i utlandet'));
        await userEvent.click(screen.getByText('Legg til flere opphold i utlandet'));

        await userEvent.selectOptions(screen.getAllByLabelText('Hvilket land skal du bo i?')[1]!, 'CAN');
        await userEvent.selectOptions(screen.getAllByLabelText('Hvilket land skal du bo i?')[2]!, 'SWE');

        const fraOgMed = screen.getAllByLabelText('Fra og med')[2]!;
        await userEvent.type(fraOgMed, fom);
        fireEvent.blur(fraOgMed);
        const tilOgMed = screen.getAllByLabelText('Til og med')[2]!;
        await userEvent.type(tilOgMed, tom);
        fireEvent.blur(tilOgMed);

        expect(
            screen.getAllByRole('button', { name: /^Slett dette oppholdet/ }).map((knapp) => knapp.textContent),
        ).toEqual(['Slett dette oppholdet, Canada', `Slett dette oppholdet, Sverige, ${fom} til ${tom}`]);
    });

    it('skal lagre uvalidert data når en går til forrige steg', async () => {
        const saveOnPrevious = vi.fn();
        const goToPreviousStep = vi.fn();

        render(<Default.Component saveOnPrevious={saveOnPrevious} goToPreviousStep={goToPreviousStep} />);

        expect(await screen.findAllByText('Skal bo i utlandet')).toHaveLength(2);

        await userEvent.selectOptions(screen.getByLabelText('Hvilket land skal du bo i?'), 'CAN');

        await userEvent.click(screen.getByText('Forrige steg'));

        expect(saveOnPrevious).toHaveBeenCalledTimes(1);
        expect(saveOnPrevious).toHaveBeenNthCalledWith(1, [
            {
                fom: '',
                landkode: 'CAN',
                tom: '',
            },
        ]);

        expect(goToPreviousStep).toHaveBeenCalledTimes(1);
    });

    it('skal avslutte søknad', async () => {
        const onAvsluttOgSlett = vi.fn();

        render(<Default.Component onFortsettSenere={vi.fn()} onAvsluttOgSlett={onAvsluttOgSlett} />);

        expect(await screen.findAllByText('Skal bo i utlandet')).toHaveLength(2);

        await userEvent.click(screen.getAllByText('Slett søknaden')[0]!);
        await userEvent.click(screen.getAllByText('Slett søknaden')[1]!);

        expect(onAvsluttOgSlett).toHaveBeenCalledTimes(1);
    });

    it('skal gå til et tidligere steg', async () => {
        const onStepChange = vi.fn();

        render(<Default.Component onStepChange={onStepChange} />);

        await userEvent.click(screen.getByText('Utenlandsopphold'));

        expect(onStepChange).toHaveBeenCalledTimes(1);
        expect(onStepChange).toHaveBeenNthCalledWith(1, 'UTENLANDSOPPHOLD_PATH');
    });
});
