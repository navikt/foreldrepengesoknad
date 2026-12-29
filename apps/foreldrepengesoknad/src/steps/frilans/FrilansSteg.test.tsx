import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContextDataType, FpDataContext } from 'appData/FpDataContext';
import { SøknadRoutes } from 'appData/routes';
import dayjs from 'dayjs';
import { MemoryRouter, Route, Routes } from 'react-router';

import { FpPersonopplysningerDto_fpoversikt } from '@navikt/fp-types';
import { IntlProvider } from '@navikt/fp-ui';

import nbMessages from '../../intl/nb_NO.json';
import { FrilansSteg } from './FrilansSteg';
import * as stories from './FrilansSteg.stories';

const { Default } = stories;

const søkerInfo: FpPersonopplysningerDto_fpoversikt = {
    arbeidsforhold: [],
    barn: [],
    erGift: false,
    fnr: '12345678901',
    fødselsdato: '1990-01-01',
    kjønn: 'K',
    navn: { fornavn: 'Kari', etternavn: 'Nordmann' },
    frilansoppdrag: [],
    selvstendigNæring: [],
};

describe('<FrilansSteg>', () => {
    it('skal forhåndsutfylle tidligste startdato fra oppdragene', async () => {
        render(
            <Default.Component
                frilansoppdrag={[
                    {
                        arbeidsgiverId: '998877665',
                        arbeidsgiverIdType: 'orgnr',
                        arbeidsgiverNavn: 'Oppdragsgiver',
                        fom: '2024-03-01T00:00:00.000Z',
                        stillingsprosent: 0,
                    },
                    {
                        arbeidsgiverId: '887766554',
                        arbeidsgiverIdType: 'orgnr',
                        arbeidsgiverNavn: 'Tidligere oppdragsgiver',
                        fom: '2023-11-15T00:00:00.000Z',
                        stillingsprosent: 0,
                    },
                ]}
            />,
        );

        expect(await screen.findByLabelText('Når startet du som frilanser?')).toHaveValue('15.11.2023');
    });

    it('skal gå til neste steg når informasjon er korrekt', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        render(
            <Default.Component
                gåTilNesteSide={gåTilNesteSide}
                mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
            />,
        );

        expect(await screen.findByText('Når startet du som frilanser?')).toBeInTheDocument();
        expect(screen.getByText('Er du fortsatt frilanser?')).toBeInTheDocument();

        const frilansStartdatoInput = screen.getByLabelText('Når startet du som frilanser?');
        await userEvent.type(frilansStartdatoInput, dayjs('2023-12-30').format('DD.MM.YYYY'));
        await userEvent.tab();

        expect(screen.getByText('Er du fortsatt frilanser?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Ja'));
        await userEvent.click(screen.getByText('Neste steg'));

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                oppstart: '2023-12-30',
            },
            key: ContextDataType.FRILANS,
            type: 'update',
        });

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledOnce();
    });

    it('skal sende brukeren tilbake til arbeid og inntekt når steget ikke er i steglisten', () => {
        const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });

        render(
            <QueryClientProvider client={queryClient}>
                <IntlProvider locale="nb" messagesGroupedByLocale={{ nb: nbMessages }}>
                    <FpDataContext
                        initialState={{
                            [ContextDataType.ARBEIDSFORHOLD_OG_INNTEKT]: {
                                harJobbetSomFrilans: false,
                                harJobbetSomSelvstendigNæringsdrivende: false,
                            },
                        }}
                    >
                        <MemoryRouter initialEntries={[SøknadRoutes.FRILANS]}>
                            <Routes>
                                <Route
                                    path={SøknadRoutes.FRILANS}
                                    element={
                                        <FrilansSteg
                                            søkerInfo={søkerInfo}
                                            mellomlagreSøknadOgNaviger={vi.fn()}
                                            avbrytSøknad={vi.fn()}
                                        />
                                    }
                                />
                                <Route path={SøknadRoutes.ARBEID_OG_INNTEKT} element={<div>Arbeid og inntekt</div>} />
                            </Routes>
                        </MemoryRouter>
                    </FpDataContext>
                </IntlProvider>
            </QueryClientProvider>,
        );

        expect(screen.getByText('Arbeid og inntekt')).toBeInTheDocument();
    });
});
