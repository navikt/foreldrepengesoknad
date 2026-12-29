import { act, screen } from '@testing-library/react';

import { forventIngenUuFeil } from '@navikt/fp-utils-test/a11y';

import * as bruktOpplysningerStories from './pages/BruktOpplysningerOmArbeidsforhold/BruktOpplysningerOmArbeidsforhold.stories';
import * as beregningPageStories from './pages/beregning-page/BeregningPage.stories';
import * as dokumenterEttersendingStories from './pages/dokumenter-page/EttersendingPage.stories';
import * as ettersendingStories from './pages/ettersending/EttersendingPage.stories';
import * as forsideStories from './pages/forside/Forside.stories';
import * as inntektsmeldingStories from './pages/inntektsmelding-page/InntektsmeldingPage.stories';
import * as minidialogPageStories from './pages/minidialog-page/MinidialogPage.stories';
import * as saksoversiktStories from './pages/saksoversikt/Saksoversikt.stories';

// Éin representativ variant per side. WCAG 2.1 AA er lovpålagt for nav.no, og statisk
// jsx-a11y-linting fangar berre ein liten del av krava – difor køyrer vi axe mot ferdig
// rendra sider. Fargekontrast blir berre målt i browser-modus (sjå forventIngenUuFeil).
// Stega blir køyrde med Story.run() slik at loaders (msw-handlarar) blir sette opp.
type KøyrbarStory = { run: () => Promise<void> };

const SIDER: Array<[string, KøyrbarStory]> = [
    ['Forside', forsideStories.Default],
    ['Saksoversikt', saksoversiktStories.Foreldrepenger],
    ['Beregning', beregningPageStories.BeregningDirekteUtbetaling],
    ['Ettersending', ettersendingStories.SkalIkkeFeileOpplasting],
    ['Dokumenter - ettersending', dokumenterEttersendingStories.Default],
    ['Inntektsmelding', inntektsmeldingStories.EnBortfaltNaturalytelse],
    ['Minidialog', minidialogPageStories.Default],
    ['Brukt opplysninger om arbeidsforhold', bruktOpplysningerStories.Default],
];

describe('tilgjengelegheit', () => {
    it.each(SIDER)(
        '%s skal ikkje ha tilgjengelegheitsbrot',
        async (_navn, side) => {
            await act(() => side.run());

            // Vent til sida faktisk er rendra – nokre sider hentar data
            // før dei viser noko anna enn ein spinner.
            await screen.findAllByRole('heading', undefined, { timeout: 15_000 });

            await act(() => forventIngenUuFeil());
        },
        30_000,
    );
});
