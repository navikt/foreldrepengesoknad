import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContextDataType } from 'appData/EsDataContext';
import { Path } from 'appData/paths';
import dayjs from 'dayjs';

import { DDMMYYYY_DATE_FORMAT, ISO_DATE_FORMAT } from '@navikt/fp-constants';

import * as stories from './OmBarnetSteg.stories';

const { VisSideForAdopsjonKvinne, VisSideForAdopsjonMann, VisSideForFodsel } = stories;

const velgSvar = (spørsmål: string, svar: 'Ja' | 'Nei') =>
    userEvent.click(within(screen.getByRole('radiogroup', { name: spørsmål })).getByRole('radio', { name: svar }));

describe('<OmBarnetSteg>', () => {
    it('skal vise side for adopsjon for kvinne', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreOgNaviger = vi.fn();

        const utils = render(
            <VisSideForAdopsjonKvinne.Component
                gåTilNesteSide={gåTilNesteSide}
                mellomlagreOgNaviger={mellomlagreOgNaviger}
            />,
        );
        expect(await screen.findByText('Søknad om engangsstønad')).toBeInTheDocument();

        expect(screen.getAllByText('Barnet')).toHaveLength(2);
        expect(screen.getByText('Steg 2 av 4')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Du må oppgi om du adopterer ektefelles barn')).toHaveLength(2);
        expect(screen.getAllByText('Du må oppgi dato for omsorgsovertakelsen')).toHaveLength(2);
        expect(screen.getAllByText('Du må oppgi antall barn du skal adoptere')).toHaveLength(2);

        await userEvent.click(screen.getByText('Ja'));

        const adopsjonsdato = utils.getByLabelText('Fra hvilken dato adopterer du din ektefelles barn?');
        await userEvent.type(adopsjonsdato, dayjs().format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(adopsjonsdato);

        await userEvent.click(screen.getByText('Ett barn'));

        const fødselsdato = utils.getByLabelText('Fødselsdato');
        await userEvent.type(fødselsdato, dayjs().subtract(10, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fødselsdato);

        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                type: 'adopsjon',
                adopsjonAvEktefellesBarn: true,
                adopsjonsdato: dayjs().format(ISO_DATE_FORMAT),
                antallBarn: 1,
                fødselsdatoer: [dayjs().subtract(10, 'day').format(ISO_DATE_FORMAT)],
            },
            key: ContextDataType.OM_BARNET,
            type: 'update',
        });

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: Path.ADOPSJONSBEKREFTELSE,
            key: ContextDataType.CURRENT_PATH,
            type: 'update',
        });

        expect(mellomlagreOgNaviger).toHaveBeenCalledOnce();
    });

    const fyllUtAdopsjonOgGåVidere = async (adopsjonsdato: dayjs.Dayjs, fødselsdato: dayjs.Dayjs) => {
        const gåTilNesteSide = vi.fn();
        render(<VisSideForAdopsjonKvinne.Component gåTilNesteSide={gåTilNesteSide} mellomlagreOgNaviger={vi.fn()} />);
        expect(await screen.findByText('Søknad om engangsstønad')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Ja'));
        const adopsjonsdatoInput = screen.getByLabelText('Fra hvilken dato adopterer du din ektefelles barn?');
        await userEvent.type(adopsjonsdatoInput, adopsjonsdato.format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(adopsjonsdatoInput);
        await userEvent.click(screen.getByText('Ett barn'));
        const fødselsdatoInput = screen.getByLabelText('Fødselsdato');
        await userEvent.type(fødselsdatoInput, fødselsdato.format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fødselsdatoInput);

        await userEvent.click(screen.getByText('Neste steg'));
        return gåTilNesteSide;
    };

    const under15ÅrFeil = 'Du kan ikke søke om engangsstønad for barn som er 15 år eller eldre når du overtar omsorgen';

    it('skal godta barn som fyller 15 år dagen etter adopsjonsdatoen', async () => {
        const adopsjonsdato = dayjs().subtract(1, 'month');
        const gåTilNesteSide = await fyllUtAdopsjonOgGåVidere(
            adopsjonsdato,
            adopsjonsdato.subtract(15, 'year').add(1, 'day'),
        );

        expect(screen.queryByText(under15ÅrFeil)).not.toBeInTheDocument();
        expect(gåTilNesteSide).toHaveBeenCalledTimes(2);
    });

    it.each([0, 1])(
        'skal avvise barn som har fylt 15 år på adopsjonsdatoen (%i dager etter 15-årsdagen)',
        async (dagerEtter) => {
            const adopsjonsdato = dayjs().subtract(1, 'month');
            const gåTilNesteSide = await fyllUtAdopsjonOgGåVidere(
                adopsjonsdato,
                adopsjonsdato.subtract(15, 'year').subtract(dagerEtter, 'day'),
            );

            expect(screen.getAllByText(under15ÅrFeil)).toHaveLength(2);
            expect(gåTilNesteSide).not.toHaveBeenCalled();
        },
    );

    it('skal avvise fødselsdato etter adopsjonsdatoen', async () => {
        const adopsjonsdato = dayjs().subtract(1, 'month');
        const gåTilNesteSide = await fyllUtAdopsjonOgGåVidere(adopsjonsdato, adopsjonsdato.add(1, 'day'));

        expect(screen.getAllByText('Fødselsdato kan ikke være etter datoen du overtar omsorgen')).toHaveLength(2);
        expect(gåTilNesteSide).not.toHaveBeenCalled();
    });

    it('skal vise side for adopsjon for mann', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreOgNaviger = vi.fn();

        const utils = render(
            <VisSideForAdopsjonMann.Component
                gåTilNesteSide={gåTilNesteSide}
                mellomlagreOgNaviger={mellomlagreOgNaviger}
            />,
        );
        expect(await screen.findByText('Søknad om engangsstønad')).toBeInTheDocument();

        expect(screen.getAllByText('Barnet')).toHaveLength(2);
        expect(screen.getByText('Steg 2 av 4')).toBeInTheDocument();

        await velgSvar('Adopterer du ektefellens barn?', 'Nei');

        const adopsjonsdato = utils.getByLabelText('Når overtar du omsorgen?');
        await userEvent.type(adopsjonsdato, dayjs().format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(adopsjonsdato);

        await userEvent.click(screen.getByText('Ett barn'));

        const fødselsdato = utils.getByLabelText('Fødselsdato');
        await userEvent.type(fødselsdato, dayjs().subtract(10, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fødselsdato);

        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Du må oppgi om du adopterer alene')).toHaveLength(2);

        await velgSvar('Adopterer du alene?', 'Ja');

        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                type: 'adopsjon',
                adopsjonAvEktefellesBarn: false,
                adopsjonsdato: dayjs().format(ISO_DATE_FORMAT),
                antallBarn: 1,
                fødselsdatoer: [dayjs().subtract(10, 'day').format(ISO_DATE_FORMAT)],
                søkerAdopsjonAlene: true,
            },
            key: ContextDataType.OM_BARNET,
            type: 'update',
        });

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: Path.ADOPSJONSBEKREFTELSE,
            key: ContextDataType.CURRENT_PATH,
            type: 'update',
        });

        expect(mellomlagreOgNaviger).toHaveBeenCalledOnce();
    });

    it('skal adoptere tre barn', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreOgNaviger = vi.fn();

        const utils = render(
            <VisSideForAdopsjonKvinne.Component
                gåTilNesteSide={gåTilNesteSide}
                mellomlagreOgNaviger={mellomlagreOgNaviger}
            />,
        );
        expect(await screen.findByText('Søknad om engangsstønad')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Ja'));

        const adopsjonsdato = utils.getByLabelText('Fra hvilken dato adopterer du din ektefelles barn?');
        await userEvent.type(adopsjonsdato, dayjs().format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(adopsjonsdato);

        await userEvent.click(screen.getByText('Tre eller flere barn'));

        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Du må oppgi antall barn du skal overta omsorgen for')).toHaveLength(2);

        await userEvent.selectOptions(utils.getByLabelText('Hvor mange barn overtar du omsorgen for?'), '3');

        const fødselsdatoFørsteBarn = utils.getByLabelText('Når er det første barnet født?');
        await userEvent.type(fødselsdatoFørsteBarn, dayjs().subtract(10, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fødselsdatoFørsteBarn);

        const fødselsdatoAndreBarn = utils.getByLabelText('Når er det andre barnet født?');
        await userEvent.type(fødselsdatoAndreBarn, dayjs().subtract(5, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fødselsdatoAndreBarn);

        const fødselsdatoTredjeBarn = utils.getByLabelText('Når er det tredje barnet født?');
        await userEvent.type(fødselsdatoTredjeBarn, dayjs().subtract(1, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fødselsdatoTredjeBarn);

        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                type: 'adopsjon',
                adopsjonAvEktefellesBarn: true,
                adopsjonsdato: dayjs().format(ISO_DATE_FORMAT),
                antallBarn: 3,
                fødselsdatoer: [
                    dayjs().subtract(10, 'day').format(ISO_DATE_FORMAT),
                    dayjs().subtract(5, 'day').format(ISO_DATE_FORMAT),
                    dayjs().subtract(1, 'day').format(ISO_DATE_FORMAT),
                ],
            },
            key: ContextDataType.OM_BARNET,
            type: 'update',
        });

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: Path.ADOPSJONSBEKREFTELSE,
            key: ContextDataType.CURRENT_PATH,
            type: 'update',
        });

        expect(mellomlagreOgNaviger).toHaveBeenCalledOnce();
    });

    it('skal søke for født barn', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreOgNaviger = vi.fn();

        const utils = render(
            <VisSideForFodsel.Component gåTilNesteSide={gåTilNesteSide} mellomlagreOgNaviger={mellomlagreOgNaviger} />,
        );
        expect(await screen.findByText('Søknad om engangsstønad')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Du må oppgi om barnet er født')).toHaveLength(2);
        expect(screen.getAllByText('Du må oppgi termindato')).toHaveLength(2);
        expect(screen.getAllByText('Du må oppgi hvor mange barn du venter')).toHaveLength(2);

        await userEvent.click(screen.getByText('Ja'));

        const fødselsdato = utils.getByLabelText('Fødselsdato');
        await userEvent.type(fødselsdato, dayjs().format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fødselsdato);

        const termindato = utils.getByLabelText('Termindato');
        await userEvent.type(termindato, dayjs().format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(termindato);

        await userEvent.click(screen.getByText('Ett barn'));

        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenCalledTimes(3);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                type: 'fødsel',
                antallBarn: 1,
                fødselsdato: dayjs().format(ISO_DATE_FORMAT),
                termindato: dayjs().format(ISO_DATE_FORMAT),
            },
            key: ContextDataType.OM_BARNET,
            type: 'update',
        });
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: undefined,
            key: ContextDataType.DOKUMENTASJON,
            type: 'update',
        });

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(3, {
            data: Path.UTENLANDSOPPHOLD,
            key: ContextDataType.CURRENT_PATH,
            type: 'update',
        });

        expect(mellomlagreOgNaviger).toHaveBeenCalledOnce();
    });

    it('skal ikke kreve 22. svangerskapsuke ut fra termindato når barnet er levendefødt før uke 22', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreOgNaviger = vi.fn();

        const utils = render(
            <VisSideForFodsel.Component gåTilNesteSide={gåTilNesteSide} mellomlagreOgNaviger={mellomlagreOgNaviger} />,
        );
        expect(await screen.findByText('Søknad om engangsstønad')).toBeInTheDocument();

        await velgSvar('Er barnet født?', 'Ja');

        const fødselsdato = utils.getByLabelText('Fødselsdato');
        await userEvent.type(fødselsdato, dayjs().format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fødselsdato);

        const termindatoOm19Uker = dayjs().add(19, 'weeks');
        const termindato = utils.getByLabelText('Termindato');
        await userEvent.type(termindato, termindatoOm19Uker.format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(termindato);

        await userEvent.click(screen.getByText('Ett barn'));

        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.queryByText('Du kan tidligst søke når du er i 22. svangerskapsuke')).not.toBeInTheDocument();
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                type: 'fødsel',
                antallBarn: 1,
                fødselsdato: dayjs().format(ISO_DATE_FORMAT),
                termindato: termindatoOm19Uker.format(ISO_DATE_FORMAT),
            },
            key: ContextDataType.OM_BARNET,
            type: 'update',
        });
        expect(mellomlagreOgNaviger).toHaveBeenCalledOnce();
    });

    it('skal blokkere termindato mer enn 6 måneder etter fødselsdato for født barn', async () => {
        const gåTilNesteSide = vi.fn();

        const utils = render(
            <VisSideForFodsel.Component gåTilNesteSide={gåTilNesteSide} mellomlagreOgNaviger={vi.fn()} />,
        );
        expect(await screen.findByText('Søknad om engangsstønad')).toBeInTheDocument();

        await velgSvar('Er barnet født?', 'Ja');

        const fødselsdato = utils.getByLabelText('Fødselsdato');
        await userEvent.type(fødselsdato, dayjs().format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fødselsdato);

        const termindato = utils.getByLabelText('Termindato');
        await userEvent.type(termindato, dayjs().add(6, 'months').add(1, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(termindato);

        await userEvent.click(screen.getByText('Ett barn'));

        await userEvent.click(screen.getByText('Neste steg'));

        expect(
            await screen.findAllByText('Termindatoen kan ikke være senere enn 6 måneder etter fødselsdatoen'),
        ).toHaveLength(2);
        expect(gåTilNesteSide).not.toHaveBeenCalled();
    });

    it('skal blokkere søknad for ufødt barn før 22. svangerskapsuke', async () => {
        const gåTilNesteSide = vi.fn();

        const utils = render(
            <VisSideForFodsel.Component gåTilNesteSide={gåTilNesteSide} mellomlagreOgNaviger={vi.fn()} />,
        );
        expect(await screen.findByText('Søknad om engangsstønad')).toBeInTheDocument();

        await velgSvar('Er barnet født?', 'Nei');

        const termindato = utils.getByLabelText('Termindato');
        await userEvent.type(termindato, dayjs().add(19, 'weeks').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(termindato);

        await userEvent.click(screen.getByText('Ett barn'));

        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findAllByText('Du kan tidligst søke når du er i 22. svangerskapsuke')).toHaveLength(2);
        expect(gåTilNesteSide).not.toHaveBeenCalled();
    });

    it('skal vise advarsel, men ikke blokkere søknaden, når fødselsdato er mer enn 6 måneder tilbake', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreOgNaviger = vi.fn();

        const utils = render(
            <VisSideForFodsel.Component gåTilNesteSide={gåTilNesteSide} mellomlagreOgNaviger={mellomlagreOgNaviger} />,
        );
        expect(await screen.findByText('Søknad om engangsstønad')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Ja'));

        const fødselsdatoForSjuMånederSiden = dayjs().subtract(7, 'month');

        const fødselsdato = utils.getByLabelText('Fødselsdato');
        await userEvent.type(fødselsdato, fødselsdatoForSjuMånederSiden.format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fødselsdato);

        expect(
            await screen.findByText(
                'Du har oppgitt en fødselsdato som er mer enn seks måneder tilbake i tid. Er datoen riktig? Søknader om engangsstønad som leveres mer enn seks måneder etter fødselen kan bli avslått.',
            ),
        ).toBeInTheDocument();

        const termindato = utils.getByLabelText('Termindato');
        await userEvent.type(termindato, fødselsdatoForSjuMånederSiden.format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(termindato);

        await userEvent.click(screen.getByText('Ett barn'));

        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                type: 'fødsel',
                antallBarn: 1,
                fødselsdato: fødselsdatoForSjuMånederSiden.format(ISO_DATE_FORMAT),
                termindato: fødselsdatoForSjuMånederSiden.format(ISO_DATE_FORMAT),
            },
            key: ContextDataType.OM_BARNET,
            type: 'update',
        });

        expect(mellomlagreOgNaviger).toHaveBeenCalledOnce();
    });

    it('skal blokkere innsending når fødselsdato er tidligere enn 01.01.2020', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreOgNaviger = vi.fn();

        const utils = render(
            <VisSideForFodsel.Component gåTilNesteSide={gåTilNesteSide} mellomlagreOgNaviger={mellomlagreOgNaviger} />,
        );
        expect(await screen.findByText('Søknad om engangsstønad')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Ja'));

        const fødselsdato = utils.getByLabelText('Fødselsdato');
        await userEvent.type(fødselsdato, '31.12.2019');
        fireEvent.blur(fødselsdato);

        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findAllByText('Fødselsdato kan ikke være tidligere enn 01.01.2020')).toHaveLength(2);
        expect(gåTilNesteSide).not.toHaveBeenCalled();
    });

    it('skal søke for ufødt barn', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreOgNaviger = vi.fn();

        const utils = render(
            <VisSideForFodsel.Component gåTilNesteSide={gåTilNesteSide} mellomlagreOgNaviger={mellomlagreOgNaviger} />,
        );
        expect(await screen.findByText('Søknad om engangsstønad')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Nei'));

        const termindato = utils.getByLabelText('Termindato');
        await userEvent.type(termindato, dayjs().format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(termindato);

        expect(screen.getAllByLabelText('Hvor mange barn venter du?')[0]).toBeInTheDocument();
        await userEvent.click(screen.getByText('Tre eller flere barn'));

        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.getByText('Du må rette opp i følgende feil:')).toBeInTheDocument();
        expect(screen.getAllByText('Du må oppgi hvor mange barn du venter')).toHaveLength(2);

        await userEvent.selectOptions(utils.getAllByLabelText('Hvor mange barn venter du?')[1]!, '3');

        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenCalledTimes(2);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                type: 'termin',
                antallBarn: 3,
                termindato: dayjs().format(ISO_DATE_FORMAT),
            },
            key: ContextDataType.OM_BARNET,
            type: 'update',
        });

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: Path.TERMINBEKREFTELSE,
            key: ContextDataType.CURRENT_PATH,
            type: 'update',
        });

        expect(mellomlagreOgNaviger).toHaveBeenCalledOnce();
    });

    it('skal nullstille dokumentasjonen når barnetypen endres fra adopsjon til termin', async () => {
        const gåTilNesteSide = vi.fn();

        const utils = render(
            <VisSideForFodsel.Component
                omBarnet={{
                    type: 'adopsjon',
                    antallBarn: 1,
                    adopsjonAvEktefellesBarn: true,
                    adopsjonsdato: '2026-10-01',
                    fødselsdatoer: ['2026-01-01'],
                }}
                dokumentasjon={{ vedlegg: [] }}
                gåTilNesteSide={gåTilNesteSide}
                mellomlagreOgNaviger={vi.fn()}
            />,
        );
        expect(await screen.findByText('Søknad om engangsstønad')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Nei'));
        const termindato = utils.getByLabelText('Termindato');
        await userEvent.type(termindato, dayjs().format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(termindato);
        await userEvent.click(screen.getByText('Ett barn'));

        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenCalledWith({
            data: undefined,
            key: ContextDataType.DOKUMENTASJON,
            type: 'update',
        });
    });

    it('skal nullstille dokumentasjonen når barnetypen endres og bruker går tilbake', async () => {
        const gåTilNesteSide = vi.fn();

        render(
            <VisSideForFodsel.Component
                omBarnet={{ type: 'termin', antallBarn: 1, termindato: dayjs().format(ISO_DATE_FORMAT) }}
                dokumentasjon={{ terminbekreftelsedato: dayjs().format(ISO_DATE_FORMAT), vedlegg: [] }}
                gåTilNesteSide={gåTilNesteSide}
                mellomlagreOgNaviger={vi.fn()}
            />,
        );
        expect(await screen.findByText('Søknad om engangsstønad')).toBeInTheDocument();

        await velgSvar('Er barnet født?', 'Ja');
        await userEvent.click(screen.getByText('Forrige steg'));

        expect(gåTilNesteSide).toHaveBeenCalledWith(
            expect.objectContaining({
                key: ContextDataType.OM_BARNET,
                data: expect.objectContaining({ type: 'fødsel' }),
            }),
        );
        expect(gåTilNesteSide).toHaveBeenCalledWith({
            data: undefined,
            key: ContextDataType.DOKUMENTASJON,
            type: 'update',
        });
    });

    it('skal beholde dokumentasjonen når barnetypen er uendret', async () => {
        const gåTilNesteSide = vi.fn();

        render(
            <VisSideForFodsel.Component
                omBarnet={{ type: 'termin', antallBarn: 1, termindato: dayjs().format(ISO_DATE_FORMAT) }}
                dokumentasjon={{ terminbekreftelsedato: dayjs().format(ISO_DATE_FORMAT), vedlegg: [] }}
                gåTilNesteSide={gåTilNesteSide}
                mellomlagreOgNaviger={vi.fn()}
            />,
        );
        expect(await screen.findByText('Søknad om engangsstønad')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenCalledTimes(2);
        expect(gåTilNesteSide).not.toHaveBeenCalledWith(
            expect.objectContaining({ key: ContextDataType.DOKUMENTASJON }),
        );
    });
});
