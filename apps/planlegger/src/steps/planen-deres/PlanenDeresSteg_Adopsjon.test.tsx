import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { decompressFromUrl } from '@navikt/fp-utils';

import * as stories from './PlanenDeresSteg_Adopsjon.stories';

const {
    MorOgFarBeggeHarRett,
    MorOgFarKunMorHarRett,
    MorOgFarKunFarHarRettMorErUfør,
    MorOgFarKunFarHarRettMorIngenAvDisse,
    MorOgMedmorBeggeHarRett,
    MorOgMedmorKunMorHarRett,
    MorOgMedmorKunMedmorHarRettMorErUfør,
    MorOgMedmorKunMedmorHarRettMorIngenAvDisse,
    BareMorSøkerOgHarRett,
    BareFarSøkerAleneOmOmsorg,
    FarOgFarBeggeHarRett,
    FarOgFarKunFarHarRett,
    FarOgFarKunMedfarHarRett,
    MorOgMedmorKunMorHarRettOmsorgsovertakelseIHelgen,
} = stories;

describe('<PlanenDeresSteg - adopsjon>', () => {
    beforeEach(() => {
        // Testene er skrevet for mobilvisning, der redigeringspanelet starter minimert.
        vi.stubGlobal('matchMedia', (query: string) => ({
            matches: false,
            media: query,
            addEventListener: vi.fn(),
            removeEventListener: vi.fn(),
        }));
    });
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('skal vise korrekt data for adopsjon - mor og far - begge har rett', async () => {
        render(<MorOgFarBeggeHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByText('100 % i 46 uker').closest('button')?.getAttribute('aria-checked')).toBe('true');
        expect(screen.getByText('80 % i 58 uker + 1 dag').closest('button')?.getAttribute('aria-checked')).toBe(
            'false',
        );

        // Verifiserer fordelingen på slideren
        const sliderHeadings = screen.getAllByRole('heading', { level: 4 });
        expect(sliderHeadings.some((heading) => heading.textContent === '0 uker')).toBe(true);
        expect(sliderHeadings.some((heading) => heading.textContent === '16 uker')).toBe(true);

        expect(screen.getByText('Mors periode')).toBeInTheDocument();
        expect(screen.getByText('Fars periode')).toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = screen.getByTestId('year:2024;month:6');
        expect(within(juli).getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:8;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:9;dayColor:BLUE')).toBeInTheDocument();
        expect(within(juli).getAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(18);

        const oktober = screen.getByTestId('year:2024;month:9');
        expect(within(oktober).getByTestId('day:18;dayColor:BLUE')).toBeInTheDocument();
        expect(within(oktober).getByTestId('day:21;dayColor:GREEN')).toBeInTheDocument();
        expect(within(oktober).getAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(14);
        expect(within(oktober).getAllByTestId('dayColor:GREEN', { exact: false })).toHaveLength(9);

        const mai2025 = screen.getByTestId('year:2025;month:4');
        expect(within(mai2025).getAllByTestId('dayColor:GREEN', { exact: false })).toHaveLength(17);
    });

    it('skal legge fars kvote først når far er valgt til å starte permisjonen', async () => {
        render(<MorOgFarBeggeHarRett.Component fordeling={{ antallDagerSøker1: 0, hvemStarterPermisjon: 'søker2' }} />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        const juli = screen.getByTestId('year:2024;month:6');
        const førsteUttaksdag = within(juli).getByTestId('day:8;dayColor:GREEN;with-icon');
        expect(førsteUttaksdag).toBeInTheDocument();

        await userEvent.click(førsteUttaksdag);
        await userEvent.click(screen.getByRole('button', { name: 'Utvid panel' }));

        const eksisterendePeriode = within(
            screen.getByText('Valgte datoer inneholder en eksisterende periode:').closest('div')!.parentElement!
                .parentElement!,
        );
        expect(eksisterendePeriode.getByRole('heading', { name: 'Far' })).toBeInTheDocument();
        expect(eksisterendePeriode.getByText('Fars kvote')).toBeInTheDocument();
    });

    it('skal beholde hvem som starter permisjonen i url-en når dekningsgrad endres', async () => {
        history.replaceState(null, '', '/');
        render(<MorOgFarBeggeHarRett.Component fordeling={{ antallDagerSøker1: 0, hvemStarterPermisjon: 'søker2' }} />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        await userEvent.click(screen.getByText(/^80 %/));

        const data = new URLSearchParams(location.search).get('data');
        expect(JSON.parse(decompressFromUrl(data ?? '') ?? '{}')).toMatchObject({
            HVOR_LANG_PERIODE: { dekningsgrad: '80' },
            FORDELING: { hvemStarterPermisjon: 'søker2' },
        });
    });

    it('skal beholde uendret rekkefølge (mor/blå først) for far og far når søker1 starter', async () => {
        render(<FarOgFarBeggeHarRett.Component fordeling={{ antallDagerSøker1: 0, hvemStarterPermisjon: 'søker1' }} />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        const juli = screen.getByTestId('year:2024;month:6');
        expect(within(juli).getByTestId('day:8;dayColor:BLUE;with-icon')).toBeInTheDocument();
    });

    it('skal legge fars kvote (grønn) først for far og far når søker2 starter', async () => {
        render(<FarOgFarBeggeHarRett.Component fordeling={{ antallDagerSøker1: 0, hvemStarterPermisjon: 'søker2' }} />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        const juli = screen.getByTestId('year:2024;month:6');
        expect(within(juli).getByTestId('day:8;dayColor:GREEN;with-icon')).toBeInTheDocument();
    });

    it('skal vise korrekt data for adopsjon - mor og far - kun mor har rett', async () => {
        render(<MorOgFarKunMorHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByText('100 % i 46 uker').closest('button')?.getAttribute('aria-checked')).toBe('true');
        expect(screen.getByText('80 % i 58 uker + 1 dag').closest('button')?.getAttribute('aria-checked')).toBe(
            'false',
        );

        // Verifiserer at slideren ikke vises når kun én har rett
        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Din periode')).toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = screen.getByTestId('year:2024;month:6');
        expect(within(juli).getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:8;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:9;dayColor:BLUE')).toBeInTheDocument();
        expect(within(juli).getAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(18);

        const mai2025 = screen.getByTestId('year:2025;month:4');
        expect(within(mai2025).getByTestId('day:23;dayColor:BLUE')).toBeInTheDocument();
        expect(within(mai2025).getAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(17);
    });

    it('skal vise korrekt data for adopsjon - mor og far - kun far har rett fordi mor er ufør', async () => {
        render(<MorOgFarKunFarHarRettMorErUfør.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByText('100 % i 40 uker').closest('button')?.getAttribute('aria-checked')).toBe('true');
        expect(screen.getByText('80 % i 52 uker + 1 dag').closest('button')?.getAttribute('aria-checked')).toBe(
            'false',
        );

        // Verifiserer at slideren ikke vises når kun én har rett
        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        // Siden mor ikke har rett, skal kun foreldrepenger uten aktivitetskrav (aktivitetsfri kvote)
        // foreslås, ikke foreldrepenger med aktivitetskrav (som ville krevd at mors aktivitet ble oppgitt).
        expect(screen.getByText('Dine foreldrepenger uten aktivitetskrav')).toBeInTheDocument();
        expect(screen.queryByText('Dine foreldrepenger med aktivitetskrav')).not.toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = screen.getByTestId('year:2024;month:6');
        expect(within(juli).getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:8;dayColor:GREENOUTLINE;with-icon')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:9;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(within(juli).getAllByTestId('dayColor:GREENOUTLINE', { exact: false })).toHaveLength(18);

        const oktober = screen.getByTestId('year:2024;month:9');
        expect(within(oktober).getByTestId('day:1;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(within(oktober).getByTestId('day:18;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(within(oktober).getAllByTestId('dayColor:GREENOUTLINE', { exact: false })).toHaveLength(14);
        expect(screen.queryByTestId('year:2024;month:10')).not.toBeInTheDocument();
    });

    it('skal vise korrekt data for adopsjon - mor og far - kun far har rett', async () => {
        render(<MorOgFarKunFarHarRettMorIngenAvDisse.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByText('100 % i 40 uker').closest('button')?.getAttribute('aria-checked')).toBe('true');
        expect(screen.getByText('80 % i 52 uker + 1 dag').closest('button')?.getAttribute('aria-checked')).toBe(
            'false',
        );

        // Verifiserer at slideren ikke vises når kun én har rett
        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        // Siden mor ikke har rett, skal kun foreldrepenger uten aktivitetskrav (aktivitetsfri kvote)
        // foreslås, ikke foreldrepenger med aktivitetskrav (som ville krevd at mors aktivitet ble oppgitt).
        expect(screen.getByText('Dine foreldrepenger uten aktivitetskrav')).toBeInTheDocument();
        expect(screen.queryByText('Dine foreldrepenger med aktivitetskrav')).not.toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = screen.getByTestId('year:2024;month:6');
        expect(within(juli).getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:8;dayColor:GREENOUTLINE;with-icon')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:9;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(within(juli).getAllByTestId('dayColor:GREENOUTLINE', { exact: false })).toHaveLength(18);

        const september = screen.getByTestId('year:2024;month:8');
        expect(within(september).getByTestId('day:2;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(within(september).getByTestId('day:13;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(within(september).getAllByTestId('dayColor:GREENOUTLINE', { exact: false })).toHaveLength(10);
        expect(screen.queryByTestId('year:2024;month:9')).not.toBeInTheDocument();
    });

    it('skal vise korrekt data for adopsjon - mor og medmor - begge har rett', async () => {
        render(<MorOgMedmorBeggeHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByText('100 % i 46 uker').closest('button')?.getAttribute('aria-checked')).toBe('true');
        expect(screen.getByText('80 % i 58 uker + 1 dag').closest('button')?.getAttribute('aria-checked')).toBe(
            'false',
        );

        // Verifiserer fordelingen på slideren
        const sliderHeadings = screen.getAllByRole('heading', { level: 4 });
        expect(sliderHeadings.some((heading) => heading.textContent === '0 uker')).toBe(true);
        expect(sliderHeadings.some((heading) => heading.textContent === '16 uker')).toBe(true);

        expect(screen.getByText('Mors periode')).toBeInTheDocument();
        expect(screen.getByText('Medmors periode')).toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = screen.getByTestId('year:2024;month:6');
        expect(within(juli).getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:8;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:9;dayColor:BLUE')).toBeInTheDocument();
        expect(within(juli).getAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(18);

        const oktober = screen.getByTestId('year:2024;month:9');
        expect(within(oktober).getByTestId('day:18;dayColor:BLUE')).toBeInTheDocument();
        expect(within(oktober).getByTestId('day:21;dayColor:GREEN')).toBeInTheDocument();
        expect(within(oktober).queryAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(14);
        expect(within(oktober).queryAllByTestId('dayColor:GREEN', { exact: false })).toHaveLength(9);

        const mai2025 = screen.getByTestId('year:2025;month:4');
        expect(within(mai2025).getAllByTestId('dayColor:GREEN', { exact: false })).toHaveLength(17);
    });

    it('skal vise korrekt data for adopsjon - mor og medmor - kun mor har rett', async () => {
        render(<MorOgMedmorKunMorHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByText('100 % i 46 uker').closest('button')?.getAttribute('aria-checked')).toBe('true');
        expect(screen.getByText('80 % i 58 uker + 1 dag').closest('button')?.getAttribute('aria-checked')).toBe(
            'false',
        );

        // Verifiserer at slideren ikke vises når kun én har rett
        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Din periode')).toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = screen.getByTestId('year:2024;month:6');
        expect(within(juli).getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:8;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:9;dayColor:BLUE')).toBeInTheDocument();
        expect(within(juli).getAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(18);

        const mai2025 = screen.getByTestId('year:2025;month:4');
        expect(within(mai2025).getByTestId('day:23;dayColor:BLUE')).toBeInTheDocument();
        expect(within(mai2025).getAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(17);
    });

    it('skal vise korrekt data for adopsjon - mor og medmor - kun medmor har rett fordi mor er ufør', async () => {
        render(<MorOgMedmorKunMedmorHarRettMorErUfør.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByText('100 % i 40 uker').closest('button')?.getAttribute('aria-checked')).toBe('true');
        expect(screen.getByText('80 % i 52 uker + 1 dag').closest('button')?.getAttribute('aria-checked')).toBe(
            'false',
        );

        // Verifiserer at slideren ikke vises når kun én har rett
        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        // Siden mor ikke har rett, skal kun foreldrepenger uten aktivitetskrav (aktivitetsfri kvote)
        // foreslås, ikke foreldrepenger med aktivitetskrav (som ville krevd at mors aktivitet ble oppgitt).
        expect(screen.getByText('Dine foreldrepenger uten aktivitetskrav')).toBeInTheDocument();
        expect(screen.queryByText('Dine foreldrepenger med aktivitetskrav')).not.toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = screen.getByTestId('year:2024;month:6');
        expect(within(juli).getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:8;dayColor:GREENOUTLINE;with-icon')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:9;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(within(juli).getAllByTestId('dayColor:GREENOUTLINE', { exact: false })).toHaveLength(18);

        const oktober = screen.getByTestId('year:2024;month:9');
        expect(within(oktober).getByTestId('day:1;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(within(oktober).getByTestId('day:18;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(within(oktober).getAllByTestId('dayColor:GREENOUTLINE', { exact: false })).toHaveLength(14);
        expect(screen.queryByTestId('year:2024;month:10')).not.toBeInTheDocument();
    });

    it('skal vise korrekt data for adopsjon - mor og medmor - kun medmor har rett', async () => {
        render(<MorOgMedmorKunMedmorHarRettMorIngenAvDisse.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByText('100 % i 40 uker').closest('button')?.getAttribute('aria-checked')).toBe('true');
        expect(screen.getByText('80 % i 52 uker + 1 dag').closest('button')?.getAttribute('aria-checked')).toBe(
            'false',
        );

        // Verifiserer at slideren ikke vises når kun én har rett
        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        // Siden mor ikke har rett, skal kun foreldrepenger uten aktivitetskrav (aktivitetsfri kvote)
        // foreslås, ikke foreldrepenger med aktivitetskrav (som ville krevd at mors aktivitet ble oppgitt).
        expect(screen.getByText('Dine foreldrepenger uten aktivitetskrav')).toBeInTheDocument();
        expect(screen.queryByText('Dine foreldrepenger med aktivitetskrav')).not.toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = screen.getByTestId('year:2024;month:6');
        expect(within(juli).getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:8;dayColor:GREENOUTLINE;with-icon')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:9;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(within(juli).getAllByTestId('dayColor:GREENOUTLINE', { exact: false })).toHaveLength(18);

        const september = screen.getByTestId('year:2024;month:8');
        expect(within(september).getByTestId('day:2;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(within(september).getByTestId('day:13;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(within(september).getAllByTestId('dayColor:GREENOUTLINE', { exact: false })).toHaveLength(10);
        expect(screen.queryByTestId('year:2024;month:9')).not.toBeInTheDocument();
    });

    it('skal vise korrekt data for adopsjon - mor søker og har rett', async () => {
        render(<BareMorSøkerOgHarRett.Component />);

        expect(await screen.findByText('Planen din')).toBeInTheDocument();

        expect(screen.getByText('100 % i 46 uker').closest('button')?.getAttribute('aria-checked')).toBe('true');
        expect(screen.getByText('80 % i 58 uker + 1 dag').closest('button')?.getAttribute('aria-checked')).toBe(
            'false',
        );

        // Verifiserer at slideren ikke vises når kun én søker
        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Din periode')).toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = screen.getByTestId('year:2024;month:6');
        expect(within(juli).getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:8;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:9;dayColor:BLUE')).toBeInTheDocument();
        expect(within(juli).getAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(18);

        const mai2025 = screen.getByTestId('year:2025;month:4');
        expect(within(mai2025).getByTestId('day:23;dayColor:BLUE')).toBeInTheDocument();
        expect(within(mai2025).getAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(17);
    });

    it('skal vise korrekt data for adopsjon - far søker og har rett', async () => {
        render(<BareFarSøkerAleneOmOmsorg.Component />);

        expect(await screen.findByText('Planen din')).toBeInTheDocument();

        expect(screen.getByText('100 % i 46 uker').closest('button')?.getAttribute('aria-checked')).toBe('true');
        expect(screen.getByText('80 % i 58 uker + 1 dag').closest('button')?.getAttribute('aria-checked')).toBe(
            'false',
        );

        // Verifiserer at slideren ikke vises når kun én søker
        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Din periode')).toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = screen.getByTestId('year:2024;month:6');
        expect(within(juli).getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:8;dayColor:GREEN;with-icon')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:9;dayColor:GREEN')).toBeInTheDocument();
        expect(within(juli).getAllByTestId('dayColor:GREEN', { exact: false })).toHaveLength(18);

        const mai2025 = screen.getByTestId('year:2025;month:4');
        expect(within(mai2025).getByTestId('day:23;dayColor:GREEN')).toBeInTheDocument();
        expect(within(mai2025).getAllByTestId('dayColor:GREEN', { exact: false })).toHaveLength(17);
    });

    it('skal vise korrekt data for adopsjon - far og far søker - begge har rett', async () => {
        render(<FarOgFarBeggeHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByText('100 % i 46 uker').closest('button')?.getAttribute('aria-checked')).toBe('true');
        expect(screen.getByText('80 % i 58 uker + 1 dag').closest('button')?.getAttribute('aria-checked')).toBe(
            'false',
        );

        // Verifiserer fordelingen på slideren
        const sliderHeadings = screen.getAllByRole('heading', { level: 4 });
        expect(sliderHeadings.some((heading) => heading.textContent === '0 uker')).toBe(true);
        expect(sliderHeadings.some((heading) => heading.textContent === '16 uker')).toBe(true);

        expect(screen.getByText('Fars periode')).toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = screen.getByTestId('year:2024;month:6');
        expect(within(juli).getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:8;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:9;dayColor:BLUE')).toBeInTheDocument();
        expect(within(juli).getAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(18);

        const oktober = screen.getByTestId('year:2024;month:9');
        expect(within(oktober).getByTestId('day:18;dayColor:BLUE')).toBeInTheDocument();
        expect(within(oktober).getByTestId('day:21;dayColor:GREEN')).toBeInTheDocument();
        expect(within(oktober).getAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(14);
        expect(within(oktober).getAllByTestId('dayColor:GREEN', { exact: false })).toHaveLength(9);

        const mai2025 = screen.getByTestId('year:2025;month:4');
        // Ingen varselikon her lenger: "Mors aktivitet er ikke oppgitt" er ikke relevant når begge foreldrene er fedre.
        expect(within(mai2025).getByTestId('day:23;dayColor:GREEN')).toBeInTheDocument();
        expect(within(mai2025).queryByTestId('day:23;dayColor:GREEN;with-icon')).not.toBeInTheDocument();
        expect(within(mai2025).getAllByTestId('dayColor:GREEN', { exact: false })).toHaveLength(17);
    });

    it('skal vise korrekt data for adopsjon - far og far søker - kun far har rett', async () => {
        render(<FarOgFarKunFarHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByText('100 % i 40 uker').closest('button')?.getAttribute('aria-checked')).toBe('true');
        expect(screen.getByText('80 % i 52 uker + 1 dag').closest('button')?.getAttribute('aria-checked')).toBe(
            'false',
        );

        // Verifiserer at slideren ikke vises når kun én har rett
        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Dine foreldrepenger uten aktivitetskrav')).toBeInTheDocument();

        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = screen.getByTestId('year:2024;month:6');
        expect(within(juli).getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:8;dayColor:GREENOUTLINE;with-icon')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:9;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(within(juli).getAllByTestId('dayColor:GREENOUTLINE', { exact: false })).toHaveLength(18);

        const april2025 = screen.getByTestId('year:2025;month:3');
        expect(within(april2025).getByTestId('day:11;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(within(april2025).getAllByTestId('dayColor:GREENOUTLINE', { exact: false })).toHaveLength(9);
    });

    it('skal vise korrekt data for adopsjon - far og far søker - kun medfar har rett', async () => {
        render(<FarOgFarKunMedfarHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByText('100 % i 40 uker').closest('button')?.getAttribute('aria-checked')).toBe('true');
        expect(screen.getByText('80 % i 52 uker + 1 dag').closest('button')?.getAttribute('aria-checked')).toBe(
            'false',
        );

        // Verifiserer at slideren ikke vises når kun én har rett
        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Dine foreldrepenger uten aktivitetskrav')).toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = screen.getByTestId('year:2024;month:6');
        expect(within(juli).getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:8;dayColor:GREENOUTLINE;with-icon')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:9;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(within(juli).getAllByTestId('dayColor:GREENOUTLINE', { exact: false })).toHaveLength(18);
    });

    it('skal vise korrekt data for adopsjon - mor og medmor - kun mor har rett med omsorgsovertakelse i helgen', async () => {
        render(<MorOgMedmorKunMorHarRettOmsorgsovertakelseIHelgen.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByText('100 % i 46 uker').closest('button')?.getAttribute('aria-checked')).toBe('true');
        expect(screen.getByText('80 % i 58 uker + 1 dag').closest('button')?.getAttribute('aria-checked')).toBe(
            'false',
        );

        // Verifiserer at slideren ikke vises når kun én har rett
        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Din periode')).toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = screen.getByTestId('year:2024;month:6');
        expect(within(juli).getByTestId('day:5;dayColor:NONE')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:7;dayColor:GRAY;with-icon')).toBeInTheDocument();
        expect(within(juli).getByTestId('day:8;dayColor:BLUE')).toBeInTheDocument();
        expect(within(juli).getAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(18);

        const mai2025 = screen.getByTestId('year:2025;month:4');
        expect(within(mai2025).getByTestId('day:23;dayColor:BLUE')).toBeInTheDocument();
        expect(within(mai2025).getByTestId('day:26;dayColor:NONE')).toBeInTheDocument();
        expect(within(mai2025).getAllByTestId('dayColor:BLUE', { exact: false })).toHaveLength(17);
    });
});
