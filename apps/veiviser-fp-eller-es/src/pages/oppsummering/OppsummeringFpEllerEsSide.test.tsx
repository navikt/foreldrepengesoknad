import { render, screen, within } from '@testing-library/react';

import { DEFAULT_SATSER } from '@navikt/fp-constants';

import * as stories from './OppsummeringFpEllerEsSide.stories';

const {
    MorHarTjentMerEnn200000OgHarRettTilFp,
    MorHarTjentMindreEnn200000OgHarRettTilFpOgEs,
    MorHarIkkeRettJobberIkkeINorgeMenIUtlandet,
    FarHarIkkeRett,
    MorHarRettTilEs,
    FarKanHaRettTilFp,
    FarKanHaRettTilEs,
} = stories;

const HAR_RETT_FP = 'Du har rett til foreldrepenger';
const HAR_RETT_FP_ELLER_ES = 'Du har rett til foreldrepenger eller engangsstønad';
const KAN_HA_RETT_FP = 'Du kan ha rett til foreldrepenger';
const KAN_HA_RETT_ES = 'Du kan ha rett til engangsstønad';
const HAR_IKKE_RETT = /Det ser ut som at du verken har rett til foreldrepenger/;

describe('<OppsummeringFpEllerEsSide>', () => {
    // Grunnbeløp 120 000 gir minstelønn 60 000 i året, altså 5 000 i måneden.
    it.each([
        { situasjon: 'mor', lønn: '16667', bor: true, jobber: false, resultat: HAR_RETT_FP },
        { situasjon: 'mor', lønn: '16666', bor: true, jobber: false, resultat: HAR_RETT_FP_ELLER_ES },
        { situasjon: 'mor', lønn: '5000', bor: true, jobber: false, resultat: HAR_RETT_FP_ELLER_ES },
        { situasjon: 'mor', lønn: '4999', bor: true, jobber: false, resultat: KAN_HA_RETT_ES },
        { situasjon: 'mor', lønn: '', bor: true, jobber: false, resultat: KAN_HA_RETT_ES },
        { situasjon: 'mor', lønn: '16667', bor: false, jobber: true, resultat: HAR_RETT_FP },
        { situasjon: 'mor', lønn: '4999', bor: false, jobber: true, resultat: KAN_HA_RETT_ES },
        { situasjon: 'mor', lønn: '4999', bor: false, jobber: false, resultat: HAR_IKKE_RETT },
        { situasjon: 'far', lønn: '5000', bor: true, jobber: false, resultat: KAN_HA_RETT_FP },
        { situasjon: 'far', lønn: '4999', bor: true, jobber: false, resultat: KAN_HA_RETT_ES },
        { situasjon: 'far', lønn: '16667', bor: false, jobber: false, resultat: HAR_IKKE_RETT },
        { situasjon: 'medmor', lønn: '5000', bor: false, jobber: true, resultat: KAN_HA_RETT_FP },
        { situasjon: 'medmor', lønn: '', bor: true, jobber: false, resultat: KAN_HA_RETT_ES },
    ] as const)(
        '$situasjon med månedslønn "$lønn" (bor i Norge: $bor, jobber i Norge: $jobber) skal gi: $resultat',
        async ({ situasjon, lønn, bor, jobber, resultat }) => {
            render(
                <FarKanHaRettTilFp.Component
                    satser={{ ...DEFAULT_SATSER, grunnbeløp: [{ ...DEFAULT_SATSER.grunnbeløp[0]!, verdi: 120_000 }] }}
                    fpEllerEsSituasjon={{
                        situasjon,
                        erIArbeid: true,
                        harHattAndreInntekter: false,
                        harHattInntekt: lønn !== '',
                        lønnPerMåned: lønn,
                        borDuINorge: bor,
                        jobberDuINorge: jobber,
                    }}
                />,
            );

            expect(await screen.findByText(resultat)).toBeInTheDocument();
        },
    );

    it.each([
        [
            'MorHarTjentMerEnn200000OgHarRettTilFp',
            MorHarTjentMerEnn200000OgHarRettTilFp,
            ['Søk om foreldrepenger', 'Mer om foreldrepenger'],
        ],
        [
            'MorHarTjentMindreEnn200000OgHarRettTilFpOgEs',
            MorHarTjentMindreEnn200000OgHarRettTilFpOgEs,
            ['Søk om foreldrepenger', 'Mer om foreldrepenger'],
        ],
        ['MorHarRettTilEs', MorHarRettTilEs, ['Søk om engangsstønad', 'Mer om engangsstønad']],
        ['FarHarIkkeRett', FarHarIkkeRett, ['Mer om foreldrepenger', 'Mer om engangsstønad']],
    ])('%s: skal vise lenkeknappene som én lenke uten nøstet knapp', async (_navn, Story, lenketekster) => {
        render(<Story.Component />);

        expect(await screen.findByText('Resultat')).toBeInTheDocument();

        for (const lenketekst of lenketekster) {
            const lenkeknapp = screen.getByRole('button', { name: lenketekst });
            expect(lenkeknapp.tagName).toBe('A');
            expect(lenkeknapp).toHaveAttribute('href');
            expect(lenkeknapp).toHaveAttribute('target', '_blank');
            expect(lenkeknapp.closest('a')).toBe(lenkeknapp);
            expect(within(lenkeknapp).queryByRole('button')).not.toBeInTheDocument();
        }
    });

    it.each([
        ['4999', false],
        ['5000', true],
        ['5001', true],
    ])(
        'skal vise riktig inntektsvilkår for månedslønn %s ved en årsgrense på 60 000',
        async (lønnPerMåned, oppfylt) => {
            render(
                <FarKanHaRettTilFp.Component
                    satser={{ ...DEFAULT_SATSER, grunnbeløp: [{ ...DEFAULT_SATSER.grunnbeløp[0]!, verdi: 120_000 }] }}
                    fpEllerEsSituasjon={{
                        situasjon: 'far',
                        erIArbeid: true,
                        harHattAndreInntekter: false,
                        borDuINorge: true,
                        jobberDuINorge: true,
                        harHattInntekt: true,
                        lønnPerMåned,
                    }}
                />,
            );

            expect(await screen.findByText('Resultat')).toBeInTheDocument();
            const inntektskrav = screen.getAllByTestId(oppfylt ? 'harRettFp' : 'harIkkeRettFp')[1]!;
            expect(
                within(inntektskrav).getByText(
                    oppfylt ? 'Du oppfyller dette kravet' : 'Du oppfyller ikke dette kravet',
                ),
            ).toBeInTheDocument();
            expect(
                within(inntektskrav).getByText(oppfylt ? /som blir minst/ : /som blir mindre enn/),
            ).toBeInTheDocument();
        },
    );

    it('skal vise inntektsvilkåret som oppfylt på grensen selv om medlemsvilkåret ikke er oppfylt', async () => {
        render(
            <FarHarIkkeRett.Component
                satser={{ ...DEFAULT_SATSER, grunnbeløp: [{ ...DEFAULT_SATSER.grunnbeløp[0]!, verdi: 120_000 }] }}
                fpEllerEsSituasjon={{
                    situasjon: 'far',
                    erIArbeid: true,
                    harHattAndreInntekter: false,
                    borDuINorge: false,
                    jobberDuINorge: false,
                    harHattInntekt: true,
                    lønnPerMåned: '5000',
                }}
            />,
        );

        expect(await screen.findByText('Resultat')).toBeInTheDocument();
        const inntektskrav = screen.getAllByTestId('harIkkeRettFp')[1]!;
        expect(within(inntektskrav).getByText('Du oppfyller dette kravet')).toBeInTheDocument();
        expect(within(inntektskrav).getByText(/som blir minst/)).toBeInTheDocument();
    });

    it('skal vise oppsummering for mor som har tjent mer enn 200 000', async () => {
        render(<MorHarTjentMerEnn200000OgHarRettTilFp.Component />);

        expect(await screen.findByText('Resultat')).toBeInTheDocument();

        expect(screen.getByText('Du har rett til foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText(/Når du har rett til foreldrepenger kan du også/)).toBeInTheDocument();

        expect(screen.getByText('Hvorfor har jeg rett til foreldrepenger?')).toBeInTheDocument();

        const harRettFp = screen.getAllByTestId('harRettFp');
        expect(within(harRettFp[0]!).getByText(/Du må ha hatt inntekt/)).toBeInTheDocument();
        expect(within(harRettFp[0]!).getByText('Du oppfyller dette kravet')).toBeInTheDocument();
        expect(within(harRettFp[1]!).getByText(/Du må i gjennomsnitt tjene/)).toBeInTheDocument();
        expect(within(harRettFp[1]!).getByText('Du oppfyller dette kravet')).toBeInTheDocument();
        expect(within(harRettFp[2]!).getByText('Du må være medlem av folketrygden')).toBeInTheDocument();
        expect(within(harRettFp[2]!).getByText('Du oppfyller dette kravet')).toBeInTheDocument();
    });

    it('skal vise oppsummering for mor som har tjent mindre enn 200 000', async () => {
        render(<MorHarTjentMindreEnn200000OgHarRettTilFpOgEs.Component />);

        expect(await screen.findByText('Resultat')).toBeInTheDocument();

        expect(screen.getByText('Du har rett til foreldrepenger eller engangsstønad')).toBeInTheDocument();
        expect(screen.getByText('Du kan velge mellom engangsstønad eller foreldrepenger')).toBeInTheDocument();
        expect(screen.getByText('Hva er foreldrepenger?')).toBeInTheDocument();
        expect(screen.getByText('Hva er engangsstønad?')).toBeInTheDocument();
        expect(
            screen.getByText(/Når du har rett til foreldrepenger kan du også ha rett til engangsstønad./),
        ).toBeInTheDocument();

        expect(screen.getByText('Hvorfor har jeg rett til foreldrepenger?')).toBeInTheDocument();

        const harRettFp = screen.getAllByTestId('harRettFp');
        expect(within(harRettFp[0]!).getByText(/Du må ha hatt inntekt/)).toBeInTheDocument();
        expect(within(harRettFp[0]!).getByText('Du oppfyller dette kravet')).toBeInTheDocument();
        expect(within(harRettFp[1]!).getByText(/Du må i gjennomsnitt tjene/)).toBeInTheDocument();
        expect(within(harRettFp[1]!).getByText('Du oppfyller dette kravet')).toBeInTheDocument();
        expect(within(harRettFp[2]!).getByText('Du må være medlem av folketrygden')).toBeInTheDocument();
        expect(within(harRettFp[2]!).getByText('Du oppfyller dette kravet')).toBeInTheDocument();

        const harRettEs = screen.getAllByTestId('harRettEs');
        expect(within(harRettEs[0]!).getByText('Du må være medlem av folketrygden')).toBeInTheDocument();
        expect(within(harRettEs[0]!).getByText(/minst 12 måneder rett før termin eller adopsjon/)).toBeInTheDocument();

        expect(screen.getByText('Hvorfor kan jeg ha rett til engangsstønad?')).toBeInTheDocument();
    });

    it('skal vise oppsummering for mor som ikke har rett fordi hun bor i utlandet og jobber der', async () => {
        render(<MorHarIkkeRettJobberIkkeINorgeMenIUtlandet.Component />);
        expect(await screen.findByText('Resultat')).toBeInTheDocument();

        expect(screen.getByText(/Det ser ut som at du verken har rett til foreldrepenger/)).toBeInTheDocument();
        expect(screen.getByText(/Du kan ha rett til pengestøtte tilsvarende/)).toBeInTheDocument();

        expect(screen.getByText('Hvorfor har jeg ikke rett til engangsstønad?')).toBeInTheDocument();

        const harIkkeRettEs = screen.getAllByTestId('harIkkeRettEs');
        expect(within(harIkkeRettEs[0]!).getByText('Du må være medlem av folketrygden')).toBeInTheDocument();
        expect(within(harIkkeRettEs[0]!).getByText(/Du oppfyller mest sannsynlig ikke/)).toBeInTheDocument();

        const harIkkeRettFp = screen.getAllByTestId('harIkkeRettFp');
        expect(within(harIkkeRettFp[0]!).getByText(/Du må ha hatt inntekt/)).toBeInTheDocument();
        expect(within(harIkkeRettFp[0]!).getByText('Du oppfyller dette kravet')).toBeInTheDocument();
        expect(within(harIkkeRettFp[1]!).getByText(/Du må i gjennomsnitt tjene/)).toBeInTheDocument();
        expect(within(harIkkeRettFp[1]!).getByText('Du oppfyller dette kravet')).toBeInTheDocument();
        expect(within(harIkkeRettFp[2]!).getByText('Du må være medlem av folketrygden')).toBeInTheDocument();
        expect(within(harIkkeRettFp[2]!).getByText(/Du oppfyller mest sannsynlig ikke/)).toBeInTheDocument();

        expect(screen.getByText('Hvorfor har jeg ikke rett til foreldrepenger?')).toBeInTheDocument();
    });

    it('skal vise oppsummering for far som ikke har rett', async () => {
        render(<FarHarIkkeRett.Component />);
        expect(await screen.findByText('Resultat')).toBeInTheDocument();

        expect(screen.getByText(/Det ser ut som at du verken har rett til foreldrepenger/)).toBeInTheDocument();
        expect(screen.getByText(/Du kan ha rett til pengestøtte/)).toBeInTheDocument();

        expect(screen.getByText('Hvorfor har jeg ikke rett til engangsstønad?')).toBeInTheDocument();

        const harIkkeRettEs = screen.getAllByTestId('harIkkeRettEs');
        expect(within(harIkkeRettEs[0]!).getByText('Du må være medlem av folketrygden')).toBeInTheDocument();
        expect(within(harIkkeRettEs[0]!).getByText(/Du oppfyller mest sannsynlig ikke/)).toBeInTheDocument();

        expect(screen.getByText(/Din situasjon som far eller medmor/)).toBeInTheDocument();
        expect(screen.getByText(/innen 58 uker og 1 dag etter barnet ble født eller adoptert/)).toBeInTheDocument();

        const harIkkeRettFp = screen.getAllByTestId('harIkkeRettFp');
        expect(within(harIkkeRettFp[0]!).getByText(/Du må ha hatt inntekt/)).toBeInTheDocument();
        expect(within(harIkkeRettFp[0]!).getByText('Du oppfyller dette kravet')).toBeInTheDocument();
        expect(within(harIkkeRettFp[1]!).getByText(/Du må i gjennomsnitt tjene/)).toBeInTheDocument();
        expect(within(harIkkeRettFp[1]!).getByText('Du oppfyller ikke dette kravet')).toBeInTheDocument();
        expect(within(harIkkeRettFp[2]!).getByText('Du må være medlem av folketrygden')).toBeInTheDocument();
        expect(within(harIkkeRettFp[2]!).getByText(/Du oppfyller mest sannsynlig ikke/)).toBeInTheDocument();

        expect(screen.getByText('Hvorfor har jeg ikke rett til foreldrepenger?')).toBeInTheDocument();
    });

    it('skal vise oppsummering for mor som kan ha rett til engangsstønad', async () => {
        render(<MorHarRettTilEs.Component />);
        expect(await screen.findByText('Resultat')).toBeInTheDocument();

        expect(screen.getByText('Du kan ha rett til engangsstønad')).toBeInTheDocument();
        expect(screen.queryByText(/Din situasjon som far eller medmor/)).not.toBeInTheDocument();
        expect(screen.getByText('Hva er engangsstønad?')).toBeInTheDocument();

        expect(screen.getByText('Hvorfor kan jeg ha rett til engangsstønad?')).toBeInTheDocument();

        const harRettEs = screen.getAllByTestId('harRettEs');
        expect(within(harRettEs[0]!).getByText('Du må være medlem av folketrygden')).toBeInTheDocument();
        expect(within(harRettEs[0]!).getByText(/minst 12 måneder rett før termin eller adopsjon/)).toBeInTheDocument();
        expect(within(harRettEs[0]!).queryByText('Du oppfyller dette kravet')).not.toBeInTheDocument();

        const harIkkeRettFp = screen.getAllByTestId('harIkkeRettFp');
        expect(within(harIkkeRettFp[1]!).getByText(/Du må i gjennomsnitt tjene/)).toBeInTheDocument();
        expect(within(harIkkeRettFp[1]!).getByText('Du oppfyller ikke dette kravet')).toBeInTheDocument();
        expect(within(harIkkeRettFp[2]!).getByText('Du må være medlem av folketrygden')).toBeInTheDocument();
        expect(within(harIkkeRettFp[2]!).getByText('Du oppfyller dette kravet')).toBeInTheDocument();

        expect(screen.getByText('Hvorfor har jeg ikke rett til foreldrepenger?')).toBeInTheDocument();
    });

    it('skal vise når far kan ha rett til engangsstønad', async () => {
        render(<FarKanHaRettTilEs.Component />);
        expect(await screen.findByText('Resultat')).toBeInTheDocument();

        expect(screen.getByText('Du kan ha rett til engangsstønad')).toBeInTheDocument();
        expect(screen.getByText(/Din situasjon som far eller medmor/)).toBeInTheDocument();
    });

    it('skal vise annen formulering (kan) for far som kan ha rett til foreldrepenger', async () => {
        render(<FarKanHaRettTilFp.Component />);
        expect(await screen.findByText('Resultat')).toBeInTheDocument();

        expect(screen.getByText('Du kan ha rett til foreldrepenger')).toBeInTheDocument();

        expect(screen.getByText('Hvorfor kan jeg ha rett til foreldrepenger?')).toBeInTheDocument();
    });
});
