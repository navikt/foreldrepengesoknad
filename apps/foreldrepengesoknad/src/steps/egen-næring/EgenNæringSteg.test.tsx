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
import { EgenNæringSteg } from './EgenNæringSteg';
import * as stories from './EgenNæringSteg.stories';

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

describe('<EgenNæringSteg>', () => {
    it('skal gå til neste steg når informasjon er korrekt', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        render(
            <Default.Component
                gåTilNesteSide={gåTilNesteSide}
                mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
            />,
        );

        expect(await screen.findByText('Opplysninger fra Brønnøysundregistrene')).toBeInTheDocument();
        expect(screen.getByText('Kari Konsulent')).toBeInTheDocument();
        expect(screen.getByText('Organisasjonsnummer: 998877665')).toBeInTheDocument();
        expect(screen.queryByText('Hvilken type næring har du hatt?')).not.toBeInTheDocument();
        expect(screen.queryByLabelText('Hva heter virksomheten?')).not.toBeInTheDocument();
        expect(screen.queryByText('Er virksomheten registrert i Norge?')).not.toBeInTheDocument();
        expect(screen.queryByLabelText('Hva er organisasjonsnummeret?')).not.toBeInTheDocument();

        const startdatoInput = screen.getByLabelText('Når startet du virksomheten?');
        await userEvent.type(startdatoInput, dayjs('2023-04-30').format('DD.MM.YYYY'));
        await userEvent.tab();

        expect(screen.getByText('Jobber du fortsatt som selvstendig næringsdrivende?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Ja')[0]!);

        const næringsresultatInput = screen.getByLabelText(
            'Hva var personinntekten fra næringen før skatt de siste 12 månedene?',
        );
        await userEvent.type(næringsresultatInput, '1000');

        expect(screen.getByText('Har du vært yrkesaktiv i mindre enn tre år?')).toBeInTheDocument();
        await userEvent.click(screen.getAllByText('Nei')[1]!);

        await userEvent.click(screen.getByText('Neste steg'));

        expect(screen.queryByText('Du må oppgi organisasjonsnummer.')).not.toBeInTheDocument();
        expect(
            screen.queryByText('Du må oppgi personinntekten fra næringen de siste 12 månedene.'),
        ).not.toBeInTheDocument();

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: {
                harBlittYrkesaktivILøpetAvDeTreSisteFerdigliknedeÅrene: false,
                navnPåNæringen: 'Kari Konsulent',
                næringsinntekt: '1000',
                næringstype: 'JORDBRUK_SKOGBRUK',
                organisasjonsnummer: '998877665',
                registrertINorge: true,
                fom: '2023-04-30',
            },
            key: ContextDataType.EGEN_NÆRING,
            type: 'update',
        });
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(2, {
            data: SøknadRoutes.ANNEN_FORELDER,
            key: ContextDataType.APP_ROUTE,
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
                        <MemoryRouter initialEntries={[SøknadRoutes.EGEN_NÆRING]}>
                            <Routes>
                                <Route
                                    path={SøknadRoutes.EGEN_NÆRING}
                                    element={
                                        <EgenNæringSteg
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
