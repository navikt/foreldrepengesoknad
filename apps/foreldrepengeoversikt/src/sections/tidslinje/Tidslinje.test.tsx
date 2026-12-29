import { act, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import * as stories from './Tidslinje.stories.tsx';

const {
    FPAdopsjon,
    FPEttersendingUtenTittel,
    FPTerminInnvilget,
    FPMedTilbakekreving,
    FPEtterlysIM,
    FPForTidligSøknad,
    FPManglerDokumentasjon,
    FPNySøknad,
    SVPInnvilget,
    SVPUnderBehandling,
    ESAdopsjonAvslag,
    ESAdopsjonInnvilget,
    ESUnderBehandling,
} = stories;

describe('<Tidslinje>', () => {
    it('FP - Adopsjon', async () => {
        await act(() => FPAdopsjon.run());
        const container = document.body;

        const button = await screen.findByRole('button', { name: 'Vis hele prosessen' });
        await userEvent.click(button);
        expect(screen.getByRole('button', { name: 'Kompakt visning' })).toBeInTheDocument();
        verifiserHendelseStatus({ container, antall: 4, completed: 2 });

        const timelineEvents = container.querySelectorAll<HTMLElement>('.aksel-process__event');
        expect(within(timelineEvents[0]!).getByText(/barnet ble adoptert/i)).toBeInTheDocument();
        expect(within(timelineEvents[1]!).getByText(/du søkte om foreldrepenger/i)).toBeInTheDocument();
        expect(within(timelineEvents[2]!).getByText(/du vil få et svar på søknaden din/i)).toBeInTheDocument();
        expect(within(timelineEvents[3]!).getByText(/3 år siden adopsjonsdato/i)).toBeInTheDocument();

        const timelineDatoer = container.querySelectorAll<HTMLElement>('.aksel-process__timestamp');
        expect(within(timelineDatoer[0]!).getByText(/25. november 2025/i)).toBeInTheDocument();
        expect(within(timelineDatoer[1]!).getByText(/27. november 2025 kl 01:00/i)).toBeInTheDocument();
        expect(within(timelineDatoer[2]!).getByText(/senere/i)).toBeInTheDocument();
        expect(within(timelineDatoer[3]!).getByText(/25. nov. 2028/i)).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Kompakt visning' }));
        expect(screen.getByRole('button', { name: 'Vis hele prosessen' })).toBeInTheDocument();
        verifiserHendelseStatus({ container, antall: 3, completed: 2 });
    });

    it('FP - Adopsjon - visHeleTidslinjen=false', async () => {
        await act(() => FPAdopsjon.run());
        const container = document.body;

        expect(await screen.findByRole('button', { name: 'Vis hele prosessen' })).toBeInTheDocument();
        verifiserHendelseStatus({ container, antall: 3, completed: 2 });

        const timelineEvents = container.querySelectorAll<HTMLElement>('.aksel-process__event');
        expect(within(timelineEvents[0]!).getByText(/barnet ble adoptert/i)).toBeInTheDocument();
        expect(within(timelineEvents[1]!).getByText(/du søkte om foreldrepenger/i)).toBeInTheDocument();
        expect(within(timelineEvents[2]!).getByText(/du vil få et svar på søknaden din/i)).toBeInTheDocument();
    });

    it('FP - dokument uten tittel får reservetekst som lenketekst', async () => {
        await act(() => FPEttersendingUtenTittel.run());

        expect(await screen.findByRole('link', { name: 'Dokument uten tittel' })).toBeInTheDocument();
    });

    it('FP- Termin innvilget', async () => {
        await act(() => FPTerminInnvilget.run());
        const container = document.body;

        const button = await screen.findByRole('button', { name: 'Vis hele prosessen' });
        await userEvent.click(button);
        verifiserHendelseStatus({ container, antall: 5, completed: 5 });

        const items = screen.getAllByRole('listitem');
        expect(within(items[0]!).getByText(/termindato/i)).toBeInTheDocument();
        expect(within(items[1]!).getByText(/du søkte om foreldrepenger/i)).toBeInTheDocument();
        expect(
            within(items[2]!).getByText(/nav har sendt deg brev fordi vi mangler inntektsmelding/i),
        ).toBeInTheDocument();
        expect(within(items[3]!).getByText(/nav mottok inntektsmelding/i)).toBeInTheDocument();
        expect(within(items[4]!).getByText(/søknaden din ble innvilget/i)).toBeInTheDocument();
    });

    it('FP - Med tilbakekreving', async () => {
        await act(() => FPMedTilbakekreving.run());
        const container = document.body;

        const button = await screen.findByRole('button', { name: 'Vis hele prosessen' });
        await userEvent.click(button);
        verifiserHendelseStatus({ container, antall: 6, completed: 6 });

        const timelineEvents = container.querySelectorAll<HTMLElement>('.aksel-process__event');
        expect(within(timelineEvents[0]!).getByText(/barnet ble født/i)).toBeInTheDocument();
        expect(within(timelineEvents[1]!).getByText(/du søkte om foreldrepenger/i)).toBeInTheDocument();
        expect(within(timelineEvents[2]!).getByText(/nav mottok inntektsmelding/i)).toBeInTheDocument();
        expect(within(timelineEvents[3]!).getByText(/søknaden din ble innvilget/i)).toBeInTheDocument();
        expect(within(timelineEvents[4]!).getByText(/du har fått et svar på søknaden din/i)).toBeInTheDocument();
        expect(
            within(timelineEvents[5]!).getByText(/nav har sendt deg varsel om tilbakebetaling/i),
        ).toBeInTheDocument();
    });

    it('FP - Med tilbakekreving - visHeleTidslinjen=false', async () => {
        await act(() => FPMedTilbakekreving.run());
        const container = document.body;

        expect(await screen.findByRole('button', { name: 'Vis hele prosessen' })).toBeInTheDocument();

        verifiserHendelseStatus({ container, antall: 3, completed: 3 });

        const timelineEvents = container.querySelectorAll<HTMLElement>('.aksel-process__event');
        expect(within(timelineEvents[0]!).getByText(/søknaden din ble innvilget/i)).toBeInTheDocument();
        expect(within(timelineEvents[1]!).getByText(/du har fått et svar på søknaden din/i)).toBeInTheDocument();
        expect(
            within(timelineEvents[2]!).getByText(/nav har sendt deg varsel om tilbakebetaling/i),
        ).toBeInTheDocument();
    });

    it('FP - Etterlys IM', async () => {
        await act(() => FPEtterlysIM.run());
        const container = document.body;

        const button = await screen.findByRole('button', { name: 'Vis hele prosessen' });
        await userEvent.click(button);
        verifiserHendelseStatus({ container, antall: 5, completed: 2 });

        const items = screen.getAllByRole('listitem');
        expect(within(items[0]!).getByText(/du søkte om foreldrepenger/i)).toBeInTheDocument();
        expect(
            within(items[1]!).getByText(/nav har sendt deg brev fordi vi mangler inntektsmelding/i),
        ).toBeInTheDocument();
        expect(within(items[2]!).getByText(/arbeidsgiver skal sende inntektsmelding til nav/i)).toBeInTheDocument();
        expect(within(items[3]!).getByText(/Du vil få et svar på søknaden din/i)).toBeInTheDocument();
        expect(within(items[4]!).getByText(/termindato/i)).toBeInTheDocument();
    });

    it('FP - For tidlig søknad', async () => {
        await act(() => FPForTidligSøknad.run());
        const container = document.body;

        const button = await screen.findByRole('button', { name: 'Vis hele prosessen' });
        await userEvent.click(button);
        verifiserHendelseStatus({ container, antall: 4, completed: 1 });

        const items = screen.getAllByRole('listitem');
        expect(within(items[0]!).getByText(/du søkte om foreldrepenger/i)).toBeInTheDocument();
        expect(within(items[1]!).getByText(/vi kan tidligst behandle søknaden din 05.01.2026/i)).toBeInTheDocument();
        expect(within(items[2]!).getByText(/Du vil få et svar på søknaden din/i)).toBeInTheDocument();
        expect(within(items[3]!).getByText(/termindato/i)).toBeInTheDocument();
    });

    it('FP - Mangler dokumentasjon', async () => {
        await act(() => FPManglerDokumentasjon.run());
        const container = document.body;

        const visHeleProsessenButton = await screen.findByRole('button', { name: 'Vis hele prosessen' });
        await userEvent.click(visHeleProsessenButton);
        verifiserHendelseStatus({ container, antall: 4, completed: 1 });

        const timelineEvents = container.querySelectorAll<HTMLElement>('.aksel-process__event');
        expect(within(timelineEvents[0]!).getByText(/du søkte om foreldrepenger/i)).toBeInTheDocument();
        expect(within(timelineEvents[1]!).getByText(/du må sende inn dokumentasjon/i)).toBeInTheDocument();
        expect(within(timelineEvents[2]!).getByText(/Du vil få et svar på søknaden din/i)).toBeInTheDocument();
        expect(within(timelineEvents[3]!).getByText(/termindato/i)).toBeInTheDocument();

        // Verify manglende vedlegg list items
        const terminbekreftelse = screen.getByText(/Terminbekreftelse/i);
        expect(terminbekreftelse).toBeInTheDocument();
        expect(terminbekreftelse.closest('.aksel-list__item')).toBeInTheDocument();

        const dokumentasjonStudier = screen.getByText(/Dokumentasjon på at mor studerer på heltid/i);
        expect(dokumentasjonStudier).toBeInTheDocument();
        expect(dokumentasjonStudier.closest('.aksel-list__item')).toBeInTheDocument();

        // Verify button with link
        const button = screen.getByRole('button', { name: /Last opp dokumentasjon/i });
        expect(button).toBeInTheDocument();
        expect(button).toHaveAttribute('href', expect.stringContaining('/ettersend'));
    });

    it('FP - Mangler dokumentasjon - visHeleTidslinjen=false', async () => {
        await act(() => FPManglerDokumentasjon.run());
        const container = document.body;

        expect(await screen.findByRole('button', { name: 'Vis hele prosessen' })).toBeInTheDocument();
        verifiserHendelseStatus({ container, antall: 3, completed: 1 });

        const timelineEvents = container.querySelectorAll<HTMLElement>('.aksel-process__event');
        expect(within(timelineEvents[0]!).getByText(/du søkte om foreldrepenger/i)).toBeInTheDocument();
        expect(within(timelineEvents[1]!).getByText(/du må sende inn dokumentasjon/i)).toBeInTheDocument();
        expect(within(timelineEvents[2]!).getByText(/Du vil få et svar på søknaden din/i)).toBeInTheDocument();
    });

    it('FP - Ny søknad', async () => {
        await act(() => FPNySøknad.run());
        const container = document.body;

        const button = await screen.findByRole('button', { name: 'Vis hele prosessen' });
        await userEvent.click(button);

        verifiserHendelseStatus({ container, antall: 5, completed: 2 });

        const timelineEvents = container.querySelectorAll<HTMLElement>('.aksel-process__event');
        expect(within(timelineEvents[0]!).getByText(/du søkte om foreldrepenger/i)).toBeInTheDocument();
        expect(within(timelineEvents[1]!).getByText(/du sendte en ny søknad/i)).toBeInTheDocument();
        expect(within(timelineEvents[2]!).getByText(/du må sende inn dokumentasjon/i)).toBeInTheDocument();
        expect(within(timelineEvents[3]!).getByText(/Du vil få et svar på søknaden din/i)).toBeInTheDocument();
        expect(within(timelineEvents[4]!).getByText(/termindato/i)).toBeInTheDocument();
    });

    it('SVP - Innvilget', async () => {
        await act(() => SVPInnvilget.run());
        const container = document.body;

        const button = await screen.findByRole('button', { name: 'Vis hele prosessen' });
        await userEvent.click(button);
        verifiserHendelseStatus({ container, antall: 5, completed: 4 });

        const timelineEvents = container.querySelectorAll<HTMLElement>('.aksel-process__event');
        expect(within(timelineEvents[0]!).getByText(/du søkte om svangerskapspenger/i)).toBeInTheDocument();
        expect(within(timelineEvents[1]!).getByText(/nav mottok inntektsmelding/i)).toBeInTheDocument();
        expect(within(timelineEvents[2]!).getByText(/nav mottok inntektsmelding/i)).toBeInTheDocument();
        expect(within(timelineEvents[3]!).getByText(/søknaden din ble innvilget/i)).toBeInTheDocument();
        expect(within(timelineEvents[4]!).getByText(/termindato/i)).toBeInTheDocument();
    });

    it('SVP - Under behandling', async () => {
        await act(() => SVPUnderBehandling.run());
        const container = document.body;

        const button = await screen.findByRole('button', { name: 'Vis hele prosessen' });
        await userEvent.click(button);
        verifiserHendelseStatus({ container, antall: 3, completed: 1 });

        const timelineEvents = container.querySelectorAll<HTMLElement>('.aksel-process__event');
        expect(within(timelineEvents[0]!).getByText(/du søkte om svangerskapspenger/i)).toBeInTheDocument();
        expect(within(timelineEvents[1]!).getByText(/du vil få et svar på søknaden din/i)).toBeInTheDocument();
        expect(within(timelineEvents[2]!).getByText(/termindato/i)).toBeInTheDocument();

        await userEvent.click(screen.getByText('Du sendte 4 dokumenter'));
        expect(screen.getByText('Søknad om svangerskapspenger')).toBeInTheDocument();
        expect(screen.getAllByText(/skjema for tilrettelegging og omplassering ved graviditet/i)).toHaveLength(3);
    });

    it('ES - adopsjon innvilget', async () => {
        await act(() => ESAdopsjonInnvilget.run());
        const container = document.body;

        const button = await screen.findByRole('button', { name: 'Vis hele prosessen' });
        await userEvent.click(button);
        verifiserHendelseStatus({ container, antall: 3, completed: 2 });

        const timelineEvents = container.querySelectorAll<HTMLElement>('.aksel-process__event');
        expect(within(timelineEvents[0]!).getByText(/du søkte om engangsstønad/i)).toBeInTheDocument();
        expect(within(timelineEvents[1]!).getByText(/søknaden din ble innvilget/i)).toBeInTheDocument();
        expect(within(timelineEvents[2]!).getByText(/barnet blir adoptert/i)).toBeInTheDocument();
    });

    it('ES - adopsjon innvilget - senere dato', async () => {
        await act(() =>
            ESAdopsjonInnvilget.run({
                args: { ...ESAdopsjonInnvilget.composed.args, mockDate: new Date('2025-12-31').getTime() },
            }),
        );
        const container = document.body;

        const button = await screen.findByRole('button', { name: 'Vis hele prosessen' });
        await userEvent.click(button);
        verifiserHendelseStatus({ container, antall: 3, completed: 3 });

        const timelineEvents = container.querySelectorAll<HTMLElement>('.aksel-process__event');
        expect(within(timelineEvents[0]!).getByText(/du søkte om engangsstønad/i)).toBeInTheDocument();
        expect(within(timelineEvents[1]!).getByText(/søknaden din ble innvilget/i)).toBeInTheDocument();
        expect(within(timelineEvents[2]!).getByText(/barnet ble adoptert/i)).toBeInTheDocument();
    });

    it('ES - adopsjon avslag', async () => {
        await act(() => ESAdopsjonAvslag.run());
        const container = document.body;

        const button = await screen.findByRole('button', { name: 'Vis hele prosessen' });
        await userEvent.click(button);
        verifiserHendelseStatus({ container, antall: 3, completed: 2 });

        const timelineEvents = container.querySelectorAll<HTMLElement>('.aksel-process__event');
        expect(within(timelineEvents[0]!).getByText(/du søkte om engangsstønad/i)).toBeInTheDocument();
        expect(within(timelineEvents[1]!).getByText(/søknaden din ble avslått/i)).toBeInTheDocument();
        expect(within(timelineEvents[2]!).getByText(/barnet blir adoptert/i)).toBeInTheDocument();
    });

    it('ES - under behandling', async () => {
        await act(() => ESUnderBehandling.run());
        const container = document.body;

        const button = await screen.findByRole('button', { name: 'Vis hele prosessen' });
        await userEvent.click(button);
        verifiserHendelseStatus({ container, antall: 3, completed: 2 });

        const timelineEvents = container.querySelectorAll<HTMLElement>('.aksel-process__event');
        expect(within(timelineEvents[0]!).getByText(/barnet ble født/i)).toBeInTheDocument();
        expect(within(timelineEvents[1]!).getByText(/du søkte om engangsstønad/i)).toBeInTheDocument();
        expect(within(timelineEvents[2]!).getByText(/du vil få et svar på søknaden din/i)).toBeInTheDocument();
    });

    it('ES - under behandling - visHeleTidslinjen=false', async () => {
        await act(() => ESUnderBehandling.run());
        const container = document.body;

        expect(await screen.findByRole('button', { name: 'Vis hele prosessen' })).toBeInTheDocument();
        verifiserHendelseStatus({ container, antall: 3, completed: 2 });

        const timelineEvents = container.querySelectorAll<HTMLElement>('.aksel-process__event');
        expect(within(timelineEvents[0]!).getByText(/barnet ble født/i)).toBeInTheDocument();
        expect(within(timelineEvents[1]!).getByText(/du søkte om engangsstønad/i)).toBeInTheDocument();
        expect(within(timelineEvents[2]!).getByText(/du vil få et svar på søknaden din/i)).toBeInTheDocument();
    });
});

const verifiserHendelseStatus = ({
    container,
    antall,
    completed,
}: {
    container: HTMLElement;
    antall: number;
    completed: number;
}) => {
    expect(container.querySelectorAll<HTMLElement>('.aksel-process__event')).toHaveLength(antall);
    expect(container.querySelectorAll<HTMLElement>('[data-status="completed"]')).toHaveLength(completed);
    expect(container.querySelectorAll<HTMLElement>('[data-status="uncompleted"]')).toHaveLength(antall - completed);
};
