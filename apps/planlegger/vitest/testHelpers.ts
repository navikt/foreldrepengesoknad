import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { CalendarPeriodColor } from '@navikt/fp-ui';

/**
 * Hjelpefunksjon for å endre fordeling med slider i tester
 * @param utils - Render utilities fra testing-library
 * @param ønsketAntallDager - Antall dager som skal settes for søker 1 (antallDagerSøker1)
 *
 * Merk: Slideren er invertert - slider-verdi = total - antallDagerSøker1
 * Slider til venstre = søker 1 får mange uker
 * Slider til høyre = søker 2 får mange uker
 */
export const endreFordelingMedSlider = async (
    utils: Pick<ReturnType<typeof render>, 'getByRole'>,
    ønsketAntallDager: number,
) => {
    const slider = utils.getByRole('slider');
    await userEvent.click(slider);
    const max = Number(slider.getAttribute('aria-valuemax') ?? 80);
    const nåSliderVerdi = Number(slider.getAttribute('aria-valuenow') ?? 0);
    const ønsketSliderVerdi = max - ønsketAntallDager;
    const diff = ønsketSliderVerdi - nåSliderVerdi;
    const steg = Math.ceil(Math.abs(diff) / 5);
    if (steg > 0) {
        const key = diff >= 0 ? '{ArrowRight}' : '{ArrowLeft}';
        await userEvent.keyboard(key.repeat(steg));
    }
};

// Finner en måned i kalenderen med navnet brukeren ser, for eksempel 'Juli 2024'.
export const hentMåned = (månedOgÅr: string) => within(screen.getByLabelText(månedOgÅr));

export const antallDager = (måned: ReturnType<typeof hentMåned>, farge: CalendarPeriodColor) =>
    måned.queryAllByTestId(new RegExp(`dayColor:${farge}(;|$)`)).length;

// Ukene med fellesperiode over slideren, i rekkefølgen søker 1, søker 2.
export const hentFordelingPåSlider = () =>
    screen.getAllByRole('heading', { level: 4, name: / uker$/ }).map((overskrift) => overskrift.textContent);

/**
 * Når mor ikke har rett, skal planen bare foreslå foreldrepenger uten aktivitetskrav.
 * Med aktivitetskrav måtte mors aktivitet vært oppgitt.
 */
export const forventKunPerioderUtenAktivitetskrav = () => {
    expect(screen.getByText('Dine foreldrepenger uten aktivitetskrav')).toBeInTheDocument();
    expect(screen.queryByText('Dine foreldrepenger med aktivitetskrav')).not.toBeInTheDocument();
};
