import { act, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';

import { getLenker } from '@navikt/fp-utils';
import { notEmpty } from '@navikt/fp-validation';

import * as stories from './Saksoversikt.stories';

const {
    Engangsstønad,
    EngangsstønadTvillinger,
    Foreldrepenger,
    Svangerskapspenger,
    ForeldrepengerTestAvSkyraGammelInnsending,
    ForeldrepengerTestAvSkyraNyligInnsending,
    ForeldrepengerEndringssøknad,
    ForeldrepengerUtenUttaksplan,
    ForeldrepengerFeilVedHentingAvUttaksplan,
    ForeldrepengerFeilVedHentingAvTidslinje,
    ForeldrepengerTidslinjeFeilerFørsteGang,
    ForeldrepengerFeilVedHentingAvManglendeVedlegg,
    UkjentSak,
    EngangsstønadTestAvSkyraNyligInnsending,
    SvangerskapspengerTestAvSkyraNyligInnsending,
} = stories;

const ForeldrepengerSkyraNN = ForeldrepengerTestAvSkyraNyligInnsending.extend({ globals: { locale: 'nn' } });
const ForeldrepengerSkyraEN = ForeldrepengerTestAvSkyraNyligInnsending.extend({ globals: { locale: 'en' } });

const finnTidslinjeSeksjon = async () => {
    const overskrift = await screen.findByRole('heading', { name: /Dette (skjer|har skjedd) i saken/ });
    return notEmpty(overskrift.closest('section'));
};

describe('<Saksoversikt>', () => {
    it('skal vise hvor mye engangsstønad en har rett på', async () => {
        await act(() => Engangsstønad.run());

        expect(await screen.findByText('Dette har du søkt om')).toBeInTheDocument();

        expect(screen.getByText('Engangsstønad på 92 648 kr', { selector: 'p' })).toBeInTheDocument();
        expect(screen.getByText('Utbetales til kontonummer 23232323 hvis søknaden innvilges')).toBeInTheDocument();
        expect(screen.getByText('Endre kontonummer')).toBeInTheDocument();
    });

    it('skal vise samlet engangsstønad for alle barna ved flerlingefødsel', async () => {
        await act(() => EngangsstønadTvillinger.run());

        expect(await screen.findByText('Engangsstønad på 185 296 kr for 2 barn')).toBeInTheDocument();
    });

    it('skal lenke til endring av planen i kjøremiljøet for foreldrepenger', async () => {
        await act(() => Foreldrepenger.run());
        expect(await screen.findByRole('link', { name: 'Endre planen din' })).toHaveAttribute(
            'href',
            getLenker().foreldrepengesoknad,
        );
    });

    it('skal ikke vise feilmelding når det ikke finnes noen uttaksplan', async () => {
        await act(() => ForeldrepengerUtenUttaksplan.run());

        const dinPlanOverskrift = await screen.findByText('Din plan');
        const dinPlanSeksjon = notEmpty(dinPlanOverskrift.closest('section'));
        await waitFor(() => expect(dinPlanSeksjon.querySelector('.aksel-skeleton')).not.toBeInTheDocument());
        expect(within(dinPlanSeksjon).queryByText('Kalender')).not.toBeInTheDocument();
        expect(within(dinPlanSeksjon).queryByText('Noe gikk galt. Prøv igjen senere')).not.toBeInTheDocument();
        expect(
            within(dinPlanSeksjon).queryByText('Vi har problemer med å vise planen din akkurat nå.'),
        ).not.toBeInTheDocument();
    });

    it('skal vise feilmelding når henting av uttaksplan feiler', async () => {
        await act(() => ForeldrepengerFeilVedHentingAvUttaksplan.run());

        expect(await screen.findByText('Noe gikk galt. Prøv igjen senere')).toBeInTheDocument();
    });

    it('skal vise feilmelding i stedet for tom tidslinje når henting av tidslinjehendelser feiler', async () => {
        await act(() => ForeldrepengerFeilVedHentingAvTidslinje.run());

        const tidslinjeSeksjon = await finnTidslinjeSeksjon();
        expect(
            await within(tidslinjeSeksjon).findByText('Vi har problemer med å hente hendelsene i saken din.'),
        ).toBeInTheDocument();
        expect(within(tidslinjeSeksjon).getByRole('button', { name: 'Prøv igjen' })).toBeInTheDocument();
        expect(
            within(tidslinjeSeksjon).queryByText('Vi har problemer med å sjekke om vi mangler dokumentasjon fra deg.'),
        ).not.toBeInTheDocument();
    });

    it('skal hente tidslinjehendelser på nytt og vise tidslinjen når bruker trykker prøv igjen', async () => {
        await act(() => ForeldrepengerTidslinjeFeilerFørsteGang.run());

        const tidslinjeSeksjon = await finnTidslinjeSeksjon();
        await userEvent.click(await within(tidslinjeSeksjon).findByRole('button', { name: 'Prøv igjen' }));

        expect(await within(tidslinjeSeksjon).findByText('Du har fått et svar på søknaden din')).toBeInTheDocument();
        expect(
            within(tidslinjeSeksjon).queryByText('Vi har problemer med å hente hendelsene i saken din.'),
        ).not.toBeInTheDocument();
    });

    it('skal vise feilmelding når henting av manglende vedlegg feiler', async () => {
        await act(() => ForeldrepengerFeilVedHentingAvManglendeVedlegg.run());

        const tidslinjeSeksjon = await finnTidslinjeSeksjon();
        expect(
            await within(tidslinjeSeksjon).findByText(
                'Vi har problemer med å sjekke om vi mangler dokumentasjon fra deg.',
            ),
        ).toBeInTheDocument();
        expect(within(tidslinjeSeksjon).getByRole('button', { name: 'Prøv igjen' })).toBeInTheDocument();
        expect(
            within(tidslinjeSeksjon).queryByText('Vi har problemer med å hente hendelsene i saken din.'),
        ).not.toBeInTheDocument();
        expect(within(tidslinjeSeksjon).getByText('Du har fått et svar på søknaden din')).toBeInTheDocument();
    });

    it('skal ha en h1 når saken ikke finnes', async () => {
        await act(() => UkjentSak.run());

        expect(await screen.findByText('Vi finner ingen sak med saksnummer: 999999999')).toBeInTheDocument();
        expect(screen.getByRole('heading', { level: 1, name: 'Din sak' })).toBeInTheDocument();
    });

    it('skal IKKE vise Endre plan lenke for svangerskapspenger', async () => {
        await act(() => Svangerskapspenger.run());

        // Sjekk at innholdet er på plass sånn at vi vet siden har lastet ...
        expect(await screen.findByText('Ettersend dokumenter')).toBeInTheDocument();
        const svangerskapspengerTekster = await screen.findAllByText('Svangerskapspenger');
        expect(svangerskapspengerTekster.length).toBeGreaterThan(0);

        // ... når vi senere skal sjekke for at noe ikke eksisterer.
        expect(screen.queryByText('Endre planen din')).not.toBeInTheDocument();
    });

    it('skal IKKE vise Endre plan lenke for engangsstønad', async () => {
        await act(() => Engangsstønad.run());

        // Sjekk at innholdet er på plass sånn at vi vet siden har lastet ...
        expect(await screen.findByText('Ettersend dokumenter')).toBeInTheDocument();
        const engangsstønadTekster = await screen.findAllByText('Engangsstønad');
        expect(engangsstønadTekster.length).toBeGreaterThan(0);

        // ... når vi senere skal sjekke for at noe ikke eksisterer.
        expect(screen.queryByText('Endre planen din')).not.toBeInTheDocument();
    });

    describe('Skyra-undersøkelse', () => {
        // Undersøkelsen vises bare når Dekoratøren har samtykke og Skyra-scriptet har registrert elementet.
        beforeEach(() => {
            vi.stubGlobal('webStorageController', {
                getCurrentConsent: () => ({ consent: { analytics: true, surveys: true } }),
            });
            if (!customElements.get('skyra-survey')) {
                customElements.define('skyra-survey', class extends HTMLElement {});
            }
        });

        afterEach(() => {
            vi.unstubAllGlobals();
        });

        it('skal vise undersøkelsen for førstegangssøker innen 5 minutter på bokmål', async () => {
            await act(() => ForeldrepengerTestAvSkyraNyligInnsending.run());

            expect(await screen.findByText('Frivillig spørreundersøkelse')).toBeInTheDocument();
        });

        it('skal IKKE vise undersøkelsen for førstegangssøknad eldre enn 5 minutter', async () => {
            await act(() => ForeldrepengerTestAvSkyraGammelInnsending.run());

            expect(await screen.findByText('Ettersend dokumenter')).toBeInTheDocument();
            expect(screen.queryByText('Frivillig spørreundersøkelse')).not.toBeInTheDocument();
        });

        it('skal vise undersøkelsen for førstegangssøker innen 5 minutter på nynorsk', async () => {
            await act(() => ForeldrepengerSkyraNN.run());

            expect(await screen.findByText('Frivillig spørjeundersøking')).toBeInTheDocument();
        });

        it('skal IKKE vise undersøkelsen på engelsk', async () => {
            await act(() => ForeldrepengerSkyraEN.run());

            expect(await screen.findByText('Submit additional documents')).toBeInTheDocument();
            expect(screen.queryByText('Optional survey')).not.toBeInTheDocument();
        });

        it('skal IKKE vise undersøkelsen for endringssøknad selv om den er nylig', async () => {
            await act(() => ForeldrepengerEndringssøknad.run());

            expect(await screen.findByText('Ettersend dokumenter')).toBeInTheDocument();
            expect(screen.queryByText('Frivillig spørreundersøkelse')).not.toBeInTheDocument();
        });

        it('skal IKKE vise undersøkelsen for engangsstønad selv om den er nylig', async () => {
            await act(() => EngangsstønadTestAvSkyraNyligInnsending.run());

            expect(await screen.findByText('Ettersend dokumenter')).toBeInTheDocument();
            expect(screen.queryByText('Frivillig spørreundersøkelse')).not.toBeInTheDocument();
        });

        it('skal IKKE vise undersøkelsen for svangerskapspenger selv om den er nylig!', async () => {
            await act(() => SvangerskapspengerTestAvSkyraNyligInnsending.run());

            expect(await screen.findByText('Ettersend dokumenter')).toBeInTheDocument();
            expect(screen.queryByText('Frivillig spørreundersøkelse')).not.toBeInTheDocument();
        });
    });
});
