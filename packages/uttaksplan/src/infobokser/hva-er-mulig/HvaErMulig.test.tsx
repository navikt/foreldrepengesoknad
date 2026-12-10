import { render, screen } from '@testing-library/react';

import * as stories from './HvaErMulig.stories';

const {
    FødselMorOgFarBeggeHarRett,
    FødselMorOgMedmorBeggeHarRett,
    FødselMorOgFarKunMorHarRett,
    FødselMorOgFarKunFarHarRett,
    FødselFarOgFarKunFar1HarRett,
    FødselFarOgFarKunEnAvDemHarRettSøkerErFarMedmor,
    FødselFarOgFarBeggeHarRett,
    FødselAleneforsørgerMor,
    FødselAleneforsørgerFar,
    FødselMorOgMedmorKunMedmorHarRett,
    FødselMorOgMedmorKunMorHarRett,
    AdopsjonMorOgFarBeggeHarRett,
    FødselMorOgFarBeggeHarRettTvilling,
} = stories;

describe('<HvaErMulig>', () => {
    it('skal gi kortet et tilgjengelig navn fra den synlige tittelen', async () => {
        render(<FødselMorOgFarBeggeHarRett.Component />);
        expect(await screen.findByRole('region', { name: 'Hva er mulig å endre i søknaden' })).toBeInTheDocument();
    });

    it('skal vise info for mor og far fødsel hvor begge har rett', async () => {
        render(<FødselMorOgFarBeggeHarRett.Component />);
        expect(await screen.findByText('Hva er mulig å endre i søknaden')).toBeInTheDocument();

        expect(screen.getByText('Det er mye du kan endre på i planen')).toBeInTheDocument();
        expect(screen.getByText('Dette kan du ikke endre:')).toBeInTheDocument();
        expect(screen.getByText('Tre uker før termin:')).toBeInTheDocument();
        expect(screen.getByText('Seks uker etter fødsel:')).toBeInTheDocument();
        expect(screen.getByText('Legge til ferie')).toBeInTheDocument();
        expect(screen.getByText('Når far tar fellesperiode')).toBeInTheDocument();
        expect(screen.getByText('Jobbe samtidig')).toBeInTheDocument();
        expect(screen.getByText('Foreldrepenger samtidig')).toBeInTheDocument();
        expect(screen.getByText('2 uker rundt fødsel:')).toBeInTheDocument();
        expect(screen.getByText('Opptil 100 %:')).toBeInTheDocument();
        expect(screen.getByText('Til sammen 100 %:')).toBeInTheDocument();
        expect(screen.getByText('Opptil 150 %:')).toBeInTheDocument();
    });

    it('skal vise info for mor og far fødsel hvor kun mor har rett', async () => {
        render(<FødselMorOgFarKunMorHarRett.Component />);
        expect(await screen.findByText('Hva er mulig å endre i søknaden')).toBeInTheDocument();

        expect(screen.getByText('Det er mye du kan endre på i planen')).toBeInTheDocument();
        expect(screen.getByText('Dette kan du ikke endre:')).toBeInTheDocument();
        expect(screen.getByText('Tre uker før termin:')).toBeInTheDocument();
        expect(screen.getByText('Seks uker etter fødsel:')).toBeInTheDocument();
        expect(screen.getByText('Legge til ferie')).toBeInTheDocument();
        expect(screen.getByText('Jobbe samtidig')).toBeInTheDocument();
        expect(screen.queryByText('Foreldrepenger samtidig')).not.toBeInTheDocument();
        expect(screen.queryByText('2 uker rundt fødsel:')).not.toBeInTheDocument();
        expect(screen.queryByText('Opptil 100 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Til sammen 100 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Opptil 150 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Når far tar fellesperiode')).not.toBeInTheDocument();
    });

    it('skal vise info for mor og far fødsel hvor kun far har rett', async () => {
        render(<FødselMorOgFarKunFarHarRett.Component />);
        expect(await screen.findByText('Hva er mulig å endre i søknaden')).toBeInTheDocument();

        expect(screen.getByText('Det er mye du kan endre på i planen')).toBeInTheDocument();

        expect(screen.queryByText('Dette kan du ikke endre:')).not.toBeInTheDocument();
        expect(screen.queryByText('Tre uker før termin:')).not.toBeInTheDocument();
        expect(screen.queryByText('Seks uker etter fødsel:')).not.toBeInTheDocument();

        expect(screen.getByText('To uker rundt fødsel')).toBeInTheDocument();
        expect(screen.getByText(/Far får ofte permisjon dekket de første to ukene ved fødsel/)).toBeInTheDocument();

        expect(screen.getByText('Legge til ferie')).toBeInTheDocument();
        expect(screen.getByText(/må du enten:/)).toBeInTheDocument();
        expect(screen.getByText(/legge til pause om mor fyller aktivitetskravet/)).toBeInTheDocument();
        expect(screen.getByText(/la planen stå tom når du har ferie/)).toBeInTheDocument();
        expect(screen.getByText('Legg til pause')).toBeInTheDocument();

        expect(screen.getByText('Foreldrepenger uten aktivitetskrav')).toBeInTheDocument();
        expect(screen.queryByText(/mor som føder er i aktivitet/)).not.toBeInTheDocument();
        expect(screen.getByText('Foreldrepenger med aktivitetskrav')).toBeInTheDocument();
        expect(screen.getByText(/Perioden med aktivitetskrav starter/)).toBeInTheDocument();

        expect(screen.getByText('Jobbe samtidig')).toBeInTheDocument();
        expect(screen.queryByText('Foreldrepenger samtidig')).not.toBeInTheDocument();
        expect(screen.queryByText('2 uker rundt fødsel:')).not.toBeInTheDocument();
        expect(screen.queryByText('Opptil 100 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Til sammen 100 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Opptil 150 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Når far tar fellesperiode')).not.toBeInTheDocument();
    });

    it('skal vise info for mor og far fødsel hvor begge har rett - tvilling og trilling', async () => {
        render(<FødselMorOgFarBeggeHarRettTvilling.Component />);
        expect(await screen.findByText('Hva er mulig å endre i søknaden')).toBeInTheDocument();

        expect(screen.getByText('Det er mye du kan endre på i planen')).toBeInTheDocument();
        expect(screen.getByText('Dette kan du ikke endre:')).toBeInTheDocument();
        expect(screen.getByText('Tre uker før termin:')).toBeInTheDocument();
        expect(screen.getByText('Seks uker etter fødsel:')).toBeInTheDocument();
        expect(screen.getByText('Legge til ferie')).toBeInTheDocument();
        expect(screen.getByText('Når far tar fellesperiode')).toBeInTheDocument();
        expect(screen.getByText('Jobbe samtidig')).toBeInTheDocument();
        expect(screen.getByText('Foreldrepenger samtidig')).toBeInTheDocument();
        expect(screen.getByText('2 uker rundt fødsel:')).toBeInTheDocument();
        expect(screen.getByText('Flerbarnsdager opptil 200 %:')).toBeInTheDocument();
        expect(screen.getByText('Opptil 100 %:')).toBeInTheDocument();
        expect(screen.getByText('Til sammen 100 %:')).toBeInTheDocument();
        expect(screen.getByText('Opptil 150 %:')).toBeInTheDocument();
    });

    it('skal vise info for mor og medmor fødsel hvor begge har rett', async () => {
        render(<FødselMorOgMedmorBeggeHarRett.Component />);
        expect(await screen.findByText('Hva er mulig å endre i søknaden')).toBeInTheDocument();

        expect(screen.getByText('Det er mye du kan endre på i planen')).toBeInTheDocument();
        expect(screen.getByText('Dette kan du ikke endre:')).toBeInTheDocument();
        expect(screen.getByText('Tre uker før termin:')).toBeInTheDocument();
        expect(screen.getByText('Seks uker etter fødsel:')).toBeInTheDocument();
        expect(screen.getByText('Legge til ferie')).toBeInTheDocument();
        expect(screen.getByText('Når medmor tar fellesperiode')).toBeInTheDocument();
        expect(screen.getByText('Jobbe samtidig')).toBeInTheDocument();
        expect(screen.getByText('Foreldrepenger samtidig')).toBeInTheDocument();
        expect(screen.getByText('2 uker rundt fødsel:')).toBeInTheDocument();
        expect(screen.getByText('Opptil 100 %:')).toBeInTheDocument();
        expect(screen.getByText('Til sammen 100 %:')).toBeInTheDocument();
        expect(screen.getByText('Opptil 150 %:')).toBeInTheDocument();
    });

    it('skal vise info for mor og medmor fødsel hvor kun mor har rett', async () => {
        render(<FødselMorOgMedmorKunMorHarRett.Component />);
        expect(await screen.findByText('Hva er mulig å endre i søknaden')).toBeInTheDocument();

        expect(screen.getByText('Det er mye du kan endre på i planen')).toBeInTheDocument();
        expect(screen.getByText('Dette kan du ikke endre:')).toBeInTheDocument();
        expect(screen.getByText('Tre uker før termin:')).toBeInTheDocument();
        expect(screen.getByText('Seks uker etter fødsel:')).toBeInTheDocument();
        expect(screen.getByText('Legge til ferie')).toBeInTheDocument();
        expect(screen.getByText('Jobbe samtidig')).toBeInTheDocument();
        expect(screen.queryByText('Foreldrepenger samtidig')).not.toBeInTheDocument();
        expect(screen.queryByText('2 uker rundt fødsel:')).not.toBeInTheDocument();
        expect(screen.queryByText('Opptil 100 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Til sammen 100 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Opptil 150 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Når medmor tar fellesperiode')).not.toBeInTheDocument();
    });

    it('skal vise info for mor og medmor fødsel hvor kun medmor har rett', async () => {
        render(<FødselMorOgMedmorKunMedmorHarRett.Component />);
        expect(await screen.findByText('Hva er mulig å endre i søknaden')).toBeInTheDocument();

        expect(screen.getByText('Det er mye du kan endre på i planen')).toBeInTheDocument();

        expect(screen.queryByText('Dette kan du ikke endre:')).not.toBeInTheDocument();
        expect(screen.queryByText('Tre uker før termin:')).not.toBeInTheDocument();
        expect(screen.queryByText('Seks uker etter fødsel:')).not.toBeInTheDocument();

        expect(screen.getByText('To uker rundt fødsel')).toBeInTheDocument();
        expect(screen.getByText(/Medmor får ofte permisjon dekket de første to ukene ved fødsel/)).toBeInTheDocument();

        expect(screen.getByText('Legge til ferie')).toBeInTheDocument();
        expect(screen.getByText(/må du enten:/)).toBeInTheDocument();
        expect(screen.getByText(/legge til pause om mor som føder fyller aktivitetskravet/)).toBeInTheDocument();
        expect(screen.getByText(/la planen stå tom når du har ferie/)).toBeInTheDocument();
        expect(screen.getByText('Legg til pause')).toBeInTheDocument();
        expect(screen.getByText('Foreldrepenger uten aktivitetskrav')).toBeInTheDocument();
        expect(screen.getByText(/mor som føder er i aktivitet/)).toBeInTheDocument();
        expect(screen.getByText('Foreldrepenger med aktivitetskrav')).toBeInTheDocument();
        expect(screen.getByText(/Perioden med aktivitetskrav starter/)).toBeInTheDocument();

        expect(screen.getByText('Jobbe samtidig')).toBeInTheDocument();
        expect(screen.queryByText('Foreldrepenger samtidig')).not.toBeInTheDocument();
        expect(screen.queryByText('2 uker rundt fødsel:')).not.toBeInTheDocument();
        expect(screen.queryByText('Opptil 100 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Til sammen 100 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Opptil 150 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Når medmor tar fellesperiode')).not.toBeInTheDocument();
    });

    it('skal vise info for far og far fødsel hvor begge har rett', async () => {
        render(<FødselFarOgFarBeggeHarRett.Component />);
        expect(await screen.findByText('Hva er mulig å endre i søknaden')).toBeInTheDocument();

        expect(screen.getByText('Det er mye du kan endre på i planen')).toBeInTheDocument();
        expect(screen.getByText('To uker rundt fødsel')).toBeInTheDocument();
        expect(screen.getByText(/Fedre får ofte permisjon dekket/)).toBeInTheDocument();
        expect(screen.getByText('Legge til ferie')).toBeInTheDocument();
        expect(screen.getByText('Jobbe samtidig')).toBeInTheDocument();

        expect(screen.getByText('Foreldrepenger samtidig')).toBeInTheDocument();
        expect(screen.getByText(/Dere kan ha foreldrepenger/)).toBeInTheDocument();

        expect(screen.queryByText('2 uker rundt fødsel:')).not.toBeInTheDocument();
        expect(screen.queryByText('Opptil 100 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Til sammen 100 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Opptil 150 %:')).not.toBeInTheDocument();

        expect(screen.queryByText('Dette kan du ikke endre:')).not.toBeInTheDocument();
        expect(screen.queryByText('Tre uker før termin:')).not.toBeInTheDocument();
        expect(screen.queryByText('Seks uker etter fødsel:')).not.toBeInTheDocument();
        expect(screen.queryByText('Når medmor tar fellesperiode')).not.toBeInTheDocument();
    });

    it('skal vise info for far og far fødsel hvor kun far1 har rett', async () => {
        render(<FødselFarOgFarKunFar1HarRett.Component />);

        expect(await screen.findByText('Hva er mulig å endre i søknaden')).toBeInTheDocument();

        expect(screen.getByText('Det er mye du kan endre på i planen')).toBeInTheDocument();
        expect(screen.getByText('To uker rundt fødsel')).toBeInTheDocument();
        expect(screen.getByText(/Fedre får ofte permisjon/)).toBeInTheDocument();
        expect(screen.getByText('Legge til ferie')).toBeInTheDocument();
        expect(screen.getByText('Jobbe samtidig')).toBeInTheDocument();

        expect(screen.queryByText('Legg til pause')).not.toBeInTheDocument();
        expect(screen.queryByText('Foreldrepenger samtidig')).not.toBeInTheDocument();
        expect(screen.queryByText('Dette kan du ikke endre:')).not.toBeInTheDocument();
        expect(screen.queryByText('Tre uker før termin:')).not.toBeInTheDocument();
        expect(screen.queryByText('Seks uker etter fødsel:')).not.toBeInTheDocument();
        expect(screen.queryByText('Når medmor tar fellesperiode')).not.toBeInTheDocument();
        expect(screen.queryByText('2 uker rundt fødsel:')).not.toBeInTheDocument();
        expect(screen.queryByText('Opptil 100 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Til sammen 100 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Opptil 150 %:')).not.toBeInTheDocument();
    });

    // Regresjonstest for den reelle produksjonskombinasjonen (UttaksplanSteg.tsx):
    // søker settes til 'FAR_MEDMOR' basert på innlogget parts rolle, uavhengig av
    // erFarOgFar. Denne skal gi samme innhold som far1-testen over, IKKE
    // mor-spesifikt innhold (Legg til pause, aktivitetskrav-tekster o.l.).
    it('skal vise info for far og far fødsel hvor kun én har rett og søker er FAR_MEDMOR', async () => {
        render(<FødselFarOgFarKunEnAvDemHarRettSøkerErFarMedmor.Component />);

        expect(await screen.findByText('Hva er mulig å endre i søknaden')).toBeInTheDocument();

        expect(screen.getByText('Det er mye du kan endre på i planen')).toBeInTheDocument();
        expect(screen.getByText('To uker rundt fødsel')).toBeInTheDocument();
        expect(screen.getByText(/Fedre får ofte permisjon/)).toBeInTheDocument();
        expect(screen.getByText('Legge til ferie')).toBeInTheDocument();
        expect(screen.getByText('Jobbe samtidig')).toBeInTheDocument();

        expect(screen.queryByText('Legg til pause')).not.toBeInTheDocument();
        expect(screen.queryByText('Foreldrepenger uten aktivitetskrav')).not.toBeInTheDocument();
        expect(screen.queryByText('Foreldrepenger med aktivitetskrav')).not.toBeInTheDocument();
        expect(screen.queryByText('Foreldrepenger samtidig')).not.toBeInTheDocument();
        expect(screen.queryByText('Dette kan du ikke endre:')).not.toBeInTheDocument();
        expect(screen.queryByText('Tre uker før termin:')).not.toBeInTheDocument();
        expect(screen.queryByText('Seks uker etter fødsel:')).not.toBeInTheDocument();
        expect(screen.queryByText('Når medmor tar fellesperiode')).not.toBeInTheDocument();
    });

    it('skal vise info for aleneforsørger mor fødsel', async () => {
        render(<FødselAleneforsørgerMor.Component />);

        expect(await screen.findByText('Hva er mulig å endre i søknaden')).toBeInTheDocument();

        expect(screen.getByText('Det er mye du kan endre på i planen')).toBeInTheDocument();
        expect(screen.getByText('Dette kan du ikke endre:')).toBeInTheDocument();
        expect(screen.getByText('Tre uker før termin:')).toBeInTheDocument();
        expect(screen.getByText('Seks uker etter fødsel:')).toBeInTheDocument();
        expect(screen.getByText('Legge til ferie')).toBeInTheDocument();
        expect(screen.getByText('Jobbe samtidig')).toBeInTheDocument();

        expect(screen.queryByText('Foreldrepenger samtidig')).not.toBeInTheDocument();
        expect(screen.queryByText('2 uker rundt fødsel:')).not.toBeInTheDocument();
        expect(screen.queryByText('Opptil 100 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Til sammen 100 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Opptil 150 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Når far tar fellesperiode')).not.toBeInTheDocument();
    });

    it('skal vise info for aleneforsørger far fødsel', async () => {
        render(<FødselAleneforsørgerFar.Component />);

        expect(await screen.findByText('Hva er mulig å endre i søknaden')).toBeInTheDocument();

        expect(screen.getByText('Det er mye du kan endre på i planen')).toBeInTheDocument();

        expect(screen.queryByText('Dette kan du ikke endre:')).not.toBeInTheDocument();
        expect(screen.queryByText('Tre uker før termin:')).not.toBeInTheDocument();
        expect(screen.queryByText('Seks uker etter fødsel:')).not.toBeInTheDocument();

        expect(screen.getByText('To uker rundt fødsel')).toBeInTheDocument();
        expect(screen.getByText(/Far får ofte permisjon dekket de første to ukene ved fødsel/)).toBeInTheDocument();

        expect(screen.getByText('Legge til ferie')).toBeInTheDocument();
        expect(screen.queryByText(/må du enten:/)).not.toBeInTheDocument();
        expect(screen.queryByText(/legge til pause om mor fyller aktivitetskravet/)).not.toBeInTheDocument();
        expect(screen.getByText(/Hvis du vil ha ferie i stedet for foreldrepenger/)).toBeInTheDocument();
        expect(screen.queryByText('Legg til pause')).not.toBeInTheDocument();

        expect(screen.getByText('Foreldrepenger uten aktivitetskrav')).toBeInTheDocument();
        expect(screen.getByText('Foreldrepenger med aktivitetskrav')).toBeInTheDocument();

        expect(screen.getByText('Jobbe samtidig')).toBeInTheDocument();
        expect(screen.queryByText('Foreldrepenger samtidig')).not.toBeInTheDocument();
        expect(screen.queryByText('2 uker rundt fødsel:')).not.toBeInTheDocument();
        expect(screen.queryByText('Opptil 100 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Til sammen 100 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Opptil 150 %:')).not.toBeInTheDocument();
        expect(screen.queryByText('Når far tar fellesperiode')).not.toBeInTheDocument();
    });

    it('skal vise info for mor og far adopsjon hvor begge har rett', async () => {
        render(<AdopsjonMorOgFarBeggeHarRett.Component />);
        expect(await screen.findByText('Hva er mulig å endre i søknaden')).toBeInTheDocument();

        expect(screen.getByText('Det er mye du kan endre på i planen')).toBeInTheDocument();
        expect(screen.queryByText('Dette kan du ikke endre:')).not.toBeInTheDocument();
        expect(screen.queryByText('Tre uker før termin:')).not.toBeInTheDocument();
        expect(screen.queryByText('Seks uker etter fødsel:')).not.toBeInTheDocument();
        expect(screen.getByText('Legge til ferie')).toBeInTheDocument();
        expect(screen.getByText('Når far tar fellesperiode')).toBeInTheDocument();
        expect(screen.getByText('Jobbe samtidig')).toBeInTheDocument();
        expect(screen.getByText('Foreldrepenger samtidig')).toBeInTheDocument();
        expect(screen.queryByText('2 uker rundt fødsel:')).not.toBeInTheDocument();
        expect(screen.getByText('Opptil 100 %:')).toBeInTheDocument();
        expect(screen.getByText('Til sammen 100 %:')).toBeInTheDocument();
        expect(screen.getByText('Opptil 150 %:')).toBeInTheDocument();
    });
});
