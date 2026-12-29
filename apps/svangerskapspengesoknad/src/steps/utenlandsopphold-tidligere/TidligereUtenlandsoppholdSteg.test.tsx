import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContextDataType, SvpDataContext } from 'appData/SvpDataContext';
import { SøknadRoute } from 'appData/routes';
import dayjs from 'dayjs';
import { MemoryRouter, Route, Routes } from 'react-router';

import { DDMMYYYY_DATE_FORMAT, ISO_DATE_FORMAT } from '@navikt/fp-constants';
import { UtenlandsoppholdPeriode } from '@navikt/fp-types';
import { IntlProvider } from '@navikt/fp-ui';

import nbMessages from '../../intl/nb_NO.json';
import { TidligereUtenlandsoppholdSteg } from './TidligereUtenlandsoppholdSteg';
import * as stories from './TidligereUtenlandsoppholdSteg.stories';

const { Default } = stories;

describe('<TidligereUtenlandsoppholdSteg>', () => {
    it('skal fylle ut tidligere utenlandsopphold og gå videre til inntektsinformasjon når en ikke har fremtidige utenlandsopphold', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        render(
            <Default.Component
                gåTilNesteSide={gåTilNesteSide}
                mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
            />,
        );

        expect(await screen.findAllByText('Har bodd i utlandet')).toHaveLength(2);

        await userEvent.selectOptions(screen.getByLabelText('Hvilket land bodde du i?'), 'CAN');

        const fraOgMed = screen.getByLabelText('Fra og med');
        await userEvent.type(fraOgMed, dayjs().subtract(30, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fraOgMed);

        const tilOgMed = screen.getByLabelText('Til og med');
        await userEvent.type(tilOgMed, dayjs().subtract(25, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(tilOgMed);

        await userEvent.click(screen.getByText('Neste steg'));

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

        expect(gåTilNesteSide).toHaveBeenCalledTimes(2);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: [
                {
                    landkode: 'CAN',
                    fom: dayjs().subtract(30, 'day').format(ISO_DATE_FORMAT),
                    tom: dayjs().subtract(25, 'day').format(ISO_DATE_FORMAT),
                },
            ] satisfies UtenlandsoppholdPeriode[],
            key: ContextDataType.UTENLANDSOPPHOLD_TIDLIGERE,
            type: 'update',
        });
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: SøknadRoute.ARBEIDSFORHOLD_OG_INNTEKT,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it('skal fylle ut tidligere utenlandsopphold og gå videre til senere utenlandsopphold når en har indikert at en har dette', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        render(
            <Default.Component
                gåTilNesteSide={gåTilNesteSide}
                mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
                utenlandsopphold={{ skalBoUtenforNorgeNeste12Mnd: true, harBoddUtenforNorgeSiste12Mnd: true }}
            />,
        );

        expect(await screen.findAllByText('Har bodd i utlandet')).toHaveLength(2);

        await userEvent.selectOptions(screen.getByLabelText('Hvilket land bodde du i?'), 'CAN');

        const fraOgMed = screen.getByLabelText('Fra og med');
        await userEvent.type(fraOgMed, dayjs().subtract(30, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fraOgMed);

        const tilOgMed = screen.getByLabelText('Til og med');
        await userEvent.type(tilOgMed, dayjs().subtract(25, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(tilOgMed);

        await userEvent.click(screen.getByText('Neste steg'));

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

        expect(gåTilNesteSide).toHaveBeenCalledTimes(2);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: [
                {
                    landkode: 'CAN',
                    fom: dayjs().subtract(30, 'day').format(ISO_DATE_FORMAT),
                    tom: dayjs().subtract(25, 'day').format(ISO_DATE_FORMAT),
                },
            ] satisfies UtenlandsoppholdPeriode[],
            key: ContextDataType.UTENLANDSOPPHOLD_TIDLIGERE,
            type: 'update',
        });
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: SøknadRoute.SKAL_BO_I_UTLANDET,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it('skal lagre route når en går til forrige steg', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        render(
            <Default.Component
                gåTilNesteSide={gåTilNesteSide}
                mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
            />,
        );

        expect(await screen.findAllByText('Har bodd i utlandet')).toHaveLength(2);
        await userEvent.click(screen.getByText('Forrige steg'));

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

        expect(gåTilNesteSide).toHaveBeenCalledTimes(1);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: SøknadRoute.UTENLANDSOPPHOLD,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it('skal sende brukeren tilbake til utenlandsopphold når steget ikke er i steglisten', () => {
        render(
            <IntlProvider locale="nb" messagesGroupedByLocale={{ nb: nbMessages }}>
                <SvpDataContext
                    initialState={{
                        [ContextDataType.UTENLANDSOPPHOLD]: {
                            harBoddUtenforNorgeSiste12Mnd: false,
                            skalBoUtenforNorgeNeste12Mnd: false,
                        },
                    }}
                >
                    <MemoryRouter initialEntries={[SøknadRoute.HAR_BODD_I_UTLANDET]}>
                        <Routes>
                            <Route
                                path={SøknadRoute.HAR_BODD_I_UTLANDET}
                                element={
                                    <TidligereUtenlandsoppholdSteg
                                        arbeidsforhold={[]}
                                        harRegistrertNæring={false}
                                        mellomlagreSøknadOgNaviger={vi.fn()}
                                        avbrytSøknad={vi.fn()}
                                    />
                                }
                            />
                            <Route path={SøknadRoute.UTENLANDSOPPHOLD} element={<div>Utenlandsopphold</div>} />
                        </Routes>
                    </MemoryRouter>
                </SvpDataContext>
            </IntlProvider>,
        );

        expect(screen.getByText('Utenlandsopphold')).toBeInTheDocument();
    });
});
