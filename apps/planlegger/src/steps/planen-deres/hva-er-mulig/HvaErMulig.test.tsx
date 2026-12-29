import { render, screen } from '@testing-library/react';

import * as stories from './HvaErMulig.stories';

const {
    FødselMorOgFarBeggeHarRett,
    FødselMorOgMedmorBeggeHarRett,
    FødselMorOgFarKunMorHarRett,
    FødselMorOgFarKunFarHarRett,
    FødselFarOgFarKunFar1HarRett,
    FødselFarOgFarBeggeHarRett,
    FødselAleneforsørgerMor,
    FødselMorOgMedmorKunMedmorHarRett,
    FødselMorOgMedmorKunMorHarRett,
    AdopsjonMorOgFarBeggeHarRett,
    FødselMorOgFarBeggeHarRettTvilling,
} = stories;

const ALLE_PUNKTER = [
    'Dette kan du ikke endre:',
    'Tre uker før termin:',
    'Seks uker etter fødsel:',
    'To uker rundt fødsel',
    'Legge til ferie',
    'Når far tar fellesperiode',
    'Når medmor tar fellesperiode',
    'Jobbe samtidig',
    'Foreldrepenger samtidig',
    '2 uker rundt fødsel:',
    'Flerbarnsdager opptil 200 %:',
    'Opptil 100 %:',
    'Til sammen 100 %:',
    'Opptil 150 %:',
    'Foreldrepenger uten aktivitetskrav',
    'Foreldrepenger med aktivitetskrav',
];

const hentSynligePunkter = () => ALLE_PUNKTER.filter((punkt) => screen.queryByText(punkt));

describe('<HvaErMulig>', () => {
    it('skal gi kortet et tilgjengelig navn fra den synlige tittelen', async () => {
        render(<FødselMorOgFarBeggeHarRett.Component />);
        expect(await screen.findByRole('region', { name: 'Hva er mulig å endre i søknaden' })).toBeInTheDocument();
        expect(screen.getByText('Det er mye du kan endre på i planen')).toBeInTheDocument();
    });

    it('skal vise info for mor og far fødsel hvor begge har rett', () => {
        render(<FødselMorOgFarBeggeHarRett.Component />);

        expect(hentSynligePunkter()).toEqual([
            'Dette kan du ikke endre:',
            'Tre uker før termin:',
            'Seks uker etter fødsel:',
            'Legge til ferie',
            'Når far tar fellesperiode',
            'Jobbe samtidig',
            'Foreldrepenger samtidig',
            '2 uker rundt fødsel:',
            'Opptil 100 %:',
            'Til sammen 100 %:',
            'Opptil 150 %:',
        ]);
    });

    it('skal vise info for mor og far fødsel hvor kun mor har rett', () => {
        render(<FødselMorOgFarKunMorHarRett.Component />);

        expect(hentSynligePunkter()).toEqual([
            'Dette kan du ikke endre:',
            'Tre uker før termin:',
            'Seks uker etter fødsel:',
            'Legge til ferie',
            'Jobbe samtidig',
        ]);
    });

    it('skal vise info for mor og far fødsel hvor kun far har rett', () => {
        render(<FødselMorOgFarKunFarHarRett.Component />);

        expect(hentSynligePunkter()).toEqual([
            'To uker rundt fødsel',
            'Legge til ferie',
            'Foreldrepenger uten aktivitetskrav',
            'Foreldrepenger med aktivitetskrav',
        ]);
        expect(screen.queryByText(/mor som føder er i aktivitet/)).not.toBeInTheDocument();
        expect(screen.getByText(/Mor må være i/)).toBeInTheDocument();
    });

    it('skal vise info for mor og far fødsel hvor begge har rett - tvilling og trilling', () => {
        render(<FødselMorOgFarBeggeHarRettTvilling.Component />);

        expect(hentSynligePunkter()).toEqual([
            'Dette kan du ikke endre:',
            'Tre uker før termin:',
            'Seks uker etter fødsel:',
            'Legge til ferie',
            'Når far tar fellesperiode',
            'Jobbe samtidig',
            'Foreldrepenger samtidig',
            '2 uker rundt fødsel:',
            'Flerbarnsdager opptil 200 %:',
            'Opptil 100 %:',
            'Til sammen 100 %:',
            'Opptil 150 %:',
        ]);
    });

    it('skal vise info for mor og medmor fødsel hvor begge har rett', () => {
        render(<FødselMorOgMedmorBeggeHarRett.Component />);

        expect(hentSynligePunkter()).toEqual([
            'Dette kan du ikke endre:',
            'Tre uker før termin:',
            'Seks uker etter fødsel:',
            'Legge til ferie',
            'Når medmor tar fellesperiode',
            'Jobbe samtidig',
            'Foreldrepenger samtidig',
            '2 uker rundt fødsel:',
            'Opptil 100 %:',
            'Til sammen 100 %:',
            'Opptil 150 %:',
        ]);
    });

    it('skal vise info for mor og medmor fødsel hvor kun mor har rett', () => {
        render(<FødselMorOgMedmorKunMorHarRett.Component />);

        expect(hentSynligePunkter()).toEqual([
            'Dette kan du ikke endre:',
            'Tre uker før termin:',
            'Seks uker etter fødsel:',
            'Legge til ferie',
            'Jobbe samtidig',
        ]);
    });

    it('skal vise info for mor og medmor fødsel hvor kun medmor har rett', () => {
        render(<FødselMorOgMedmorKunMedmorHarRett.Component />);

        expect(hentSynligePunkter()).toEqual([
            'To uker rundt fødsel',
            'Legge til ferie',
            'Foreldrepenger uten aktivitetskrav',
            'Foreldrepenger med aktivitetskrav',
        ]);
        expect(screen.getByText(/mor som føder er i aktivitet/)).toBeInTheDocument();
        expect(screen.getByText(/Mor som føder/)).toBeInTheDocument();
    });

    it('skal vise info for far og far fødsel hvor begge har rett', () => {
        render(<FødselFarOgFarBeggeHarRett.Component />);

        expect(hentSynligePunkter()).toEqual([
            'To uker rundt fødsel',
            'Legge til ferie',
            'Jobbe samtidig',
            'Foreldrepenger samtidig',
        ]);
        expect(screen.getByText(/Fedre får ofte permisjon dekket/)).toBeInTheDocument();
        expect(screen.getByText(/Dere kan ha foreldrepenger/)).toBeInTheDocument();
    });

    it('skal vise info for far og far fødsel hvor kun far1 har rett', () => {
        render(<FødselFarOgFarKunFar1HarRett.Component />);

        expect(hentSynligePunkter()).toEqual(['To uker rundt fødsel', 'Legge til ferie', 'Jobbe samtidig']);
        expect(screen.getByText(/Fedre får ofte permisjon/)).toBeInTheDocument();
    });

    it('skal vise info for aleneforsørger mor fødsel', () => {
        render(<FødselAleneforsørgerMor.Component />);

        expect(hentSynligePunkter()).toEqual([
            'Dette kan du ikke endre:',
            'Tre uker før termin:',
            'Seks uker etter fødsel:',
            'Legge til ferie',
            'Jobbe samtidig',
        ]);
    });

    it('skal vise info for mor og far adopsjon hvor begge har rett', () => {
        render(<AdopsjonMorOgFarBeggeHarRett.Component />);

        expect(hentSynligePunkter()).toEqual([
            'Legge til ferie',
            'Når far tar fellesperiode',
            'Jobbe samtidig',
            'Foreldrepenger samtidig',
            'Opptil 100 %:',
            'Til sammen 100 %:',
            'Opptil 150 %:',
        ]);
    });
});
