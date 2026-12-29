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
import { SenereUtenlandsoppholdSteg } from './SenereUtenlandsoppholdSteg';
import * as stories from './SenereUtenlandsoppholdSteg.stories';

const { Default } = stories;

describe('<SenereUtenlandsoppholdSteg>', () => {
    it('skal fylle ut fremtidig utenlandsopphold og gå videre til inntektsinformasjon', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        render(
            <Default.Component
                gåTilNesteSide={gåTilNesteSide}
                mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
            />,
        );

        expect(await screen.findAllByText('Skal bo i utlandet')).toHaveLength(2);

        await userEvent.selectOptions(screen.getByLabelText('Hvilket land skal du bo i?'), 'CAN');

        const fraOgMed = screen.getByLabelText('Fra og med');
        await userEvent.type(fraOgMed, dayjs().add(1, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(fraOgMed);

        const tilOgMed = screen.getByLabelText('Til og med');
        await userEvent.type(tilOgMed, dayjs().add(20, 'day').format(DDMMYYYY_DATE_FORMAT));
        fireEvent.blur(tilOgMed);

        await userEvent.click(screen.getByText('Neste steg'));

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

        expect(gåTilNesteSide).toHaveBeenCalledTimes(2);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: [
                {
                    landkode: 'CAN',
                    fom: dayjs().add(1, 'day').format(ISO_DATE_FORMAT),
                    tom: dayjs().add(20, 'day').format(ISO_DATE_FORMAT),
                },
            ] satisfies UtenlandsoppholdPeriode[],
            key: ContextDataType.UTENLANDSOPPHOLD_SENERE,
            type: 'update',
        });
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: SøknadRoute.ARBEIDSFORHOLD_OG_INNTEKT,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it('skal gå til utenlandsforhold-oversikt når en ikke har tidligere opphold i utlandet og går til forrige steg', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        render(
            <Default.Component
                gåTilNesteSide={gåTilNesteSide}
                mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
            />,
        );

        expect(await screen.findAllByText('Skal bo i utlandet')).toHaveLength(2);
        await userEvent.click(screen.getByText('Forrige steg'));

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

        expect(gåTilNesteSide).toHaveBeenCalledTimes(1);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: SøknadRoute.UTENLANDSOPPHOLD,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it('skal gå til tidligere utenlandsforhold når en har tidligere opphold i utlandet og går til forrige steg', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        render(
            <Default.Component
                gåTilNesteSide={gåTilNesteSide}
                mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
                utenlandsforhold={{
                    harBoddUtenforNorgeSiste12Mnd: true,
                    skalBoUtenforNorgeNeste12Mnd: true,
                }}
            />,
        );

        expect(await screen.findAllByText('Skal bo i utlandet')).toHaveLength(2);
        await userEvent.click(screen.getByText('Forrige steg'));

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

        expect(gåTilNesteSide).toHaveBeenCalledTimes(1);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: SøknadRoute.HAR_BODD_I_UTLANDET,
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
                    <MemoryRouter initialEntries={[SøknadRoute.SKAL_BO_I_UTLANDET]}>
                        <Routes>
                            <Route
                                path={SøknadRoute.SKAL_BO_I_UTLANDET}
                                element={
                                    <SenereUtenlandsoppholdSteg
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
