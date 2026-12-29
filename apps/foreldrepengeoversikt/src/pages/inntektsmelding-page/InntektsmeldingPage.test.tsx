import { act, screen } from '@testing-library/react';

import * as stories from './InntektsmeldingPage.stories';

const {
    UtenRefusjon,
    DelvisRefusjon,
    MedRefusjon,
    EnBortfaltNaturalytelse,
    FlereBortfalteNaturalytelser,
    Refusjonsperioder,
    LasterInntektsmelding,
    InntektsmeldingLastesTregt,
    FeilVedHentingAvInntektsmelding,
} = stories;

describe('<InntektsmeldingPage>', () => {
    it('Uten Refusjon', async () => {
        await act(() => UtenRefusjon.run());

        expect(await screen.findByText('Din inntekt rapportert av Laksinor')).toBeInTheDocument();
        expect(await screen.findByText('Hvordan utbetales foreldrepengene?')).toBeInTheDocument();
        expect(
            await screen.findByText('Laksinor har opplyst at det utbetales direkte til deg fra Nav.'),
        ).toBeInTheDocument();
    });

    it('Med Refusjon', async () => {
        await act(() => MedRefusjon.run());

        expect(await screen.findByText('Hvordan utbetales foreldrepengene?')).toBeInTheDocument();
        expect(
            await screen.findByText('Laksinor har opplyst at de skal utbetale til deg, og ønsker betalt Fra Nav.'),
        ).toBeInTheDocument();
    });

    it('Delvis Refusjon', async () => {
        await act(() => DelvisRefusjon.run());

        expect(await screen.findByText('Hvordan utbetales svangerskapspengene?')).toBeInTheDocument();
        expect(
            await screen.findByText('Laksinor har opplyst at det skal utbetales delvis av dem og Nav.'),
        ).toBeInTheDocument();
    });

    it('Flere refusjonsperioder', async () => {
        await act(() => Refusjonsperioder.run());

        expect(await screen.findByText('Hvordan utbetales foreldrepengene?')).toBeInTheDocument();
        expect(
            await screen.findByText('Laksinor har opplyst at det skal utbetales delvis av dem og Nav.'),
        ).toBeInTheDocument();
        expect(
            await screen.findByText(
                'Fra 12.10.2024 - Laksinor har opplyst at det skal utbetales delvis av dem og Nav.',
            ),
        ).toBeInTheDocument();
        expect(
            await screen.findByText('Fra 13.10.2024 - Laksinor har opplyst at det utbetales direkte til deg fra Nav.'),
        ).toBeInTheDocument();
        expect(
            await screen.findByText(
                'Fra 14.10.2024 - Laksinor har opplyst at de skal utbetale til deg, og ønsker betalt Fra Nav.',
            ),
        ).toBeInTheDocument();
    });

    it('En bortfalt naturalytelse', async () => {
        await act(() => EnBortfaltNaturalytelse.run());

        expect(await screen.findByText('Naturalytelser eller “frynsegoder” under permisjonen')).toBeInTheDocument();
        expect(
            await screen.findByText('10.09.2024 får du ikke lenger Fri transport til en verdi av 998 kr.'),
        ).toBeInTheDocument();
    });

    it('Flere bortfalte naturalytelser', async () => {
        await act(() => FlereBortfalteNaturalytelser.run());

        expect(await screen.findByText('Naturalytelser eller “frynsegoder” under permisjonen')).toBeInTheDocument();
        expect(
            await screen.findByText(
                'Mellom 10.09.2024 og 11.10.2024 får du ikke lenger Fri transport til en verdi av 998 kr.',
            ),
        ).toBeInTheDocument();
        expect(
            await screen.findByText(
                'Mellom 12.12.2024 og 24.12.2024 får du ikke lenger Fri transport til en verdi av 998 kr.',
            ),
        ).toBeInTheDocument();
        expect(
            await screen.findByText('01.01.2025 får du ikke lenger Elektrisk kommunikasjon til en verdi av 200 kr.'),
        ).toBeInTheDocument();
    });

    it('skal ha en h1 mens inntektsmeldingen lastes', async () => {
        await act(() => LasterInntektsmelding.run());

        expect(await screen.findByText('Henter inntektsmelding…')).toBeInTheDocument();
        expect(
            screen.getByRole('heading', { level: 1, name: 'Inntekt rapportert av dine arbeidsgivere' }),
        ).toBeInTheDocument();
    });

    it('skal ha en h1 når henting av inntektsmelding feiler', async () => {
        await act(() => FeilVedHentingAvInntektsmelding.run());

        expect(await screen.findByText('Noe gikk galt. Prøv igjen senere')).toBeInTheDocument();
        expect(
            screen.getByRole('heading', { level: 1, name: 'Inntekt rapportert av dine arbeidsgivere' }),
        ).toBeInTheDocument();
    });

    it('skal beholde samme h1 når inntektsmeldingen er lastet, slik at fokus ikke forsvinner', async () => {
        await act(() => InntektsmeldingLastesTregt.run());

        const lasteoverskrift = await screen.findByRole('heading', {
            level: 1,
            name: 'Inntekt rapportert av dine arbeidsgivere',
        });
        expect(await screen.findByText('Din inntekt rapportert av Laksinor')).toBe(lasteoverskrift);
    });
});
