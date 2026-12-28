import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContextDataType } from 'appData/FpDataContext';
import { SøknadRoutes } from 'appData/routes';

import * as stories from './Forside.stories';

vi.mock('utils/hooks/useSaveLoadedRoute', () => {
    return { default: vi.fn() };
});

const {
    Default,
    HarOpprettetFPSakFødselMedBarnetIPDL,
    HarFPSakUnderBehandlingTermin,
    HarEndringssøknadUnderBehandlingAdopsjonBarnIPDL,
    HarFlereSaker,
    HarSakFødselUtenBarnIPDL,
    HarSakAdopsjonUtenBarnIPDL,
    HarSakAdopsjonMedBarnIPDL,
    HarSakFødselTvillinger,
    HarSakFødselTrillinger,
    HarIngenSakerOgEttBarn,
    HarIngenSakerOgTvillinger,
    HarIngenSakerOgEtDødfødtBarn,
    HarIngenSakerOgEttDødtBarn,
    HarIngenSakerOgToDødeTvillinger,
    HarIngenSakerMedEnLevendeOgEnDødfødtTvilling,
    HarIngenSakerMedEnLevendeOgEnDødTvilling,
    HarSakMedEnLevendeOgEnDødfødtTvilling,
    HarSakMedEtDødtBarn,
    HarSakAdopsjonMedEtDødtBarn,
    HarSakMedOppgittBarnTvillingerAlleLever,
    HarSakMedOppgittBarnMedEnLevendeOgEnDødfødtTvilling,
    HarSakMedTrillingerEnErDød,
    HarSakPåTerminSomSkalKoblesMedFødtPDLBarnFødtInnenTerminMinus17uker,
    HarSakPåTerminSomSkalKoblesMedFødtPDLBarnFødtInnenTerminPlus6uker,
    HarSakPåTerminSomIkkeSkalKoblesMedPDLBarnFødtForTidlig,
    HarSakPåTerminSomIkkeSkalKoblesMedMedPDLBarnFødtForSent,
} = stories;

describe('<Forside>', () => {
    afterEach(() => {
        vi.useRealTimers();
    });

    it('skal vise forside uten sak informasjon', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        render(
            <Default.Component onDispatch={gåTilNesteSide} mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger} />,
        );

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Start søknaden')).toBeInTheDocument();
        expect(screen.queryByText(/saken er under behandling/)).not.toBeInTheDocument();
        expect(screen.queryByText(/saken er ferdig behandlet/)).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Jeg bekrefter at jeg har lest og forstått'));
        await userEvent.click(screen.getByText('Start søknaden'));

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

        expect(gåTilNesteSide).toHaveBeenCalledTimes(1);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: SøknadRoutes.SØKERSITUASJON,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    //Har saker, og alle barna lever.
    it('skal vise velkommen-side med sak på fødsel som kan endres og så velge denne', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        render(
            <HarOpprettetFPSakFødselMedBarnetIPDL.Component
                onDispatch={gåTilNesteSide}
                mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
            />,
        );

        expect(await screen.findByText('Hvilket barn gjelder søknaden din?')).toBeInTheDocument();
        expect(screen.getByText('Evig Lykkelig født 06. desember 2022')).toBeInTheDocument();
        expect(screen.getByText('Saksnummer 123456, saken er ferdig behandlet')).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
        expect(screen.getByText('Det vil opprettes en ny sak')).toBeInTheDocument();
        expect(screen.getByText('Jeg bekrefter at jeg har lest og forstått')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Evig Lykkelig født 06. desember 2022'));
        await userEvent.click(screen.getByText('Jeg bekrefter at jeg har lest og forstått'));

        expect(await screen.findByText('Endre søknad')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Endre søknad'));

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

        expect(gåTilNesteSide).toHaveBeenCalledTimes(14);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(14, {
            data: SøknadRoutes.UTTAKSPLAN,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it('skal måtte bekrefte at de har lest og forstått', async () => {
        render(<HarOpprettetFPSakFødselMedBarnetIPDL.Component />);

        expect(await screen.findByText('Hvilket barn gjelder søknaden din?')).toBeInTheDocument();
        expect(
            screen.getByText(
                'Jeg forstår at hvis jeg gir uriktige eller holder tilbake opplysninger kan det få konsekvenser for retten min til foreldrepenger.',
            ),
        ).toBeInTheDocument();
        expect(screen.queryByText('Du må bekrefte at du har lest og forstått dine plikter.')).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Evig Lykkelig født 06. desember 2022'));
        await userEvent.click(screen.getByText('Endre søknad'));

        expect(screen.getByText('Du må bekrefte at du har lest og forstått dine plikter.')).toBeInTheDocument();
    });

    it('skal måtte velge et barn for å fortsette', async () => {
        render(<HarOpprettetFPSakFødselMedBarnetIPDL.Component />);

        expect(await screen.findByText('Hvilket barn gjelder søknaden din?')).toBeInTheDocument();
        expect(
            screen.queryByText('For å komme videre, må du velge et av alternativene ovenfor.'),
        ).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Start søknaden'));

        expect(screen.getByText('For å komme videre, må du velge et av alternativene ovenfor.')).toBeInTheDocument();
    });

    it('skal kunne søke på nytt barn', async () => {
        const gåTilNesteSide = vi.fn();
        const mellomlagreSøknadOgNaviger = vi.fn();

        render(
            <HarOpprettetFPSakFødselMedBarnetIPDL.Component
                onDispatch={gåTilNesteSide}
                mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
            />,
        );

        expect(await screen.findByText('Hvilket barn gjelder søknaden din?')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Et annet barn'));
        await userEvent.click(screen.getByText('Jeg bekrefter at jeg har lest og forstått'));

        expect(screen.queryByText('Endre søknad')).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Start søknaden'));

        expect(mellomlagreSøknadOgNaviger).toHaveBeenCalledTimes(1);

        expect(gåTilNesteSide).toHaveBeenCalledTimes(1);
        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: SøknadRoutes.SØKERSITUASJON,
            key: ContextDataType.APP_ROUTE,
            type: 'update',
        });
    });

    it('skal vise velkommen-side med løpende behandling sak status og mulighet for endring', async () => {
        render(<HarFPSakUnderBehandlingTermin.Component />);

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Barn med termin 28. juni 2024')).toBeInTheDocument();
        expect(screen.getByText('Saksnummer 123456, saken er under behandling')).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
        expect(screen.getByText('Start søknaden')).toBeInTheDocument();
    });

    it('skal vise velkommen-side for endringssøknad med løpende behandling sak status og mulighet for endring', async () => {
        render(<HarEndringssøknadUnderBehandlingAdopsjonBarnIPDL.Component />);

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Evig Lykkelig adoptert 08. desember 2022')).toBeInTheDocument();
        expect(screen.getByText('Saksnummer 123456, saken er under behandling')).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Evig Lykkelig adoptert 08. desember 2022'));

        expect(screen.getByText('Endre søknad')).toBeInTheDocument();
    });

    it('skal vise flere saker', async () => {
        render(<HarFlereSaker.Component />);

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Evig Lykkelig født 06. desember 2022')).toBeInTheDocument();
        expect(screen.getByText('Saksnummer 123456, saken er ferdig behandlet')).toBeInTheDocument();
        expect(screen.getByText('Barn med termin 28. juni 2024')).toBeInTheDocument();
        expect(screen.getByText('Saksnummer 555555, saken er under behandling')).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
        expect(screen.getByText('Det vil opprettes en ny sak')).toBeInTheDocument();
    });

    it('skal greie å vise sak på fødsel uten å ha mottat barn fra pdl"', async () => {
        render(<HarSakFødselUtenBarnIPDL.Component />);

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Barn født 06. desember 2022')).toBeInTheDocument();
        expect(screen.getByText('Saksnummer 123456, saken er ferdig behandlet')).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
    });

    it('skal greie å vise sak på adopsjon uten å ha mottat barn fra pdl', async () => {
        render(<HarSakAdopsjonUtenBarnIPDL.Component />);

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Barn adoptert 06. desember 2022')).toBeInTheDocument();
        expect(screen.getByText('Saksnummer 123456, saken er ferdig behandlet')).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
    });

    it('skal greie å vise sak på adopsjon med navn på barna hentet fra PDL', async () => {
        render(<HarSakAdopsjonMedBarnIPDL.Component />);

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Evig Lykkelig adoptert 06. desember 2022')).toBeInTheDocument();
        expect(screen.getByText('Saksnummer 123456, saken er ferdig behandlet')).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
    });

    it('skal greie å vise sak med tvillinger med navn og skal ikke vise barna dobbelt når de også kommer inn fra PDL', async () => {
        render(<HarSakFødselTvillinger.Component />);

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Evig Lykkelig og Grønn født 06. desember 2022')).toBeInTheDocument();
        expect(screen.getByText('Saksnummer 123456, saken er under behandling')).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
    });

    it('skal greie å vise sak med trillinger med navn', async () => {
        render(<HarSakFødselTrillinger.Component />);

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Evig Lykkelig, Grønn og Sommerlig født 06. desember 2022')).toBeInTheDocument();
        expect(screen.getByText('Saksnummer 123456, saken er ferdig behandlet')).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
    });

    //Ingen saker, og noen av barna er døde.
    it('skal vise ett barn fra PDL når ingen saker', async () => {
        vi.setSystemTime(new Date('2025-10-25'));
        render(<HarIngenSakerOgEttBarn.Component />);

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Oriental født 06. desember 2022')).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
    });

    it('skal vise tvillinger fra PDL når ingen saker', async () => {
        vi.setSystemTime(new Date('2025-10-25'));
        render(<HarIngenSakerOgTvillinger.Component />);

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Oriental og Vakker født 06. desember 2022')).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
    });

    it('skal vise ett barn fra PDL uten navn når barnet er dødfødt for mindre enn 3 mnd siden', async () => {
        vi.setSystemTime(new Date('2023-03-05'));

        render(<HarIngenSakerOgEtDødfødtBarn.Component />);

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Barn født', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
    });

    it('skal ikke vise ett barn fra PDL når barnet er dødfødt for mer enn 3 mnd siden', async () => {
        vi.setSystemTime(new Date('2023-03-08'));

        render(<HarIngenSakerOgEtDødfødtBarn.Component />);

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.queryByText('Barn født', { exact: false })).not.toBeInTheDocument();
        expect(screen.queryByText('Et annet barn')).not.toBeInTheDocument();
    });

    it('skal vise ett barn fra PDL uten navn når barnet døde for mindre enn 3 mnd siden', async () => {
        vi.setSystemTime(new Date('2023-03-06'));

        render(<HarIngenSakerOgEttDødtBarn.Component />);

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Barn født', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
    });

    it('skal vise tvillinger fra PDL uten navn når begge barna døde for mindre enn 3 mnd siden', async () => {
        vi.setSystemTime(new Date('2023-03-06'));

        render(<HarIngenSakerOgToDødeTvillinger.Component />);

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Tvillinger født', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
    });

    it('skal ikke vise tvillinger fra PDL når begge barna døde for mer enn 3 mnd siden', async () => {
        vi.setSystemTime(new Date('2023-03-08'));

        render(<HarIngenSakerOgToDødeTvillinger.Component />);

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.queryByText('Tvillinger født', { exact: false })).not.toBeInTheDocument();
        expect(screen.queryByText('Et annet barn')).not.toBeInTheDocument();
    });

    it('skal vise tvillinger fra PDL uten navn når et av barna døde under fødsel for mindre enn 3 mnd siden', async () => {
        vi.setSystemTime(new Date('2023-03-05'));

        render(<HarIngenSakerMedEnLevendeOgEnDødfødtTvilling.Component />);

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Tvillinger født', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
    });

    it('skal ikke vise noen av tvillinger fra PDL hvis den ene døde under fødsel for mer enn 3 mnd siden og det finnes ingen sak på barna', async () => {
        vi.setSystemTime(new Date('2023-03-25'));

        render(<HarIngenSakerMedEnLevendeOgEnDødfødtTvilling.Component />);

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.queryByText('Oriental')).not.toBeInTheDocument();
        expect(screen.queryByText('Tvillinger født', { exact: false })).not.toBeInTheDocument();
        expect(screen.queryByText('Et annet barn')).not.toBeInTheDocument();
    });
    it('skal vise tvillinger fra PDL uten navn når et av barna døde for mindre enn 3 mnd siden', async () => {
        vi.setSystemTime(new Date('2023-03-05'));

        render(<HarIngenSakerMedEnLevendeOgEnDødTvilling.Component />);

        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Tvillinger født', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
    });

    //Har saker der noen av barna er døde.
    it('skal vise velkommen-side med sak på fødsel tvillinger der den ene er død. Navn skal ikke vises', async () => {
        render(<HarSakMedEnLevendeOgEnDødfødtTvilling.Component />);

        expect(await screen.findByText('Hvilket barn gjelder søknaden din?')).toBeInTheDocument();
        expect(screen.getByText('Tvillinger født 06. desember 2022')).toBeInTheDocument();
        expect(screen.getByText('Saksnummer 123456, saken er under behandling')).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
    });

    it('skal vise velkommen-side med sak på fødsel der barnet døde for mer enn 3 mnd siden. Navn skal ikke vises', async () => {
        vi.setSystemTime(new Date('2023-04-01'));

        render(<HarSakMedEtDødtBarn.Component />);

        expect(await screen.findByText('Hvilket barn gjelder søknaden din?', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('Barn født 06. desember 2022')).toBeInTheDocument();
        expect(screen.getByText('Saksnummer 123456, saken er ferdig behandlet')).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
    });

    it('skal vise velkommen-side med sak på fødsel der barnet døde for mindre enn 3 mnd siden. Navn skal ikke vises', async () => {
        vi.setSystemTime(new Date('2022-12-10'));

        render(<HarSakMedEtDødtBarn.Component />);

        expect(await screen.findByText('Hvilket barn gjelder søknaden din?', { exact: false })).toBeInTheDocument();
        expect(screen.getByText('Barn født', { exact: false })).toBeInTheDocument();

        expect(screen.getByText('Saksnummer 123456, saken er ferdig behandlet')).toBeInTheDocument();
        expect(screen.queryByText(/Evig Lykkelig/)).not.toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
        expect(screen.queryByText('Endre søknad')).not.toBeInTheDocument();
    });

    it('skal vise velkommen-side med sak på adopsjon der barnet døde. Navn skal ikke vises', async () => {
        render(<HarSakAdopsjonMedEtDødtBarn.Component />);

        expect(await screen.findByText('Hvilket barn gjelder søknaden din?')).toBeInTheDocument();
        expect(screen.getByText('Barn adoptert 06. desember 2022')).toBeInTheDocument();
        expect(screen.getByText('Saksnummer 123456, saken er ferdig behandlet')).toBeInTheDocument();
        expect(screen.queryByText(/Oriental/)).not.toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
        expect(screen.queryByText('Endre søknad')).not.toBeInTheDocument();
    });

    it('skal vise velkommen-side med sak på tvillinger som lever. Navn skal  vises', async () => {
        render(<HarSakMedOppgittBarnTvillingerAlleLever.Component />);

        expect(await screen.findByText('Hvilket barn gjelder søknaden din?')).toBeInTheDocument();
        expect(screen.getByText('Oriental og Vakker født 06. desember 2022')).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
        expect(screen.queryByText('Endre søknad')).not.toBeInTheDocument();
    });

    it('skal vise velkommen-side med sak på tvillinger som der en er dødfødt. Navn skal ikkevises', async () => {
        render(<HarSakMedOppgittBarnMedEnLevendeOgEnDødfødtTvilling.Component />);
        expect(await screen.findByText('Hvilket barn gjelder søknaden din?')).toBeInTheDocument();
        expect(screen.getByText('Tvillinger født 06. desember 2022')).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
        expect(screen.queryByText('Endre søknad')).not.toBeInTheDocument();
    });

    it('skal vise velkommen-side med sak på trillinger som der en er død. Navn skal ikkevises', async () => {
        render(<HarSakMedTrillingerEnErDød.Component />);
        expect(await screen.findByText('Hvilket barn gjelder søknaden din?')).toBeInTheDocument();
        expect(screen.getByText('Trillinger født 06. desember 2022')).toBeInTheDocument();
        expect(screen.getByText('Et annet barn')).toBeInTheDocument();
        expect(screen.queryByText('Endre søknad')).not.toBeInTheDocument();
    });

    it('skal koble sak med PDL barn født innen Termin - 17uker', async () => {
        render(<HarSakPåTerminSomSkalKoblesMedFødtPDLBarnFødtInnenTerminMinus17uker.Component />);
        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(await screen.findByText('Hanne født 01. mars 2024')).toBeInTheDocument();
        expect(screen.getByText('Saksnummer 123456, saken er under behandling')).toBeInTheDocument();
        expect(screen.queryByText('Barn med termin 28. juni 2024')).not.toBeInTheDocument();
    });
    it('skal koble sak med PDL barn født innen Termin + 6 uker', async () => {
        render(<HarSakPåTerminSomSkalKoblesMedFødtPDLBarnFødtInnenTerminPlus6uker.Component />);
        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(await screen.findByText('Hanne født 09. august 2024')).toBeInTheDocument();
        expect(screen.getByText('Saksnummer 123456, saken er under behandling')).toBeInTheDocument();
        expect(screen.queryByText('Barn med termin 28. juni 2024')).not.toBeInTheDocument();
    });
    it('skal ikke koble sak med PDL barn født før Termin - 17uker', async () => {
        render(<HarSakPåTerminSomIkkeSkalKoblesMedPDLBarnFødtForTidlig.Component />);
        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Hanne født 29. februar 2024')).toBeInTheDocument();
        expect(screen.getByText('Barn med termin 28. juni 2024')).toBeInTheDocument();
    });
    it('skal ikke koble sak med PDL barn født etter Termin+6uker', async () => {
        render(<HarSakPåTerminSomIkkeSkalKoblesMedMedPDLBarnFødtForSent.Component />);
        expect(await screen.findByText('Søknad om foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Hanne født 10. august 2024')).toBeInTheDocument();
        expect(screen.getByText('Barn med termin 28. juni 2024')).toBeInTheDocument();
    });
});
