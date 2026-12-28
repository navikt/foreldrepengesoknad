import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { PlanleggerRoutes } from 'appData/routes';

import { decompressFromUrl } from '@navikt/fp-utils';
import { DELT_UTTAK_80_TO_BARN, DELT_UTTAK_100_TO_BARN } from '@navikt/fp-utils-test';

import {
    antallDager,
    endreFordelingMedSlider,
    forventKunPerioderUtenAktivitetskrav,
    hentFordelingPåSlider,
    hentMåned,
} from '../../../vitest/testHelpers';
import * as stories from './PlanenDeresSteg_Fødsel.stories';

vi.mock('react-router', async () => {
    const actual = await vi.importActual('react-router');
    return {
        ...actual,
        useNavigate: vi.fn(),
    };
});

const {
    MorOgFarBeggeHarRett,
    MorOgFarKunMorHarRett,
    MorOgFarKunFarHarRettMorUfør,
    MorOgFarKunFarHarRettMorIngenAvDisse,
    MorOgMedmorBeggeHarRett,
    MorOgMedmorKunMorHarRett,
    MorOgMedmorKunMedmorHarRettMorUfør,
    MorOgMedmorKunMedmorHarRettMorIngenAvDisse,
    BareMorSøkerOgHarRett,
    BareFarSøkerAleneOmOmsorg,
    FarOgFarBeggeHarRett,
    FarOgFarKunFarHarRett,
    FarOgFarKunMedfarHarRett,
    BarnetErFødtPlanleggerDagenEtterTermindato,
} = stories;

const hentDataFraUrl = (): unknown => {
    const data = new URLSearchParams(location.search).get('data');
    return JSON.parse(decompressFromUrl(data ?? '') ?? '{}');
};

describe('<PlanenDeresSteg - fødsel>', () => {
    it('skal vise korrekt data for fødsel - mor og far - begge har rett', async () => {
        render(<MorOgFarBeggeHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 49 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 61 uker + 1 dag', checked: false })).toBeInTheDocument();
        expect(hentFordelingPåSlider()).toEqual(['0 uker', '16 uker']);

        expect(screen.getByText('Mors periode')).toBeInTheDocument();
        expect(screen.getByText('Fars periode')).toBeInTheDocument();
        expect(screen.getByText('Termin')).toBeInTheDocument();

        const juni = hentMåned('Juni 2024');
        expect(juni.getByTestId('day:10;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juni, 'BLUE')).toBe(15);

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:1;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:2;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juli, 'BLUE')).toBe(23);

        const oktober = hentMåned('Oktober 2024');
        expect(oktober.getByTestId('day:11;dayColor:BLUE')).toBeInTheDocument();
        expect(oktober.getByTestId('day:14;dayColor:GREEN')).toBeInTheDocument();
        expect(antallDager(oktober, 'BLUE')).toBe(9);
        expect(antallDager(oktober, 'GREEN')).toBe(14);

        const mai2025 = hentMåned('Mai 2025');
        expect(mai2025.getByTestId('day:16;dayColor:GREEN;with-icon')).toBeInTheDocument();
        expect(antallDager(mai2025, 'GREEN')).toBe(12);
    });

    it('skal vise korrekt data for fødsel - mor og far - kun mor har rett', async () => {
        render(<MorOgFarKunMorHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 49 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 61 uker + 1 dag', checked: false })).toBeInTheDocument();
        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Din periode')).toBeInTheDocument();
        expect(screen.getByText('Termin')).toBeInTheDocument();

        const juni = hentMåned('Juni 2024');
        expect(juni.getByTestId('day:10;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juni, 'BLUE')).toBe(15);

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:1;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:2;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juli, 'BLUE')).toBe(23);

        const mai2025 = hentMåned('Mai 2025');
        expect(mai2025.getByTestId('day:16;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(mai2025, 'BLUE')).toBe(12);
    });

    it('skal vise korrekt data for fødsel - mor og far - kun far har rett fordi mor er ufør', async () => {
        render(<MorOgFarKunFarHarRettMorUfør.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 40 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 52 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        forventKunPerioderUtenAktivitetskrav();
        expect(screen.getByText('Termin')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:1;dayColor:NONE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:2;dayColor:NONE')).toBeInTheDocument();
        expect(antallDager(juli, 'GREENOUTLINE')).toBe(0);

        const august = hentMåned('August 2024');
        expect(august.getByTestId('day:12;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(august, 'GREENOUTLINE')).toBe(15);

        const oktober = hentMåned('Oktober 2024');
        expect(oktober.getByTestId('day:1;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(oktober.getByTestId('day:31;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(oktober, 'GREENOUTLINE')).toBe(23);

        const desember = hentMåned('Desember 2024');
        expect(antallDager(desember, 'GREENOUTLINE')).toBe(0);
    });

    it('skal vise korrekt data for fødsel - mor og far - kun far har rett', async () => {
        render(<MorOgFarKunFarHarRettMorIngenAvDisse.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 40 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 52 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        forventKunPerioderUtenAktivitetskrav();
        expect(screen.getByText('Termin')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:1;dayColor:NONE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:2;dayColor:NONE')).toBeInTheDocument();
        expect(antallDager(juli, 'GREENOUTLINE')).toBe(0);

        const august = hentMåned('August 2024');
        expect(august.getByTestId('day:12;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(august, 'GREENOUTLINE')).toBe(15);

        const oktober = hentMåned('Oktober 2024');
        expect(oktober.getByTestId('day:1;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(oktober.getByTestId('day:18;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(oktober, 'GREENOUTLINE')).toBe(14);

        const november = hentMåned('November 2024');
        expect(antallDager(november, 'GREENOUTLINE')).toBe(0);
    });

    it('skal vise korrekt data for fødsel - mor og medmor - begge har rett', async () => {
        render(<MorOgMedmorBeggeHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 49 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 61 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(hentFordelingPåSlider()).toEqual(['0 uker', '16 uker']);

        expect(screen.getByText('Mors periode')).toBeInTheDocument();
        expect(screen.getByText('Medmors periode')).toBeInTheDocument();
        expect(screen.getByText('Termin')).toBeInTheDocument();

        const juni = hentMåned('Juni 2024');
        expect(juni.getByTestId('day:10;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juni, 'BLUE')).toBe(15);

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:1;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:2;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juli, 'BLUE')).toBe(23);

        const oktober = hentMåned('Oktober 2024');
        expect(oktober.getByTestId('day:11;dayColor:BLUE')).toBeInTheDocument();
        expect(oktober.getByTestId('day:14;dayColor:GREEN')).toBeInTheDocument();
        expect(antallDager(oktober, 'BLUE')).toBe(9);
        expect(antallDager(oktober, 'GREEN')).toBe(14);

        const mai2025 = hentMåned('Mai 2025');
        expect(antallDager(mai2025, 'GREEN')).toBe(12);
    });

    it('skal vise korrekt data for fødsel - mor og medmor - kun mor har rett', async () => {
        render(<MorOgMedmorKunMorHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 49 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 61 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Din periode')).toBeInTheDocument();
        expect(screen.getByText('Termin')).toBeInTheDocument();

        const juni = hentMåned('Juni 2024');
        expect(juni.getByTestId('day:10;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juni, 'BLUE')).toBe(15);

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:1;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:2;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juli, 'BLUE')).toBe(23);

        const mai2025 = hentMåned('Mai 2025');
        expect(mai2025.getByTestId('day:16;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(mai2025, 'BLUE')).toBe(12);
    });

    it('skal vise korrekt data for fødsel - mor og medmor - kun medmor har rett fordi mor er ufør', async () => {
        render(<MorOgMedmorKunMedmorHarRettMorUfør.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 40 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 52 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        forventKunPerioderUtenAktivitetskrav();
        expect(screen.getByText('Termin')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:1;dayColor:NONE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:2;dayColor:NONE')).toBeInTheDocument();
        expect(antallDager(juli, 'GREENOUTLINE')).toBe(0);

        const august = hentMåned('August 2024');
        expect(august.getByTestId('day:9;dayColor:NONE')).toBeInTheDocument();
        expect(august.getByTestId('day:12;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(august, 'GREENOUTLINE')).toBe(15);

        const oktober = hentMåned('Oktober 2024');
        expect(oktober.getByTestId('day:1;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(oktober.getByTestId('day:31;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(oktober, 'GREENOUTLINE')).toBe(23);

        const desember = hentMåned('Desember 2024');
        expect(antallDager(desember, 'GREENOUTLINE')).toBe(0);
    });

    it('skal vise korrekt data for fødsel - mor og medmor - kun medmor har rett', async () => {
        render(<MorOgMedmorKunMedmorHarRettMorIngenAvDisse.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 40 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 52 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        forventKunPerioderUtenAktivitetskrav();
        expect(screen.getByText('Termin')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:1;dayColor:NONE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:2;dayColor:NONE')).toBeInTheDocument();
        expect(antallDager(juli, 'GREENOUTLINE')).toBe(0);

        const august = hentMåned('August 2024');
        expect(august.getByTestId('day:12;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(august, 'GREENOUTLINE')).toBe(15);

        const oktober = hentMåned('Oktober 2024');
        expect(oktober.getByTestId('day:1;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(oktober.getByTestId('day:18;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(oktober, 'GREENOUTLINE')).toBe(14);

        const november = hentMåned('November 2024');
        expect(antallDager(november, 'GREENOUTLINE')).toBe(0);
    });

    it('skal vise korrekt data for fødsel - mor søker og har rett', async () => {
        render(<BareMorSøkerOgHarRett.Component />);

        expect(await screen.findByText('Planen din')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 49 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 61 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Din periode')).toBeInTheDocument();
        expect(screen.getByText('Termin')).toBeInTheDocument();

        const juni = hentMåned('Juni 2024');
        expect(juni.getByTestId('day:10;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juni, 'BLUE')).toBe(15);

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:1;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:2;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juli, 'BLUE')).toBe(23);

        const mai2025 = hentMåned('Mai 2025');
        expect(mai2025.getByTestId('day:16;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(mai2025, 'BLUE')).toBe(12);
    });

    it('skal vise korrekt data for fødsel - far søker og har rett', async () => {
        render(<BareFarSøkerAleneOmOmsorg.Component />);

        expect(await screen.findByText('Planen din')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 46 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 58 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Din periode')).toBeInTheDocument();
        expect(screen.getByText('Termin')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:2;dayColor:GREEN')).toBeInTheDocument();
        expect(antallDager(juli, 'GREEN')).toBe(23);

        const mai2025 = hentMåned('Mai 2025');
        expect(antallDager(mai2025, 'GREEN')).toBe(12);
    });

    it('skal vise korrekt data for fødsel - far og far søker - begge har rett', async () => {
        render(<FarOgFarBeggeHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();
        expect(screen.getByText('Dere har oppgitt at dere begge har rett til foreldrepenger')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 40 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 52 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Dine foreldrepenger uten aktivitetskrav')).toBeInTheDocument();
        expect(screen.getByText('Termin')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:1;dayColor:GREENOUTLINE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:2;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(juli, 'GREENOUTLINE')).toBe(23);
    });

    it('skal vise korrekt data for fødsel - far og far søker - kun biologisk far har rett', async () => {
        render(<FarOgFarKunFarHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();
        expect(screen.getByText('Dere har oppgitt at kun én av dere har rett til foreldrepenger')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 40 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 52 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Dine foreldrepenger uten aktivitetskrav')).toBeInTheDocument();
        expect(screen.getByText('Termin')).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:1;dayColor:GREENOUTLINE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:2;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(juli, 'GREENOUTLINE')).toBe(23);
    });

    it('skal vise korrekt data for fødsel - far og far søker - kun medfar har rett', async () => {
        render(<FarOgFarKunMedfarHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();
        expect(screen.getByText('Dere har oppgitt at kun én av dere har rett til foreldrepenger')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 40 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 52 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(screen.queryByRole('slider')).not.toBeInTheDocument();

        expect(screen.getByText('Dine foreldrepenger uten aktivitetskrav')).toBeInTheDocument();
        expect(screen.getByText('Termin')).toBeInTheDocument();
        expect(screen.getAllByText('Barnehageplass')[0]).toBeInTheDocument();

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:1;dayColor:GREENOUTLINE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:2;dayColor:GREENOUTLINE')).toBeInTheDocument();
        expect(antallDager(juli, 'GREENOUTLINE')).toBe(23);
    });

    it('skal vise korrekt data for fødsel - barnet er født dagen etter termindato', async () => {
        render(<BarnetErFødtPlanleggerDagenEtterTermindato.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(screen.getByRole('radio', { name: '100 % i 49 uker', checked: true })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 61 uker + 1 dag', checked: false })).toBeInTheDocument();

        expect(hentFordelingPåSlider()).toEqual(['0 uker', '16 uker']);

        expect(screen.getByText('Mors periode')).toBeInTheDocument();
        expect(screen.getByText('Fars periode')).toBeInTheDocument();
        expect(screen.getByText('Fødsel')).toBeInTheDocument();
        expect(screen.getAllByText('Barnehageplass')[0]).toBeInTheDocument();

        const mars = hentMåned('Mars 2024');
        expect(mars.getByTestId('day:22;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(mars, 'BLUE')).toBe(6);

        const april = hentMåned('April 2024');
        expect(april.getByTestId('day:11;dayColor:BLUE')).toBeInTheDocument();
        expect(april.getByTestId('day:12;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(april.getByTestId('day:15;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(april, 'BLUE')).toBe(22);

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:25;dayColor:BLUE')).toBeInTheDocument();
        expect(juli.getByTestId('day:26;dayColor:GREEN')).toBeInTheDocument();
        expect(antallDager(juli, 'BLUE')).toBe(19);
        expect(antallDager(juli, 'GREEN')).toBe(4);

        const feb2025 = hentMåned('Februar 2025');
        expect(feb2025.getByTestId('day:27;dayColor:GREEN;with-icon')).toBeInTheDocument();
        expect(antallDager(feb2025, 'GREEN')).toBe(19);
    });

    it('skal endre dekningsgrad til 80%', async () => {
        render(<MorOgFarBeggeHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        await userEvent.click(screen.getByText('80 % i 61 uker + 1 dag'));

        expect(screen.getByRole('radio', { name: '100 % i 49 uker', checked: false })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: '80 % i 61 uker + 1 dag', checked: true })).toBeInTheDocument();

        expect(hentFordelingPåSlider()).toEqual(['0 uker', '20 uker']);

        expect(screen.getByText('Mors periode')).toBeInTheDocument();
        expect(screen.getByText('Fars periode')).toBeInTheDocument();
        expect(screen.getByText('Termin')).toBeInTheDocument();
        expect(screen.getAllByText('Barnehageplass')[0]).toBeInTheDocument();

        const juni = hentMåned('Juni 2024');
        expect(antallDager(juni, 'BLUE')).toBe(15);

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:1;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:2;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juli, 'BLUE')).toBe(23);

        const nov = hentMåned('November 2024');
        expect(nov.getByTestId('day:8;dayColor:BLUE')).toBeInTheDocument();
        expect(nov.getByTestId('day:11;dayColor:GREEN')).toBeInTheDocument();
        expect(antallDager(nov, 'BLUE')).toBe(6);
        expect(antallDager(nov, 'GREEN')).toBe(15);
    });

    it('skal endre fordeling av fellesperiode sånn at de får 8 uker hver', async () => {
        const utils = render(<MorOgFarBeggeHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        // Endrer fordelingen med slideren til 8 uker hver (40 dager)
        await endreFordelingMedSlider(utils, 40);

        expect(hentFordelingPåSlider()).toEqual(['8 uker', '8 uker']);

        expect(screen.getByText('Mors periode')).toBeInTheDocument();
        expect(screen.getByText('Fars periode')).toBeInTheDocument();
        expect(screen.getByText('Termin')).toBeInTheDocument();
        expect(screen.getAllByText('Barnehageplass')[0]).toBeInTheDocument();

        const juni = hentMåned('Juni 2024');
        expect(antallDager(juni, 'BLUE')).toBe(15);

        const juli = hentMåned('Juli 2024');
        expect(juli.getByTestId('day:1;dayColor:BLUE;with-icon')).toBeInTheDocument();
        expect(juli.getByTestId('day:2;dayColor:BLUE')).toBeInTheDocument();
        expect(juli.getByTestId('day:31;dayColor:BLUE')).toBeInTheDocument();
        expect(antallDager(juli, 'BLUE')).toBe(23);

        const desember = hentMåned('Desember 2024');
        expect(desember.getByTestId('day:6;dayColor:BLUE')).toBeInTheDocument();
        expect(desember.getByTestId('day:9;dayColor:GREEN')).toBeInTheDocument();
        expect(antallDager(desember, 'BLUE')).toBe(5);
        expect(antallDager(desember, 'GREEN')).toBe(17);

        const mai2025 = hentMåned('Mai 2025');
        expect(antallDager(mai2025, 'GREEN')).toBe(12);
    });

    it('skal oppdatere data i url-en med ny dekningsgrad og fordeling', async () => {
        history.replaceState(null, '', '/');
        const utils = render(<MorOgFarBeggeHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        await userEvent.click(screen.getByText('80 % i 61 uker + 1 dag'));

        expect(hentDataFraUrl()).toMatchObject({
            HVOR_LANG_PERIODE: { dekningsgrad: '80' },
            FORDELING: { antallDagerSøker1: 0 },
        });

        await endreFordelingMedSlider(utils, 46);

        expect(hentDataFraUrl()).toMatchObject({
            HVOR_LANG_PERIODE: { dekningsgrad: '80' },
            FORDELING: { antallDagerSøker1: 46 },
        });
        expect(hentDataFraUrl()).toHaveProperty('HVEM_PLANLEGGER', { type: 'morOgFar' });
    });

    it('Skal ikke vise ekstra dag info når det ikke er restdager', async () => {
        // Med 1 barn og 100 % dekningsgrad er det 16 uker = 80 dager, ingen restdager
        render(<MorOgFarBeggeHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(
            screen.queryByText(/ekstra dag.*med fellesperiode vil legge seg inn i planen automatisk/i),
        ).not.toBeInTheDocument();
    });

    it('Skal vise melding om én ekstra dag når det er 1 restdag', async () => {
        // 80% med 1 barn har 101 dager fellesperiode = 20 uker + 1 dag
        const originalArgs = MorOgFarBeggeHarRett.composed.args;
        render(
            <MorOgFarBeggeHarRett.Component
                {...originalArgs}
                hvorLangPeriode={{
                    dekningsgrad: '80',
                }}
            />,
        );

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(
            screen.getByText(
                'Den ene ekstra dagen med fellesperiode vil legge seg inn i planen automatisk. ' +
                    'Hvis du ønsker en annen fordeling, kan du endre dette nedenfor.',
            ),
        ).toBeInTheDocument();
    });

    it('Skal vise melding om flere ekstra dager når det er 2+ restdager', async () => {
        // 80% med 2 barn har 207 dager fellesperiode = 41 uker + 2 dager
        const originalArgs = MorOgFarBeggeHarRett.composed.args;
        render(
            <MorOgFarBeggeHarRett.Component
                {...originalArgs}
                omBarnet={{
                    erFødsel: true,
                    erBarnetFødt: false,
                    termindato: '2024-07-01',
                    antallBarn: '2',
                }}
                hvorLangPeriode={{
                    dekningsgrad: '80',
                }}
                stønadskvoter={{
                    '80': {
                        kontoer: DELT_UTTAK_80_TO_BARN,
                        minsteretter: { farRundtFødsel: 10, toTette: 0 },
                    },
                    '100': {
                        kontoer: DELT_UTTAK_100_TO_BARN,
                        minsteretter: { farRundtFødsel: 10, toTette: 0 },
                    },
                }}
            />,
        );

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        expect(
            screen.getByText(
                'De ekstra dagene med fellesperiode vil legge seg inn i planen automatisk. ' +
                    'Hvis du ønsker en annen fordeling, kan du endre dette nedenfor.',
            ),
        ).toBeInTheDocument();
    });

    it('Skal vise datoer for fordeling i slider-komponent', async () => {
        const utils = render(<MorOgFarBeggeHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        // Finn slideren ved å bruke aria-labelledby
        const slider = screen.getByRole('slider', { name: /fordeling/i });
        const sliderContainer = slider.closest('.aksel-vstack') as HTMLElement;

        // Sjekker initielle datoer (0 uker til søker 1) innenfor slider-containeren
        expect(within(sliderContainer).getByText('10. juni 2024 – 11. okt. 2024')).toBeInTheDocument();
        expect(within(sliderContainer).getByText('14. okt. 2024 – 16. mai 2025')).toBeInTheDocument();

        // Endrer fordeling til 8 uker til søker 1
        await endreFordelingMedSlider(utils, 40);

        // Verifiserer at datoene er oppdatert innenfor slider-containeren
        expect(within(sliderContainer).getByText('10. juni 2024 – 6. des. 2024')).toBeInTheDocument();
        expect(within(sliderContainer).getByText('9. des. 2024 – 16. mai 2025')).toBeInTheDocument();
    });

    it('Skal vise kort datoformat (dd.mm.yy) innenfor mobil-container (aksel-responsive__below--sm)', async () => {
        render(<MorOgFarBeggeHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        const mobilContainere = document.querySelectorAll('.aksel-responsive__below--sm');

        const kortDatoerPeriode1 = [...mobilContainere].some((el) => el.textContent?.includes('10.06.24 – 11.10.24'));
        const kortDatoerPeriode2 = [...mobilContainere].some((el) => el.textContent?.includes('14.10.24 – 16.05.25'));

        expect(kortDatoerPeriode1).toBe(true);
        expect(kortDatoerPeriode2).toBe(true);
    });

    it('Skal vise langt datoformat (d. MMM yyyy) innenfor desktop-container (aksel-responsive__above--sm)', async () => {
        render(<MorOgFarBeggeHarRett.Component />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        const desktopContainere = document.querySelectorAll('.aksel-responsive__above--sm');

        const langtDatoerPeriode1 = [...desktopContainere].some((el) =>
            el.textContent?.includes('10. juni 2024 – 11. okt. 2024'),
        );
        const langtDatoerPeriode2 = [...desktopContainere].some((el) =>
            el.textContent?.includes('14. okt. 2024 – 16. mai 2025'),
        );

        expect(langtDatoerPeriode1).toBe(true);
        expect(langtDatoerPeriode2).toBe(true);
    });

    it('skal lagre planforslaget til context ved navigering til oppsummering uten at brukeren har gjort endringer', async () => {
        const { useNavigate } = await import('react-router');
        const navigateMock = vi.fn();
        vi.mocked(useNavigate).mockReturnValue(navigateMock);

        const gåTilNesteSide = vi.fn();
        render(<MorOgFarBeggeHarRett.Component gåTilNesteSide={gåTilNesteSide} />);

        expect(await screen.findByText('Planen deres')).toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Oppsummering' }));

        const uttaksplanDispatch = gåTilNesteSide.mock.calls.find(
            ([action]) => action.key === 'UTTAKSPLAN' && action.type === 'update',
        )?.[0];

        expect(uttaksplanDispatch).toBeDefined();
        expect(Array.isArray(uttaksplanDispatch.data)).toBe(true);
        expect(uttaksplanDispatch.data.length).toBeGreaterThan(0);

        expect(navigateMock).toHaveBeenCalledWith(expect.stringMatching(PlanleggerRoutes.OPPSUMMERING));

        const [url] = navigateMock.mock.calls.at(-1) as [string];
        const data = JSON.parse(
            decompressFromUrl(new URL(url, location.origin).searchParams.get('data') ?? '') ?? '{}',
        );
        expect(data.HVEM_PLANLEGGER).toEqual({ type: 'morOgFar' });
        expect(data.UTTAKSPLAN).toBeDefined();
    });
});
