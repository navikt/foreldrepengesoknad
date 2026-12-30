import { act, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContextDataType } from 'appData/FpDataContext';
import { SøknadRoutes } from 'appData/routes';
import dayjs from 'dayjs';

import { AttachmentType, BarnType, DDMMYYYY_DATE_FORMAT, ISO_DATE_FORMAT, Skjemanummer } from '@navikt/fp-constants';
import { Attachment, FødtBarn } from '@navikt/fp-types';

import * as stories from './OmBarnetSteg.stories';

vi.mock('utils/hooks/useSaveLoadedRoute', () => {
    return { default: vi.fn() };
});

const TERMINBEKREFTELSE_VEDLEGG = {
    id: '1',
    file: new File(['abc'], 'termin.pdf'),
    filename: 'termin.pdf',
    filesize: 5,
    innsendingsType: 'LASTET_OPP',
    pending: false,
    skjemanummer: Skjemanummer.TERMINBEKREFTELSE,
    type: AttachmentType.TERMINBEKREFTELSE,
    uploaded: true,
    uuid: 'uuid-termin',
} satisfies Attachment;

const {
    MorFødsel,
    ForAdopsjon,
    AdopsjonFraPlanleggeren,
    FarFødsel,
    MedmorFødsel,
    RegistrertBarnFødselFar,
    RegistrertBarnFødselMor,
    RegistrertBarnTrillingerDerEnErDød,
    FarFødselMorHarVedtak,
    RegistrertBarnMedTermindatoFraTidligereSøknad,
} = stories;

describe('<OmBarnetSteg>', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('skal ha født ett barn', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        await act(() =>
            MorFødsel.run({ args: { ...MorFødsel.composed.args, gåTilNesteSide, mellomlagreSøknadOgNaviger } }),
        );

        expect(await screen.findByText('Er barnet født?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Ja'));

        expect(screen.getByText('Hvor mange barn har du fått?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ett barn'));

        const barnFødtInput = screen.getByLabelText('Når ble barnet født?');
        await userEvent.type(barnFødtInput, dayjs().format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        const termindatoInput = screen.getByLabelText('Hva var termindatoen?');
        await userEvent.type(termindatoInput, dayjs().subtract(10, 'days').format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

        expect(gåTilNesteSide).toHaveBeenCalledTimes(2);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                antallBarn: 1,
                type: 'født',
                fødselsdatoer: [dayjs().format(ISO_DATE_FORMAT)],
                termindato: dayjs().subtract(10, 'days').format(ISO_DATE_FORMAT),
            },
            key: ContextDataType.OM_BARNET,
            type: 'update',
        });
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: SøknadRoutes.UTENLANDSOPPHOLD,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it('skal vise informasjon om forlenget periode når barnet er født før uke 33', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        vi.setSystemTime(new Date('2024-01-01'));

        await act(() =>
            MorFødsel.run({ args: { ...MorFødsel.composed.args, gåTilNesteSide, mellomlagreSøknadOgNaviger } }),
        );

        await userEvent.click(await screen.findByText('Ja'));
        await userEvent.click(screen.getByText('Ett barn'));

        const fødselsdato = dayjs();
        const termindato = fødselsdato.add(60, 'days');

        const barnFødtInput = screen.getByLabelText('Når ble barnet født?');
        await userEvent.type(barnFødtInput, fødselsdato.format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        expect(
            screen.queryByText('Perioden med foreldrepenger forlenges siden barnet er født før uke 33'),
        ).not.toBeInTheDocument();

        const termindatoInput = screen.getByLabelText('Hva var termindatoen?');
        await userEvent.type(termindatoInput, termindato.format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        expect(
            screen.getByText('Perioden med foreldrepenger forlenges siden barnet er født før uke 33'),
        ).toBeInTheDocument();

        const forventetTekst =
            'Perioden utvides med antall dager barnet er født før termindato, slik at permisjonen varer like ' +
            'lenge som om barnet var født på termin. For deg blir det lagt til 8 uker og 4 dager.';
        expect(screen.getByText(forventetTekst)).toBeInTheDocument();

        expect(screen.getByText('Du må ha opptjent rett til foreldrepenger dagen før fødsel')).toBeInTheDocument();
    });

    it('skal ha født flere barn', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        await act(() =>
            MorFødsel.run({ args: { ...MorFødsel.composed.args, gåTilNesteSide, mellomlagreSøknadOgNaviger } }),
        );

        expect(await screen.findByText('Er barnet født?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ja'));

        expect(screen.getByText('Hvor mange barn har du fått?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Flere barn'));

        await userEvent.selectOptions(screen.getByLabelText('Antall barn'), '4');

        const barnFødtInput = screen.getByLabelText('Når ble det eldste barnet født?');
        await userEvent.type(barnFødtInput, dayjs().format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        const termindatoInput = screen.getByLabelText('Hva var termindatoen?');
        await userEvent.type(termindatoInput, dayjs().subtract(10, 'days').format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

        expect(gåTilNesteSide).toHaveBeenCalledTimes(2);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                antallBarn: 4,
                type: 'født',
                fødselsdatoer: [dayjs().format(ISO_DATE_FORMAT)],
                termindato: dayjs().subtract(10, 'days').format(ISO_DATE_FORMAT),
            },
            key: ContextDataType.OM_BARNET,
            type: 'update',
        });
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: SøknadRoutes.UTENLANDSOPPHOLD,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it('skal kreve at antall barn velges i nedtrekksliste når en har valgt flere enn to barn', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        await act(() =>
            MorFødsel.run({ args: { ...MorFødsel.composed.args, gåTilNesteSide, mellomlagreSøknadOgNaviger } }),
        );

        expect(await screen.findByText('Er barnet født?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ja'));

        expect(screen.getByText('Hvor mange barn har du fått?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Flere barn'));

        const barnFødtInput = screen.getByLabelText('Når ble det eldste barnet født?');
        await userEvent.type(barnFødtInput, dayjs().format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        const termindatoInput = screen.getByLabelText('Hva var termindatoen?');
        await userEvent.type(termindatoInput, dayjs().subtract(10, 'days').format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        // Sender uten å velge eksakt antall i nedtrekkslista
        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findAllByText('Du må oppgi antall barn')).not.toHaveLength(0);
        // Søknaden skal ikke lagre om-barnet-data eller navigere videre
        expect(gåTilNesteSide).not.toHaveBeenCalled();
    });

    it('skal kreve at antall barn velges i nedtrekksliste ved flere enn to barn for adopsjon', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        await act(() =>
            ForAdopsjon.run({ args: { ...ForAdopsjon.composed.args, gåTilNesteSide, mellomlagreSøknadOgNaviger } }),
        );

        expect(await screen.findByText('Gjelder søknaden din stebarnsadopsjon?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ja'));

        const stebarnsadopsjonInput = screen.getByLabelText('Oppgi datoen for stebarnsadopsjon');
        await userEvent.type(stebarnsadopsjonInput, dayjs().format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        expect(screen.getByText('Hvor mange barn skal du adoptere?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Flere barn'));

        // Sender uten å velge eksakt antall i nedtrekkslista
        await userEvent.click(screen.getByText('Neste steg'));

        expect(await screen.findAllByText('Du må oppgi antall barn')).not.toHaveLength(0);
        // Søknaden skal ikke navigere videre
        expect(gåTilNesteSide).not.toHaveBeenCalled();
    });

    it('skal lagre route når en går til forrige steg som er søkersituasjon', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        await act(() =>
            MorFødsel.run({ args: { ...MorFødsel.composed.args, gåTilNesteSide, mellomlagreSøknadOgNaviger } }),
        );

        expect(await screen.findByText('Er barnet født?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Forrige steg'));

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

        expect(gåTilNesteSide).toHaveBeenCalledTimes(1);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: SøknadRoutes.SØKERSITUASJON,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it('skal ikke ha født barn ennå', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();
        await act(() =>
            MorFødsel.run({ args: { ...MorFødsel.composed.args, gåTilNesteSide, mellomlagreSøknadOgNaviger } }),
        );

        expect(await screen.findByText('Er barnet født?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Nei'));

        expect(screen.getByText('Hvor mange barn venter du?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ett barn'));

        const termindatoInput = screen.getByLabelText('Når er termindatoen?');
        await userEvent.type(termindatoInput, dayjs().format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        const termindatoDatertInput = screen.getByLabelText('Når er terminbekreftelsen datert?');
        await userEvent.type(termindatoDatertInput, dayjs().subtract(10, 'days').format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

        expect(gåTilNesteSide).toHaveBeenCalledTimes(2);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                antallBarn: 1,
                type: 'ufødt',
                termindato: dayjs().format(ISO_DATE_FORMAT),
                terminbekreftelsedato: dayjs().subtract(10, 'days').format(ISO_DATE_FORMAT),
            },
            key: ContextDataType.OM_BARNET,
            type: 'update',
        });
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: SøknadRoutes.UTENLANDSOPPHOLD,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it('skal godta dagens dato som terminbekreftelsesdato', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();
        await act(() =>
            MorFødsel.run({ args: { ...MorFødsel.composed.args, gåTilNesteSide, mellomlagreSøknadOgNaviger } }),
        );

        expect(await screen.findByText('Er barnet født?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Nei'));

        await userEvent.click(screen.getByText('Ett barn'));

        const today = dayjs();
        const termindatoInput = screen.getByLabelText('Når er termindatoen?');
        await userEvent.type(termindatoInput, today.format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        const termindatoDatertInput = screen.getByLabelText('Når er terminbekreftelsen datert?');
        await userEvent.type(termindatoDatertInput, today.format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.queryByText('Dato på terminbekreftelse kan ikke være frem i tid')).not.toBeInTheDocument();
        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);
        expect(gåTilNesteSide).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({
                    terminbekreftelsedato: today.format(ISO_DATE_FORMAT),
                }),
            }),
        );
    });

    it('skal avvise morgondagens dato som terminbekreftelsesdato', async () => {
        await act(() => MorFødsel.run());

        expect(await screen.findByText('Er barnet født?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Nei'));

        await userEvent.click(screen.getByText('Ett barn'));

        const termindatoInput = screen.getByLabelText('Når er termindatoen?');
        await userEvent.type(termindatoInput, dayjs().format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        const termindatoDatertInput = screen.getByLabelText('Når er terminbekreftelsen datert?');
        await userEvent.type(termindatoDatertInput, dayjs().add(1, 'day').format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.getAllByText('Dato på terminbekreftelse kan ikke være frem i tid').length).toBeGreaterThan(0);
    });

    it('skal beholde uttaksplanen og fjerne forhåndsutfyllingen når adopsjonen fra planleggeren er uendret', async () => {
        const gåTilNesteSide = vi.fn();

        await act(() =>
            AdopsjonFraPlanleggeren.run({ args: { ...AdopsjonFraPlanleggeren.composed.args, gåTilNesteSide } }),
        );

        expect(await screen.findByDisplayValue('05.05.2026')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ja'));
        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenCalledTimes(3);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                antallBarn: 1,
                type: 'adoptertStebarn',
                adopsjonsdato: '2026-05-05',
                fødselsdatoer: ['2024-01-10'],
            },
            key: ContextDataType.OM_BARNET,
            type: 'update',
        });
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: undefined,
            key: ContextDataType.ADOPSJON_FRA_PLANLEGGER,
            type: 'update',
        });
        expect(gåTilNesteSide).not.toHaveBeenCalledWith(expect.objectContaining({ key: ContextDataType.UTTAKSPLAN }));
    });

    it('skal nullstille uttaksplanen når adopsjonsdatoen fra planleggeren endres', async () => {
        const gåTilNesteSide = vi.fn();

        await act(() =>
            AdopsjonFraPlanleggeren.run({ args: { ...AdopsjonFraPlanleggeren.composed.args, gåTilNesteSide } }),
        );

        const adopsjonsdato = await screen.findByDisplayValue('05.05.2026');
        await userEvent.click(screen.getByText('Ja'));
        await userEvent.clear(adopsjonsdato);
        await userEvent.type(adopsjonsdato, '06.05.2026');
        await userEvent.tab();
        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenCalledWith({
            data: undefined,
            key: ContextDataType.UTTAKSPLAN,
            type: 'update',
        });
        expect(gåTilNesteSide).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({ adopsjonsdato: '2026-05-06' }),
                key: ContextDataType.OM_BARNET,
            }),
        );
    });

    it('skal nullstille uttaksplanen og barnevedlegg når ufødt barn endres til født på termindato', async () => {
        const gåTilNesteSide = vi.fn();
        const termindato = dayjs().subtract(5, 'days');

        await act(() =>
            MorFødsel.run({
                args: {
                    ...MorFødsel.composed.args,
                    gåTilNesteSide,
                    barn: { type: BarnType.UFØDT, antallBarn: 1, termindato: termindato.format(ISO_DATE_FORMAT) },
                    vedlegg: { [Skjemanummer.TERMINBEKREFTELSE]: [TERMINBEKREFTELSE_VEDLEGG] },
                },
            }),
        );

        expect(await screen.findByText('Er barnet født?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ja'));
        await userEvent.click(screen.getByText('Ett barn'));

        await userEvent.type(screen.getByLabelText('Når ble barnet født?'), termindato.format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();
        const termindatoInput = screen.getByLabelText('Hva var termindatoen?');
        await userEvent.clear(termindatoInput);
        await userEvent.type(termindatoInput, termindato.format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenCalledWith({
            data: undefined,
            key: ContextDataType.UTTAKSPLAN,
            type: 'update',
        });
        expect(gåTilNesteSide).toHaveBeenCalledWith({
            data: expect.objectContaining({
                [Skjemanummer.TERMINBEKREFTELSE]: [],
                [Skjemanummer.OMSORGSOVERTAKELSE]: [],
                [Skjemanummer.DOK_AV_ALENEOMSORG]: [],
            }),
            key: ContextDataType.VEDLEGG,
            type: 'update',
        });
        expect(gåTilNesteSide).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({ type: 'født' }),
                key: ContextDataType.OM_BARNET,
            }),
        );
    });

    it('skal beholde uttaksplanen og vedleggene når barnet er uendret', async () => {
        const gåTilNesteSide = vi.fn();
        const termindato = dayjs().add(20, 'days').format(ISO_DATE_FORMAT);

        await act(() =>
            MorFødsel.run({
                args: {
                    ...MorFødsel.composed.args,
                    gåTilNesteSide,
                    barn: {
                        type: BarnType.UFØDT,
                        antallBarn: 1,
                        termindato,
                        terminbekreftelsedato: dayjs().subtract(10, 'days').format(ISO_DATE_FORMAT),
                    },
                    vedlegg: { [Skjemanummer.TERMINBEKREFTELSE]: [TERMINBEKREFTELSE_VEDLEGG] },
                },
            }),
        );

        expect(await screen.findByText('Er barnet født?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenCalledWith(
            expect.objectContaining({ data: expect.objectContaining({ termindato }), key: ContextDataType.OM_BARNET }),
        );
        expect(gåTilNesteSide).not.toHaveBeenCalledWith(expect.objectContaining({ key: ContextDataType.UTTAKSPLAN }));
        expect(gåTilNesteSide).not.toHaveBeenCalledWith(expect.objectContaining({ key: ContextDataType.VEDLEGG }));
    });

    it('skal beholde uttaksplanen når stebarnsadopsjon endres til annen adopsjon med samme datoer', async () => {
        const gåTilNesteSide = vi.fn();
        const adopsjonsdato = dayjs().subtract(5, 'days');
        const fødselsdato = dayjs().subtract(1, 'year').format(ISO_DATE_FORMAT);

        await act(() =>
            ForAdopsjon.run({
                args: {
                    ...ForAdopsjon.composed.args,
                    gåTilNesteSide,
                    barn: {
                        type: BarnType.ADOPTERT_STEBARN,
                        antallBarn: 1,
                        adopsjonsdato: adopsjonsdato.format(ISO_DATE_FORMAT),
                        fødselsdatoer: [fødselsdato],
                    },
                },
            }),
        );

        expect(await screen.findByText('Gjelder søknaden din stebarnsadopsjon?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Nei'));

        const overtaOmsorgDatoInput = screen.getByLabelText('Når overtar du omsorgen?');
        await userEvent.clear(overtaOmsorgDatoInput);
        await userEvent.type(overtaOmsorgDatoInput, adopsjonsdato.format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenCalledWith(
            expect.objectContaining({
                data: expect.objectContaining({ type: BarnType.ADOPTERT_ANNET_BARN }),
                key: ContextDataType.OM_BARNET,
            }),
        );
        expect(gåTilNesteSide).not.toHaveBeenCalledWith(expect.objectContaining({ key: ContextDataType.UTTAKSPLAN }));
    });

    it('skal søke stebarnsadopsjon for ett barn', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        await act(() =>
            ForAdopsjon.run({ args: { ...ForAdopsjon.composed.args, gåTilNesteSide, mellomlagreSøknadOgNaviger } }),
        );

        expect(await screen.findByText('Gjelder søknaden din stebarnsadopsjon?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ja'));

        const stebarnsadopsjonInput = screen.getByLabelText('Oppgi datoen for stebarnsadopsjon');
        await userEvent.type(stebarnsadopsjonInput, dayjs().format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        expect(screen.getByText('Hvor mange barn skal du adoptere?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ett barn'));

        const barnetFødtInput = screen.getByLabelText('Når ble barnet født?');
        await userEvent.type(barnetFødtInput, dayjs().subtract(10, 'days').format('DD.MM.YYYY'));
        await userEvent.tab();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

        expect(gåTilNesteSide).toHaveBeenCalledTimes(2);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                antallBarn: 1,
                type: 'adoptertStebarn',
                adopsjonsdato: dayjs().format(ISO_DATE_FORMAT),
                fødselsdatoer: [dayjs().subtract(10, 'days').format(ISO_DATE_FORMAT)],
            },
            key: ContextDataType.OM_BARNET,
            type: 'update',
        });
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: SøknadRoutes.UTENLANDSOPPHOLD,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it.each([
        [dayjs().subtract(15, 'year').add(1, 'day'), false],
        [dayjs().subtract(15, 'year'), true],
        [dayjs().subtract(15, 'year').subtract(1, 'day'), true],
    ])('skal bare godta adopsjon av barn under 15 år på adopsjonsdatoen (%#)', async (fødselsdato, skalAvvises) => {
        const gåTilNesteSide = vi.fn();

        await act(() => ForAdopsjon.run({ args: { ...ForAdopsjon.composed.args, gåTilNesteSide } }));

        await userEvent.click(await screen.findByText('Ja'));
        await userEvent.type(
            screen.getByLabelText('Oppgi datoen for stebarnsadopsjon'),
            dayjs().format(DDMMYYYY_DATE_FORMAT),
        );
        await userEvent.tab();
        await userEvent.click(screen.getByText('Ett barn'));
        await userEvent.type(screen.getByLabelText('Når ble barnet født?'), fødselsdato.format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        await userEvent.click(screen.getByText('Neste steg'));

        const feilmelding = 'Du kan ikke søke om foreldrepenger for barn som er 15 år eller eldre';
        expect(screen.queryAllByText(feilmelding).length > 0).toBe(skalAvvises);
        expect(gåTilNesteSide).toHaveBeenCalledTimes(skalAvvises ? 0 : 2);
    });

    it('skal søke stebarnsadopsjon for flere barn', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        await act(() =>
            ForAdopsjon.run({ args: { ...ForAdopsjon.composed.args, gåTilNesteSide, mellomlagreSøknadOgNaviger } }),
        );

        expect(await screen.findByText('Gjelder søknaden din stebarnsadopsjon?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ja'));

        const stebarnsadopsjonInput = screen.getByLabelText('Oppgi datoen for stebarnsadopsjon');
        await userEvent.type(stebarnsadopsjonInput, dayjs().format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        expect(screen.getByText('Hvor mange barn skal du adoptere?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Flere barn'));

        await userEvent.selectOptions(screen.getByLabelText('Antall barn'), '4');

        const barn1FødtInput = screen.getByLabelText('Når er det første barnet født?');
        await userEvent.type(barn1FødtInput, dayjs().subtract(10, 'days').format('DD.MM.YYYY'));
        await userEvent.tab();

        const barn2FødtInput = screen.getByLabelText('Når er det andre barnet født?');
        await userEvent.type(barn2FødtInput, dayjs().subtract(15, 'days').format('DD.MM.YYYY'));
        await userEvent.tab();

        const barn3FødtInput = screen.getByLabelText('Når er det tredje barnet født?');
        await userEvent.type(barn3FødtInput, dayjs().subtract(20, 'days').format('DD.MM.YYYY'));
        await userEvent.tab();

        const barn4FødtInput = screen.getByLabelText('Når er det fjerde barnet født?');
        await userEvent.type(barn4FødtInput, dayjs().subtract(25, 'days').format('DD.MM.YYYY'));
        await userEvent.tab();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

        expect(gåTilNesteSide).toHaveBeenCalledTimes(2);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                antallBarn: 4,
                type: 'adoptertStebarn',
                adopsjonsdato: dayjs().format(ISO_DATE_FORMAT),
                fødselsdatoer: [
                    dayjs().subtract(10, 'days').format(ISO_DATE_FORMAT),
                    dayjs().subtract(15, 'days').format(ISO_DATE_FORMAT),
                    dayjs().subtract(20, 'days').format(ISO_DATE_FORMAT),
                    dayjs().subtract(25, 'days').format(ISO_DATE_FORMAT),
                ],
            },
            key: ContextDataType.OM_BARNET,
            type: 'update',
        });
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: SøknadRoutes.UTENLANDSOPPHOLD,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it('skal søke adopsjon men ikke stebarnsadopsjon for ett barn', async () => {
        const gåTilNesteSide = vi.fn();

        await act(() => ForAdopsjon.run({ args: { ...ForAdopsjon.composed.args, gåTilNesteSide } }));

        expect(await screen.findByText('Gjelder søknaden din stebarnsadopsjon?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Nei'));

        await userEvent.type(screen.getByLabelText('Når overtar du omsorgen?'), dayjs().format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        expect(screen.getByText('Hvor mange barn skal du adoptere?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ett barn'));

        await userEvent.type(
            screen.getByLabelText('Når ble barnet født?'),
            dayjs().subtract(1, 'year').format(DDMMYYYY_DATE_FORMAT),
        );
        await userEvent.tab();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: expect.objectContaining({
                type: BarnType.ADOPTERT_ANNET_BARN,
                antallBarn: 1,
                adopsjonsdato: dayjs().format(ISO_DATE_FORMAT),
                fødselsdatoer: [dayjs().subtract(1, 'year').format(ISO_DATE_FORMAT)],
            }),
            key: ContextDataType.OM_BARNET,
            type: 'update',
        });
    });

    it('Far kan ikke søke på termin hvis WLB regler ikke gjelder', async () => {
        const mockTodayDate = new Date('2022-08-01');
        vi.setSystemTime(mockTodayDate);

        await act(() => FarFødsel.run());

        expect(await screen.findByText('Er barnet født?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Nei'));

        expect(screen.getByText('Hvor mange barn venter dere?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ett barn'));

        const termindatoInput = screen.getByLabelText('Når er termindatoen?');
        await userEvent.type(termindatoInput, dayjs('2022-08-01').format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        expect(
            screen.getByText(
                'Du kan søke om foreldrepenger tidligst i 22. svangerskapsuke. Du er dessverre for tidlig ute, og får ikke søkt før senere.',
                {
                    exact: false,
                },
            ),
        ).toBeInTheDocument();
    });

    it('Medmor kan ikke søke på termin hvis WLB regler ikke gjelder', async () => {
        const mockTodayDate = new Date('2022-08-01');
        vi.setSystemTime(mockTodayDate);

        await act(() => MedmorFødsel.run());

        expect(await screen.findByText('Er barnet født?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Nei'));

        expect(screen.getByText('Hvor mange barn venter dere?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ett barn'));

        const termindatoInput = screen.getByLabelText('Når er termindatoen?');
        await userEvent.type(termindatoInput, dayjs('2022-08-01').format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        expect(
            screen.getByText(
                'Du kan søke om foreldrepenger tidligst i 22. svangerskapsuke. Du er dessverre for tidlig ute, og får ikke søkt før senere.',
                {
                    exact: false,
                },
            ),
        ).toBeInTheDocument();
    });

    it('Far skal ikke få for-tidlig-varsel før hele termindatoen er tastet inn', async () => {
        await act(() => FarFødsel.run());

        expect(await screen.findByText('Er barnet født?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Nei'));
        await userEvent.click(screen.getByText('Ett barn'));

        await userEvent.type(screen.getByLabelText('Når er termindatoen?'), '1');

        expect(screen.queryByText('Du er for tidlig ute')).not.toBeInTheDocument();
    });

    it('Far kan søke på termin hvis WLB regler gjelder', async () => {
        const mockTodayDate = new Date('2022-08-02');
        vi.setSystemTime(mockTodayDate);

        const gåTilNesteSide = vi.fn();
        await act(() => FarFødsel.run({ args: { ...FarFødsel.composed.args, gåTilNesteSide } }));

        expect(await screen.findByText('Er barnet født?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Nei'));

        expect(screen.getByText('Hvor mange barn venter dere?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ett barn'));

        const termindatoInput = screen.getByLabelText('Når er termindatoen?');
        await userEvent.type(termindatoInput, dayjs('2022-08-02').format('DD.MM.YYYY'));
        await userEvent.tab();

        expect(screen.queryByText('Du er for tidlig ute')).not.toBeInTheDocument();

        const termindatoDatertInput = screen.getByLabelText('Når er terminbekreftelsen datert?');
        await userEvent.type(termindatoDatertInput, dayjs().format('DD.MM.YYYY'));
        await userEvent.tab();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenLastCalledWith({
            data: SøknadRoutes.UTENLANDSOPPHOLD,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it('Medmor kan søke på termin hvis WLB regler gjelder', async () => {
        const mockTodayDate = new Date('2022-08-02');
        vi.setSystemTime(mockTodayDate);

        const gåTilNesteSide = vi.fn();
        await act(() => MedmorFødsel.run({ args: { ...MedmorFødsel.composed.args, gåTilNesteSide } }));

        expect(await screen.findByText('Er barnet født?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Nei'));

        expect(screen.getByText('Hvor mange barn venter dere?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ett barn'));

        const termindatoInput = screen.getByLabelText('Når er termindatoen?');
        await userEvent.type(termindatoInput, dayjs('2022-08-02').format('DD.MM.YYYY'));
        await userEvent.tab();

        expect(screen.queryByText('Du er for tidlig ute')).not.toBeInTheDocument();

        const termindatoDatertInput = screen.getByLabelText('Når er terminbekreftelsen datert?');
        await userEvent.type(termindatoDatertInput, dayjs().format('DD.MM.YYYY'));
        await userEvent.tab();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenLastCalledWith({
            data: SøknadRoutes.UTENLANDSOPPHOLD,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it(
        'Det registrerte barnet skal vises og far/medmor må oppgi termin hvis han/hun velger' +
            ' registrert barn som er født innenfor de siste 12 ukene',
        async () => {
            const mockTodayDate = new Date('2021-03-16');
            vi.setSystemTime(mockTodayDate);

            const gåTilNesteSide = vi.fn();
            const mellomlagreSøknadOgNaviger = vi.fn();

            await act(() =>
                RegistrertBarnFødselFar.run({
                    args: { ...RegistrertBarnFødselFar.composed.args, gåTilNesteSide, mellomlagreSøknadOgNaviger },
                }),
            );

            expect(await screen.findByText('Barnet du søker foreldrepenger for:')).toBeInTheDocument();
            expect(screen.getByText('KLØKTIG')).toBeInTheDocument();
            expect(screen.getByText('Født 15. mars 2021')).toBeInTheDocument();

            const termindatoInput = screen.getByLabelText('Hva var termindatoen?');
            await userEvent.type(termindatoInput, dayjs('2021-03-01').format(DDMMYYYY_DATE_FORMAT));
            await userEvent.tab();

            await userEvent.click(screen.getByText('Neste steg'));

            expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

            expect(gåTilNesteSide).toHaveBeenCalledTimes(2);
            expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
                data: {
                    antallBarn: 1,
                    fnr: ['21091981146'],
                    fødselsdatoer: ['2021-03-15'],
                    termindato: '2021-03-01',
                    type: 'født',
                },
                key: ContextDataType.OM_BARNET,
                type: 'update',
            });
            expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
                data: SøknadRoutes.UTENLANDSOPPHOLD,
                key: ContextDataType.APP_ROUTE,
                type: 'update',
            });
        },
    );

    it(
        'Det registrerte barnet skal vises og far/medmor skal ikke måtte ikke oppgi termin hvis han' +
            ' velger registrert barn som er født tidligere enn de siste 12 ukene',
        async () => {
            const mockTodayDate = new Date('2021-06-16');
            vi.setSystemTime(mockTodayDate);

            const gåTilNesteSide = vi.fn();
            const mellomlagreSøknadOgNaviger = vi.fn();
            await act(() =>
                RegistrertBarnFødselFar.run({
                    args: { ...RegistrertBarnFødselFar.composed.args, gåTilNesteSide, mellomlagreSøknadOgNaviger },
                }),
            );

            expect(await screen.findByText('Barnet du søker foreldrepenger for:')).toBeInTheDocument();
            expect(screen.getByText('KLØKTIG')).toBeInTheDocument();
            expect(screen.getByText('Født 15. mars 2021')).toBeInTheDocument();
            expect(screen.queryByText('Hva var termindatoen?')).not.toBeInTheDocument();

            await userEvent.click(screen.getByText('Neste steg'));

            expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

            expect(gåTilNesteSide).toHaveBeenCalledTimes(2);
            expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
                data: {
                    antallBarn: 1,
                    fnr: ['21091981146'],
                    fødselsdatoer: ['2021-03-15'],
                    termindato: undefined,
                    type: 'født',
                },
                key: ContextDataType.OM_BARNET,
                type: 'update',
            });
            expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
                data: SøknadRoutes.UTENLANDSOPPHOLD,
                key: ContextDataType.APP_ROUTE,
                type: 'update',
            });
        },
    );

    it('Det registrerte barnet skal vises og mor skal bli spurt om termindato hvis hun velger registrert barn født innenfor de siste 12 ukene', async () => {
        const mockTodayDate = new Date('2022-08-05');
        vi.setSystemTime(mockTodayDate);

        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();
        await act(() =>
            RegistrertBarnFødselMor.run({
                args: { ...RegistrertBarnFødselMor.composed.args, gåTilNesteSide, mellomlagreSøknadOgNaviger },
            }),
        );

        expect(await screen.findByText('Barna du søker foreldrepenger for:')).toBeInTheDocument();
        expect(screen.getByText('LYST')).toBeInTheDocument();
        expect(screen.getByText('SNILT')).toBeInTheDocument();

        const termindatoInput = screen.getByLabelText('Hva var termindatoen?');
        await userEvent.type(termindatoInput, dayjs('2022-07-17').format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        await userEvent.click(screen.getByText('Neste steg'));

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

        expect(gåTilNesteSide).toHaveBeenCalledTimes(2);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                antallBarn: 2,
                fnr: ['31091981146', '31091981147'],
                fødselsdatoer: ['2022-08-02', '2022-08-02'],
                termindato: '2022-07-17',
                type: 'født',
            },
            key: ContextDataType.OM_BARNET,
            type: 'update',
        });
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: SøknadRoutes.UTENLANDSOPPHOLD,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it('skal vise informasjon om forlenget periode når registrert barn er født før uke 33', async () => {
        const mockTodayDate = new Date('2022-08-05');
        vi.setSystemTime(mockTodayDate);

        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();
        await act(() =>
            RegistrertBarnFødselMor.run({
                args: { ...RegistrertBarnFødselMor.composed.args, gåTilNesteSide, mellomlagreSøknadOgNaviger },
            }),
        );

        expect(await screen.findByText('Barna du søker foreldrepenger for:')).toBeInTheDocument();

        const termindatoInput = screen.getByLabelText('Hva var termindatoen?');

        expect(
            screen.queryByText('Perioden med foreldrepenger forlenges siden barnet er født før uke 33'),
        ).not.toBeInTheDocument();

        await userEvent.type(termindatoInput, dayjs('2022-10-15').format(DDMMYYYY_DATE_FORMAT));
        await userEvent.tab();

        expect(
            screen.getByText('Perioden med foreldrepenger forlenges siden barnet er født før uke 33'),
        ).toBeInTheDocument();
        expect(screen.getByText('Du må ha opptjent rett til foreldrepenger dagen før fødsel')).toBeInTheDocument();
    });

    it('skal ikke påstå at termindato er hentet fra tidligere søknad når den bare ligger på barnet', async () => {
        const args = RegistrertBarnFødselMor.composed.args;
        await act(() =>
            RegistrertBarnFødselMor.run({
                args: {
                    ...args,
                    barn: { ...args.barn!, termindato: '2022-07-17' } as NonNullable<typeof args.barn>,
                },
            }),
        );

        expect(await screen.findByLabelText('Hva var termindatoen?')).toHaveValue('17.07.2022');
        expect(screen.queryByText('Termindato er hentet fra en tidligere søknad')).not.toBeInTheDocument();
    });

    it('skal vise nøytral kildetekst når termindato kommer fra uttaksplan uten annen parts perioder', async () => {
        await act(() => RegistrertBarnMedTermindatoFraTidligereSøknad.run());

        expect(await screen.findByText('Termindato er hentet fra en tidligere søknad')).toBeInTheDocument();
        expect(screen.getByLabelText('Hva var termindatoen?')).toHaveValue('17.08.2022');
    });

    it('skal bare vise kildetekst så lenge feltet har termindatoen fra den tidligere søknaden', async () => {
        await RegistrertBarnMedTermindatoFraTidligereSøknad.run();

        const termindatoInput = await screen.findByLabelText('Hva var termindatoen?');
        expect(screen.getByText('Termindato er hentet fra en tidligere søknad')).toBeInTheDocument();

        await userEvent.clear(termindatoInput);
        await userEvent.type(termindatoInput, '10.08.2022');
        expect(termindatoInput).toHaveValue('10.08.2022');
        expect(screen.queryByText('Termindato er hentet fra en tidligere søknad')).not.toBeInTheDocument();

        await userEvent.clear(termindatoInput);
        await userEvent.type(termindatoInput, '17.08.2022');
        expect(screen.getByText('Termindato er hentet fra en tidligere søknad')).toBeInTheDocument();
    });

    it('skal ikke vise kildetekst når søkeren har lagret en annen termindato enn den fra tidligere søknad', async () => {
        const args = RegistrertBarnMedTermindatoFraTidligereSøknad.composed.args;
        await RegistrertBarnMedTermindatoFraTidligereSøknad.run({
            args: { ...args, barn: { ...(args.barn as FødtBarn), termindato: '2022-08-10' } },
        });

        expect(await screen.findByLabelText('Hva var termindatoen?')).toHaveValue('10.08.2022');
        expect(screen.queryByText('Termindato er hentet fra en tidligere søknad')).not.toBeInTheDocument();
    });

    it('Trillinger der en er død skal vises uten navn', async () => {
        await act(() => RegistrertBarnTrillingerDerEnErDød.run());
        expect(await screen.findByText('Barna du søker foreldrepenger for:')).toBeInTheDocument();
        expect(screen.getByText('Trillinger født 01. mars 2023 og 02. mars 2023')).toBeInTheDocument();
    });

    it('Termindato skal være preutfylt med dato fra mors vedtak', async () => {
        const mockTodayDate = new Date('2022-08-05');
        vi.setSystemTime(mockTodayDate);
        const gåTilNesteSide = vi.fn();
        await act(() =>
            FarFødselMorHarVedtak.run({
                args: {
                    ...FarFødselMorHarVedtak.composed.args,
                    gåTilNesteSide,
                },
            }),
        );

        expect(await screen.findByText('Barnet du søker foreldrepenger for:')).toBeInTheDocument();
        expect(await screen.findByText('Termindato er hentet fra en tidligere søknad')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Neste steg'));
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                antallBarn: 1,
                fnr: ['19522278338'],
                fødselsdatoer: ['2022-08-17'],
                termindato: '2022-08-17',
                type: 'født',
            },
            key: ContextDataType.OM_BARNET,
            type: 'update',
        });
    });

    it('Termindato søkeren har lagret skal beholdes selv om den andre forelderen har en annen termindato', async () => {
        const mockTodayDate = new Date('2022-08-05');
        vi.setSystemTime(mockTodayDate);
        const gåTilNesteSide = vi.fn();
        await act(() =>
            FarFødselMorHarVedtak.run({
                args: {
                    ...FarFødselMorHarVedtak.composed.args,
                    barn: { ...(FarFødselMorHarVedtak.composed.args.barn as FødtBarn), termindato: '2022-08-10' },
                    gåTilNesteSide,
                },
            }),
        );

        expect(await screen.findByText('Barnet du søker foreldrepenger for:')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Neste steg'));
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(
            1,
            expect.objectContaining({
                data: expect.objectContaining({ termindato: '2022-08-10' }),
                key: ContextDataType.OM_BARNET,
            }),
        );
    });
});
