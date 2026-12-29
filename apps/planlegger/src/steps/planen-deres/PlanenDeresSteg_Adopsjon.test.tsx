import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { decompressFromUrl } from '@navikt/fp-utils';

import {
    antallDager,
    forventKunPerioderUtenAktivitetskrav,
    hentFordelingPåSlider,
    hentMåned,
} from '../../../vitest/testHelpers';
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

        expect(screen.getByRole('radio', { name: '100 % i 46 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 58 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(hentFordelingPåSlider()).toEqual(['0 uker', '16 uker']);

        expect(screen.getByText('Mors periode')).toBeInTheDocument();
        expect(screen.getByText('Fars periode')).toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(juli.getByTestId('day:8;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:9;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juli, 'BLUE')).toBe(18);

        const oktober = hentMåned('Oktober 2024');
        expect(oktober.getByTestId('day:18;dayColor:BLUE')).toBeInTheDocument();
        expect(oktober.getByTestId('day:21;dayColor:GREEN')).toBeInTheDocument();
        expect(antallDager(oktober, 'BLUE')).toBe(14);
        expect(antallDager(oktober, 'GREEN')).toBe(9);

        const mai2025 = hentMåned('Mai 2025');
        expect(antallDager(mai2025, 'GREEN')).toBe(17);
    });

    it('skal legge fars kvote først når far er valgt til å starte permisjonen', async () => {
        render(<MorOgFarBeggeHarRett.Component fordeling={{ antallDagerSøker1: 0, hvemStarterPermisjon: 'søker2' }} />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        const førsteUttaksdag = juli.getByTestId('day:8;dayColor:GREEN;with-icon');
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

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:8;dayColor:BLUE;with-icon')).toBeInTheDocument();
    });

    it('skal legge fars kvote (grønn) først for far og far når søker2 starter', async () => {
        render(<FarOgFarBeggeHarRett.Component fordeling={{ antallDagerSøker1: 0, hvemStarterPermisjon: 'søker2' }} />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:8;dayColor:GREEN;with-icon')).toBeInTheDocument();
    });

    it('skal vise korrekt data for adopsjon - mor og far - kun mor har rett', async () => {
        render(<MorOgFarKunMorHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 46 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 58 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Din periode')).toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(juli.getByTestId('day:8;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:9;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juli, 'BLUE')).toBe(18);

        const mai2025 = hentMåned('Mai 2025');
        expect(mai2025.getByTestId('day:23;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(mai2025, 'BLUE')).toBe(17);
    });

    it('skal vise korrekt data for adopsjon - mor og far - kun far har rett fordi mor er ufør', async () => {
        render(<MorOgFarKunFarHarRettMorErUfør.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 40 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 52 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        forventKunPerioderUtenAktivitetskrav();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(juli.getByTestId('day:8;dayColor:GREENOUTLINE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:9;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(juli, 'GREENOUTLINE')).toBe(18);

        const oktober = hentMåned('Oktober 2024');
        expect(oktober.getByTestId('day:1;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(oktober.getByTestId('day:18;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(oktober, 'GREENOUTLINE')).toBe(14);
        expect(screen.queryByLabelText('November 2024')).not.toBeInTheDocument();
    });

    it('skal vise korrekt data for adopsjon - mor og far - kun far har rett', async () => {
        render(<MorOgFarKunFarHarRettMorIngenAvDisse.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 40 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 52 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        forventKunPerioderUtenAktivitetskrav();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(juli.getByTestId('day:8;dayColor:GREENOUTLINE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:9;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(juli, 'GREENOUTLINE')).toBe(18);

        const september = hentMåned('September 2024');
        expect(september.getByTestId('day:2;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(september.getByTestId('day:13;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(september, 'GREENOUTLINE')).toBe(10);
        expect(screen.queryByLabelText('Oktober 2024')).not.toBeInTheDocument();
    });

    it('skal vise korrekt data for adopsjon - mor og medmor - begge har rett', async () => {
        render(<MorOgMedmorBeggeHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 46 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 58 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(hentFordelingPåSlider()).toEqual(['0 uker', '16 uker']);

        expect(screen.getByText('Mors periode')).toBeInTheDocument();
        expect(screen.getByText('Medmors periode')).toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(juli.getByTestId('day:8;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:9;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juli, 'BLUE')).toBe(18);

        const oktober = hentMåned('Oktober 2024');
        expect(oktober.getByTestId('day:18;dayColor:BLUE')).toBeInTheDocument();
        expect(oktober.getByTestId('day:21;dayColor:GREEN')).toBeInTheDocument();
        expect(antallDager(oktober, 'BLUE')).toBe(14);
        expect(antallDager(oktober, 'GREEN')).toBe(9);

        const mai2025 = hentMåned('Mai 2025');
        expect(antallDager(mai2025, 'GREEN')).toBe(17);
    });

    it('skal vise korrekt data for adopsjon - mor og medmor - kun mor har rett', async () => {
        render(<MorOgMedmorKunMorHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 46 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 58 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Din periode')).toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(juli.getByTestId('day:8;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:9;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juli, 'BLUE')).toBe(18);

        const mai2025 = hentMåned('Mai 2025');
        expect(mai2025.getByTestId('day:23;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(mai2025, 'BLUE')).toBe(17);
    });

    it('skal vise korrekt data for adopsjon - mor og medmor - kun medmor har rett fordi mor er ufør', async () => {
        render(<MorOgMedmorKunMedmorHarRettMorErUfør.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 40 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 52 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        forventKunPerioderUtenAktivitetskrav();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(juli.getByTestId('day:8;dayColor:GREENOUTLINE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:9;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(juli, 'GREENOUTLINE')).toBe(18);

        const oktober = hentMåned('Oktober 2024');
        expect(oktober.getByTestId('day:1;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(oktober.getByTestId('day:18;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(oktober, 'GREENOUTLINE')).toBe(14);
        expect(screen.queryByLabelText('November 2024')).not.toBeInTheDocument();
    });

    it('skal vise korrekt data for adopsjon - mor og medmor - kun medmor har rett', async () => {
        render(<MorOgMedmorKunMedmorHarRettMorIngenAvDisse.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 40 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 52 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        forventKunPerioderUtenAktivitetskrav();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(juli.getByTestId('day:8;dayColor:GREENOUTLINE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:9;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(juli, 'GREENOUTLINE')).toBe(18);

        const september = hentMåned('September 2024');
        expect(september.getByTestId('day:2;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(september.getByTestId('day:13;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(september, 'GREENOUTLINE')).toBe(10);
        expect(screen.queryByLabelText('Oktober 2024')).not.toBeInTheDocument();
    });

    it('skal vise korrekt data for adopsjon - mor søker og har rett', async () => {
        render(<BareMorSøkerOgHarRett.Component />);

        expect(await screen.findByText('Planen din')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 46 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 58 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Din periode')).toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(juli.getByTestId('day:8;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:9;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juli, 'BLUE')).toBe(18);

        const mai2025 = hentMåned('Mai 2025');
        expect(mai2025.getByTestId('day:23;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(mai2025, 'BLUE')).toBe(17);
    });

    it('skal vise korrekt data for adopsjon - far søker og har rett', async () => {
        render(<BareFarSøkerAleneOmOmsorg.Component />);

        expect(await screen.findByText('Planen din')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 46 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 58 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Din periode')).toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(juli.getByTestId('day:8;dayColor:GREEN;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:9;dayColor:GREEN')).toBeInTheDocument();
        expect(antallDager(juli, 'GREEN')).toBe(18);

        const mai2025 = hentMåned('Mai 2025');
        expect(mai2025.getByTestId('day:23;dayColor:GREEN')).toBeInTheDocument();
        expect(antallDager(mai2025, 'GREEN')).toBe(17);
    });

    it('skal vise korrekt data for adopsjon - far og far søker - begge har rett', async () => {
        render(<FarOgFarBeggeHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 46 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 58 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(hentFordelingPåSlider()).toEqual(['0 uker', '16 uker']);

        expect(screen.getByText('Fars periode')).toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(juli.getByTestId('day:8;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:9;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juli, 'BLUE')).toBe(18);

        const oktober = hentMåned('Oktober 2024');
        expect(oktober.getByTestId('day:18;dayColor:BLUE')).toBeInTheDocument();
        expect(oktober.getByTestId('day:21;dayColor:GREEN')).toBeInTheDocument();
        expect(antallDager(oktober, 'BLUE')).toBe(14);
        expect(antallDager(oktober, 'GREEN')).toBe(9);

        const mai2025 = hentMåned('Mai 2025');
        // Ingen varselikon her lenger: "Mors aktivitet er ikke oppgitt" er ikke relevant når begge foreldrene er fedre.
        expect(mai2025.getByTestId('day:23;dayColor:GREEN')).toBeInTheDocument();
        expect(mai2025.queryByTestId('day:23;dayColor:GREEN;with-icon')).not.toBeInTheDocument();
        expect(antallDager(mai2025, 'GREEN')).toBe(17);
    });

    it('skal vise korrekt data for adopsjon - far og far søker - kun far har rett', async () => {
        render(<FarOgFarKunFarHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 40 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 52 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Dine foreldrepenger uten aktivitetskrav')).toBeInTheDocument();

        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(juli.getByTestId('day:8;dayColor:GREENOUTLINE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:9;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(juli, 'GREENOUTLINE')).toBe(18);

        const april2025 = hentMåned('April 2025');
        expect(april2025.getByTestId('day:11;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(april2025, 'GREENOUTLINE')).toBe(9);
    });

    it('skal vise korrekt data for adopsjon - far og far søker - kun medfar har rett', async () => {
        render(<FarOgFarKunMedfarHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 40 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 52 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Dine foreldrepenger uten aktivitetskrav')).toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:7;dayColor:GRAY')).toBeInTheDocument();
        expect(juli.getByTestId('day:8;dayColor:GREENOUTLINE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:9;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(juli, 'GREENOUTLINE')).toBe(18);
    });

    it('skal vise korrekt data for adopsjon - mor og medmor - kun mor har rett med omsorgsovertakelse i helgen', async () => {
        render(<MorOgMedmorKunMorHarRettOmsorgsovertakelseIHelgen.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 46 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 58 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Din periode')).toBeInTheDocument();
        expect(screen.getByText('Adopsjon')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:5;dayColor:NONE')).toBeInTheDocument();
        expect(juli.getByTestId('day:7;dayColor:GRAY;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:8;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juli, 'BLUE')).toBe(18);

        const mai2025 = hentMåned('Mai 2025');
        expect(mai2025.getByTestId('day:23;dayColor:BLUE')).toBeInTheDocument();
        expect(mai2025.getByTestId('day:26;dayColor:NONE')).toBeInTheDocument();
        expect(antallDager(mai2025, 'BLUE')).toBe(17);
    });
});
