import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContextDataType } from 'appData/SvpDataContext';
import { SøknadRoute, addTilretteleggingIdToRoute } from 'appData/routes';
import dayjs from 'dayjs';
import { DelivisTilretteleggingPeriodeType, TilOgMedDatoType } from 'types/Tilrettelegging';

import { ISO_DATE_FORMAT } from '@navikt/fp-constants';

import * as stories from './TilretteleggingSteg.stories';

const { ForArbeidsforhold, ForArbeidsforholdMedUtfyltTilrettelegging } = stories;

describe('<TilretteleggingSteg>', () => {
    const user = userEvent.setup();
    it('skal vise feilmelding når ingenting er fylt eller huket av', async () => {
        render(<ForArbeidsforhold.Component />);

        expect(await screen.findByText('Søknad om svangerskapspenger')).toBeInTheDocument();
        expect(
            screen.getByText('Fra hvilken dato har du behov for tilrettelegging eller omplassering?'),
        ).toBeInTheDocument();

        await user.click(screen.getByText('Neste steg'));

        expect(screen.getAllByText('Du må oppgi startdatoen for behov for tilrettelegging.')).toHaveLength(2);
        expect(screen.getAllByText('Du må oppgi hvor mye du kan jobbe.')).toHaveLength(2);
    });

    it('skal ikke vise feilmelding, alt er utfylt', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        render(
            <ForArbeidsforhold.Component
                gåTilNesteSide={gåTilNesteSide}
                mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
            />,
        );
        expect(
            await screen.findByText('Fra hvilken dato har du behov for tilrettelegging eller omplassering?'),
        ).toBeInTheDocument();

        const tilretteleggingsdatoInput = screen.getByLabelText(
            'Fra hvilken dato har du behov for tilrettelegging eller omplassering?',
        );
        await user.type(tilretteleggingsdatoInput, dayjs().format('DD.MM.YYYY'));
        await user.tab();

        expect(screen.getByText('Hvor mye kan du jobbe?')).toBeInTheDocument();

        await user.click(screen.getByText('Jeg kan jobbe redusert'));

        await user.click(screen.getByText('Nei, jeg skal ha perioder med ulik arbeidsprosent'));

        await user.click(screen.getByText('Neste steg'));

        expect(screen.queryByText('Du må oppgi startdatoen for behov for tilrettelegging.')).not.toBeInTheDocument();
        expect(screen.queryByText('Du må oppgi hvor mye du kan jobbe.')).not.toBeInTheDocument();

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                '990322244': {
                    behovForTilretteleggingFom: dayjs().format(ISO_DATE_FORMAT),
                    delvisTilretteleggingPeriodeType: 'VARIERTE_PERIODER',
                    type: 'delvis',
                },
            },
            key: ContextDataType.TILRETTELEGGINGER,
            type: 'update',
        });
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: addTilretteleggingIdToRoute(SøknadRoute.PERIODER, '990322244'),
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledOnce();
    });

    it('lagrer «Jeg kan ikke jobbe» for valgt arbeidsforhold og går til ferie', async () => {
        const gåTilNesteSide = vi.fn();

        render(<ForArbeidsforhold.Component gåTilNesteSide={gåTilNesteSide} />);

        const behovFomInput = await screen.findByLabelText(
            'Fra hvilken dato har du behov for tilrettelegging eller omplassering?',
        );
        const behovFom = dayjs().format(ISO_DATE_FORMAT);
        await user.type(behovFomInput, dayjs(behovFom).format('DD.MM.YYYY'));
        await user.tab();
        await user.click(screen.getByText('Jeg kan ikke jobbe'));
        await user.click(screen.getByText('Frem til tre uker før termin'));
        await user.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                '990322244': {
                    type: 'ingen',
                    behovForTilretteleggingFom: behovFom,
                    enPeriodeMedTilretteleggingFom: behovFom,
                    enPeriodeMedTilretteleggingTomType: TilOgMedDatoType.SISTE_DAG_MED_SVP,
                },
            },
            key: ContextDataType.TILRETTELEGGINGER,
            type: 'update',
        });
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: addTilretteleggingIdToRoute(SøknadRoute.FERIE, '990322244'),
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it('fjerner bare valgte arbeidsforholds perioder når tilretteleggingen endres', async () => {
        const gåTilNesteSide = vi.fn();
        const behovFom = dayjs().format(ISO_DATE_FORMAT);
        const beholdtePerioder = [
            {
                fom: '2026-01-01',
                tomType: TilOgMedDatoType.SISTE_DAG_MED_SVP,
                stillingsprosent: '50',
            },
        ];

        render(
            <ForArbeidsforhold.Component
                gåTilNesteSide={gåTilNesteSide}
                tilrettelegginger={{
                    '990322244': {
                        type: 'delvis',
                        delvisTilretteleggingPeriodeType: DelivisTilretteleggingPeriodeType.VARIERTE_PERIODER,
                        behovForTilretteleggingFom: behovFom,
                    },
                }}
                tilretteleggingerPerioder={{
                    '990322244': beholdtePerioder,
                    '975326209': beholdtePerioder,
                }}
            />,
        );

        expect(await screen.findByText('Jeg kan ikke jobbe')).toBeInTheDocument();
        await user.click(screen.getByText('Jeg kan ikke jobbe'));
        await user.click(screen.getByText('Frem til tre uker før termin'));
        await user.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: { '975326209': beholdtePerioder },
            key: ContextDataType.TILRETTELEGGINGER_PERIODER,
            type: 'update',
        });
    });

    it('validering av for sen tilrettelegging', async () => {
        render(<ForArbeidsforhold.Component />);

        expect(
            await screen.findByText('Fra hvilken dato har du behov for tilrettelegging eller omplassering?'),
        ).toBeInTheDocument();

        const tilretteleggingsdatoInput = screen.getByLabelText(
            'Fra hvilken dato har du behov for tilrettelegging eller omplassering?',
        );
        await user.type(tilretteleggingsdatoInput, dayjs().add(40, 'days').format('DD.MM.YYYY'));
        await user.tab();
        await user.click(screen.getByText('Neste steg'));

        expect(
            screen.getAllByText('Startdatoen for behov for tilrettelegging må være mer enn 3 uker før termindato.'),
        ).toHaveLength(2);
    });

    it('spørsmål om fra-dato vises når man har valgt at man ikke kan jobbe', async () => {
        render(<ForArbeidsforhold.Component />);
        expect(await screen.findByText('Jeg kan ikke jobbe')).toBeInTheDocument();
        await user.click(screen.getByText('Jeg kan ikke jobbe'));

        await user.click(screen.getByText('Neste steg'));

        expect(screen.getByText('Fra hvilken dato skal du være borte fra jobb?')).toBeInTheDocument();
    });

    it('redusert valgt, ikke oppgitt stillingsprosent', async () => {
        render(<ForArbeidsforhold.Component />);

        expect(await screen.findByText('Jeg kan jobbe redusert')).toBeInTheDocument();
        await user.click(screen.getByText('Jeg kan jobbe redusert'));

        await user.click(screen.getByText('Neste steg'));

        expect(
            screen.getByText('Skal du ha den samme stillingsprosenten gjennom hele svangerskapet?'),
        ).toBeInTheDocument();
        expect(
            screen.getAllByText('Du må oppgi om du skal ha den samme stillingsprosenten gjennom hele svangerskapet.'),
        ).toHaveLength(2);
    });

    it('viser feil for manglende stillingsprosent og datoer', async () => {
        render(<ForArbeidsforhold.Component />);

        expect(await screen.findByText('Jeg kan jobbe redusert')).toBeInTheDocument();

        await user.click(screen.getByText('Jeg kan jobbe redusert'));
        await user.click(screen.getByText('Ja'));
        expect(screen.getByText('Hvilken stillingsprosent skal du jobbe?')).toBeInTheDocument();
        expect(screen.getByText('Fra hvilken dato skal du jobbe redusert?')).toBeInTheDocument();
        expect(screen.getByText('Frem til hvilken dato skal du jobbe redusert?')).toBeInTheDocument();

        await user.click(screen.getByText('Neste steg'));

        expect(screen.getAllByText('Du må oppgi stillingsprosenten du skal jobbe.')).toHaveLength(2);
        expect(screen.getAllByText('Du må oppgi fra hvilken dato du skal jobbe redusert.')).toHaveLength(2);
        expect(
            screen.getAllByText(
                'Du må oppgi om du skal jobbe redusert frem til tre uker før termin eller frem til en annen dato.',
            ),
        ).toHaveLength(2);
    });
    it('feilmelding ved stillingsprosent i feil format', async () => {
        render(<ForArbeidsforhold.Component />);

        expect(await screen.findByText('Jeg kan jobbe redusert')).toBeInTheDocument();

        await user.click(screen.getByText('Jeg kan jobbe redusert'));
        await user.click(screen.getByText('Ja'));
        expect(screen.getByText('Hvilken stillingsprosent skal du jobbe?')).toBeInTheDocument();

        const stillingsprosentInput = screen.getByLabelText('Hvilken stillingsprosent skal du jobbe?');
        await user.type(stillingsprosentInput, 'bla bla');
        await user.click(screen.getByText('Neste steg'));

        expect(screen.getAllByText('Stillingsprosent må være et tall.')).toHaveLength(2);
    });

    it('validering av dato på feil format', async () => {
        render(<ForArbeidsforhold.Component />);

        expect(
            await screen.findByText('Fra hvilken dato har du behov for tilrettelegging eller omplassering?'),
        ).toBeInTheDocument();

        expect(screen.getByText('Jeg kan jobbe redusert')).toBeInTheDocument();

        await user.click(screen.getByText('Jeg kan jobbe redusert'));
        await user.click(screen.getByText('Ja'));

        expect(screen.getByText('Fra hvilken dato skal du jobbe redusert?')).toBeInTheDocument();

        await user.click(screen.getByText('Frem til en dato'));

        const tilretteleggingsdatoInput = screen.getByLabelText(
            'Fra hvilken dato har du behov for tilrettelegging eller omplassering?',
        );
        const fraDatoRedusertInput = screen.getByLabelText('Fra hvilken dato skal du jobbe redusert?');
        const tilbakeDatoInput = screen.getByLabelText('Dato du skal tilbake til din opprinnelige stillingsprosent');

        await user.type(tilretteleggingsdatoInput, 'fdkmv');
        await user.type(fraDatoRedusertInput, 'fdkmv');
        await user.type(tilbakeDatoInput, 'fdkmv');

        await user.click(screen.getByText('Neste steg'));

        expect(
            screen.getAllByText(
                'Startdatoen for behov for tilrettelegging må være en gyldig dato på formatet dd.mm.åååå.',
            ),
        ).toHaveLength(2);
        expect(
            screen.getAllByText(
                'Datoen du skal begynne å jobbe redusert må være en gyldig dato på formatet dd.mm.åååå.',
            ),
        ).toHaveLength(2);
        expect(
            screen.getAllByText(
                'Datoen du skal tilbake til din opprinnelige stillingsprosent må være på formatet dd.mm.åååå.',
            ),
        ).toHaveLength(2);
    });

    it('fra-dato for redusert jobb blir forhåndsutfylt med datoen for behov for tilrettelegging', async () => {
        render(<ForArbeidsforhold.Component />);

        const behovFomInput = await screen.findByLabelText(
            'Fra hvilken dato har du behov for tilrettelegging eller omplassering?',
        );
        await user.type(behovFomInput, dayjs().format('DD.MM.YYYY'));
        await user.tab();

        await user.click(screen.getByText('Jeg kan jobbe redusert'));
        await user.click(screen.getByText('Ja'));

        expect(screen.getByLabelText('Fra hvilken dato skal du jobbe redusert?')).toHaveValue(
            dayjs().format('DD.MM.YYYY'),
        );
    });

    it('fra-dato for å være borte fra jobb blir forhåndsutfylt med datoen for behov for tilrettelegging', async () => {
        render(<ForArbeidsforhold.Component />);

        const behovFomInput = await screen.findByLabelText(
            'Fra hvilken dato har du behov for tilrettelegging eller omplassering?',
        );
        await user.type(behovFomInput, dayjs().format('DD.MM.YYYY'));
        await user.tab();

        await user.click(screen.getByText('Jeg kan ikke jobbe'));

        expect(screen.getByLabelText('Fra hvilken dato skal du være borte fra jobb?')).toHaveValue(
            dayjs().format('DD.MM.YYYY'),
        );
    });

    it('forhåndsutfylling overskriver ikke datoen søkeren allerede har oppgitt', async () => {
        render(<ForArbeidsforholdMedUtfyltTilrettelegging.Component />);

        expect(await screen.findByLabelText('Fra hvilken dato skal du jobbe redusert?')).toHaveValue(
            dayjs().add(10, 'days').format('DD.MM.YYYY'),
        );
    });

    it('forhåndsutfyller ikke når behovsdatoen er ufullstendig', async () => {
        render(<ForArbeidsforhold.Component />);

        const behovFomInput = await screen.findByLabelText(
            'Fra hvilken dato har du behov for tilrettelegging eller omplassering?',
        );
        await user.type(behovFomInput, '12.1');

        await user.click(screen.getByText('Jeg kan jobbe redusert'));
        await user.click(screen.getByText('Ja'));

        expect(screen.getByLabelText('Fra hvilken dato skal du jobbe redusert?')).toHaveValue('');

        await user.click(screen.getByText('Neste steg'));

        expect(screen.getAllByText('Du må oppgi fra hvilken dato du skal jobbe redusert.')).toHaveLength(2);
    });

    it('forhåndsutfylt fra-dato kan endres og lagres av søkeren', async () => {
        const gåTilNesteSide = vi.fn();

        render(<ForArbeidsforhold.Component gåTilNesteSide={gåTilNesteSide} />);

        const behovFom = dayjs().format(ISO_DATE_FORMAT);
        const behovFomInput = await screen.findByLabelText(
            'Fra hvilken dato har du behov for tilrettelegging eller omplassering?',
        );
        await user.type(behovFomInput, dayjs(behovFom).format('DD.MM.YYYY'));
        await user.tab();

        await user.click(screen.getByText('Jeg kan jobbe redusert'));
        await user.click(screen.getByText('Ja'));

        const endretFraDato = dayjs().add(5, 'days');
        const fraDatoRedusertInput = screen.getByLabelText('Fra hvilken dato skal du jobbe redusert?');
        await user.clear(fraDatoRedusertInput);
        await user.type(fraDatoRedusertInput, endretFraDato.format('DD.MM.YYYY'));
        await user.tab();

        expect(fraDatoRedusertInput).toHaveValue(endretFraDato.format('DD.MM.YYYY'));
        const stillingsprosentInput = screen.getByLabelText('Hvilken stillingsprosent skal du jobbe?');
        await user.type(stillingsprosentInput, '50');
        await user.click(screen.getByText('Frem til tre uker før termin'));
        await user.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenCalledWith({
            data: {
                '990322244': {
                    type: 'delvis',
                    behovForTilretteleggingFom: behovFom,
                    delvisTilretteleggingPeriodeType: DelivisTilretteleggingPeriodeType.SAMMME_PERIODE_FREM_TIL_TERMIN,
                    enPeriodeMedTilretteleggingFom: endretFraDato.format(ISO_DATE_FORMAT),
                    enPeriodeMedTilretteleggingStillingsprosent: '50',
                    enPeriodeMedTilretteleggingTomType: TilOgMedDatoType.SISTE_DAG_MED_SVP,
                },
            },
            key: ContextDataType.TILRETTELEGGINGER,
            type: 'update',
        });
    });
});
