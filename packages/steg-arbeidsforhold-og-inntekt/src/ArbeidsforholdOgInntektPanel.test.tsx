import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import type { NæringDto } from '@navikt/fp-types';

import * as stories from './ArbeidsforholdOgInntektPanel.stories';

const {
    ForSvangerskapspenger,
    ForForeldrepenger,
    ForForeldrepengerMedAndreInntekter,
    ForForeldrepengerMedFrilansoppdrag,
    ForForeldrepengerMedSelvstendigNæring,
    HarIngenArbeidsforhold,
} = stories;

const manueltLagtTilNæring = {
    navnPåNæringen: 'Fiskebåten',
    næringstype: 'FISKE',
    fom: '2023-01-01',
    næringsinntekt: 1000,
    registrertINorge: true,
    organisasjonsnummer: '998877665',
    harBlittYrkesaktivILøpetAvDeTreSisteFerdigliknedeÅrene: false,
} satisfies NæringDto;

describe('<ArbeidsforholdOgInntektPanel>', () => {
    beforeEach(() => {
        // jsdom implementerer ikke scrollIntoView, og komponenten kaller denne når ny inntektskilde legges til.
        HTMLElement.prototype.scrollIntoView = vi.fn();
    });

    it('skal vise inntektswizard i stedet for spørsmål om arbeid i utlandet for svangerskapspenger', async () => {
        render(<ForSvangerskapspenger.Component />);

        expect(await screen.findAllByText('Arbeidsforhold og inntekt')).toHaveLength(2);
        expect(screen.getByRole('button', { name: 'Legg til inntekt' })).toBeInTheDocument();
        expect(screen.queryByText('Har du jobbet i utlandet de siste 4 ukene?')).not.toBeInTheDocument();
        expect(screen.queryByText('Informasjon til deg som er fisker')).not.toBeInTheDocument();
    });

    it('skal vise og åpne wizard for andre inntekter', async () => {
        render(<ForForeldrepenger.Component />);

        expect(await screen.findAllByText('Arbeidsforhold og inntekt')).toHaveLength(2);
        expect(screen.getByText('Legg til inntekt')).toBeInTheDocument();

        await userEvent.click(screen.getByText('Legg til inntekt'));

        expect(screen.getByText('Hvilken type inntekt har du hatt?')).toBeInTheDocument();
    });

    it('skal vise feil i veiviseren uten å gå til neste steg når bruker trykker Enter med manglende opplysninger', async () => {
        const saveOnNext = vi.fn();
        render(<ForForeldrepenger.Component saveOnNext={saveOnNext} />);

        await screen.findAllByText('Arbeidsforhold og inntekt');
        await userEvent.click(screen.getByRole('button', { name: 'Legg til inntekt' }));
        await userEvent.click(screen.getByRole('radio', { name: /fisker eller mannskap/ }));
        await userEvent.click(screen.getByRole('button', { name: 'Fortsett' }));
        await userEvent.click(screen.getByRole('radio', { name: 'Lott' }));
        await userEvent.click(screen.getByRole('button', { name: 'Fortsett' }));
        const virksomhetsnavn = screen.getByRole('textbox', { name: /Hva heter virksomheten/ });
        await userEvent.type(virksomhetsnavn, 'Fiskebåten{Enter}');

        expect(saveOnNext).not.toHaveBeenCalled();
        expect(screen.getByRole('link', { name: 'Du må oppgi en startdato.' })).toBeVisible();
        expect(screen.queryByText(/Fullfør eller avbryt «Legg til inntektskilde»/)).not.toBeInTheDocument();
        expect(virksomhetsnavn).toHaveValue('Fiskebåten');
    });

    it('skal ikke gå til neste steg når wizarden for andre inntekter ikke er fullført', async () => {
        const saveOnNext = vi.fn();
        render(<ForForeldrepenger.Component saveOnNext={saveOnNext} />);

        await screen.findAllByText('Arbeidsforhold og inntekt');
        await userEvent.click(screen.getByRole('button', { name: 'Legg til inntekt' }));
        await userEvent.click(screen.getByRole('button', { name: 'Neste steg' }));

        expect(saveOnNext).not.toHaveBeenCalled();
        const feilmelding = /Fullfør eller avbryt «Legg til inntektskilde»/;
        expect(screen.getAllByText(feilmelding)).toHaveLength(2);

        await userEvent.click(screen.getByRole('button', { name: 'Avbryt' }));

        expect(screen.queryByText(feilmelding)).not.toBeInTheDocument();

        await userEvent.click(screen.getByRole('button', { name: 'Neste steg' }));

        expect(saveOnNext).toHaveBeenCalledTimes(1);
    });

    it('skal vise definisjoner av arbeidsforhold og inntekt i et lukket kort', async () => {
        render(<ForForeldrepenger.Component />);

        await screen.findAllByText('Arbeidsforhold og inntekt');

        const card = screen.getByRole('region', {
            name: 'Hvordan defineres ulike typer arbeidsforhold og inntekt?',
        });
        const toggle = within(card).getByRole('button', { name: 'Vis mer' });

        expect(toggle).toHaveAttribute('aria-expanded', 'false');

        await userEvent.click(toggle);

        expect(toggle).toHaveAttribute('aria-expanded', 'true');
        await waitFor(() => expect(screen.getByText('Hva er selvstendig næring?')).toBeVisible());
        expect(screen.getByText('Hva er frilans?')).toBeVisible();
        expect(screen.getByText('Hva er et ordinært arbeidsforhold?')).toBeVisible();
        expect(screen.getByText('Er du fisker eller mannskap på båt?')).toBeVisible();
        expect(screen.getByText('Har du hatt annen pensjonsgivende inntekt?')).toBeVisible();

        await userEvent.click(toggle);

        expect(toggle).toHaveAttribute('aria-expanded', 'false');
    });

    it('skal vise definisjoner av arbeidsforhold og inntekt for svangerskapspenger', async () => {
        render(<ForSvangerskapspenger.Component />);

        await screen.findAllByText('Arbeidsforhold og inntekt');

        expect(
            screen.getByRole('region', { name: 'Hvordan defineres ulike typer arbeidsforhold og inntekt?' }),
        ).toBeInTheDocument();
    });

    it('skal vise informasjon om arbeidsgiverkontakt under arbeidsforholdene', async () => {
        render(<ForForeldrepengerMedFrilansoppdrag.Component />);

        await screen.findAllByText('Arbeidsforhold og inntekt');

        const arbeidsgiverinfo = screen.getByRole('button', { name: 'Dine arbeidsgivere kontaktes av Nav' });
        const frilansoverskrift = screen.getByRole('heading', { name: 'Mine frilansoppdrag' });

        expect(
            arbeidsgiverinfo.compareDocumentPosition(frilansoverskrift) & Node.DOCUMENT_POSITION_FOLLOWING,
        ).toBeTruthy();
    });

    it('skal ikke vise informasjon om arbeidsgiverkontakt uten arbeidsforhold', async () => {
        render(<HarIngenArbeidsforhold.Component />);

        await screen.findAllByText('Arbeidsforhold og inntekt');

        expect(screen.queryByText(/arbeidsgiver.*kontaktes av Nav/i)).not.toBeInTheDocument();
    });

    it('skal vise andre inntekter som en egen boks i sammendraget', async () => {
        render(<ForForeldrepengerMedAndreInntekter.Component />);

        expect(await screen.findAllByText('Arbeidsforhold og inntekt')).toHaveLength(2);

        expect(screen.getByText('Legg til inntekt')).toBeInTheDocument();

        expect(screen.queryByText('Dine andre inntekter')).not.toBeInTheDocument();
        expect(screen.getByText('Jobb i utlandet')).toBeInTheDocument();
        expect(screen.getByText('Københavns Kommune')).toBeInTheDocument();
    });

    it('skal fjerne en annen inntekt fra context-arrayet', async () => {
        const saveAndreInntektskilder = vi.fn();
        render(<ForForeldrepengerMedAndreInntekter.Component saveAndreInntektskilder={saveAndreInntektskilder} />);

        await screen.findAllByText('Arbeidsforhold og inntekt');
        await userEvent.click(screen.getByRole('button', { name: /^Fjern Jobb i utlandet,/ }));

        expect(saveAndreInntektskilder).toHaveBeenCalledWith([]);
        expect(screen.queryByRole('heading', { name: 'Jobb i utlandet' })).not.toBeInTheDocument();
    });

    it('skal appende en ny inntekt til eksisterende inntekter', async () => {
        const saveAndreInntektskilder = vi.fn();
        render(<ForForeldrepengerMedAndreInntekter.Component saveAndreInntektskilder={saveAndreInntektskilder} />);

        await screen.findAllByText('Arbeidsforhold og inntekt');
        await userEvent.click(screen.getByRole('button', { name: 'Legg til inntekt' }));
        await userEvent.click(screen.getByRole('radio', { name: /Annen pensjonsgivende inntekt/ }));
        await userEvent.click(screen.getByRole('button', { name: 'Fortsett' }));
        await userEvent.click(screen.getByRole('radio', { name: 'Etterlønn eller sluttvederlag' }));
        await userEvent.click(screen.getByRole('button', { name: 'Fortsett' }));
        await userEvent.type(screen.getByLabelText('Perioden den gjelder fra'), '01.01.2024');
        await userEvent.type(screen.getByLabelText('Til'), '31.01.2024');
        await userEvent.click(screen.getByRole('button', { name: 'Legg til' }));

        expect(saveAndreInntektskilder).toHaveBeenCalledWith([
            expect.objectContaining({ type: 'JOBB_I_UTLANDET' }),
            {
                type: 'ETTERLØNN_SLUTTPAKKE',
                fom: '2024-01-01',
                tom: '2024-01-31',
            },
        ]);
    });

    it('skal vise informasjon når søker ikke har registrerte næringer', async () => {
        render(<ForForeldrepenger.Component />);

        await screen.findAllByText('Arbeidsforhold og inntekt');

        expect(
            screen.getByText('Du er ikke registrert med noen næringer i Brønnøysundregistrene.'),
        ).toBeInTheDocument();
    });

    it('skal ikke vise informasjon om manglende næring når søker har registrert næring', async () => {
        render(<ForForeldrepengerMedSelvstendigNæring.Component />);

        await screen.findAllByText('Arbeidsforhold og inntekt');

        expect(
            screen.queryByText('Du er ikke registrert med noen næringer i Brønnøysundregistrene.'),
        ).not.toBeInTheDocument();
    });

    it.each([
        ['uten registrert næring', ForForeldrepenger],
        ['med registrert næring', ForForeldrepengerMedSelvstendigNæring],
    ])('skal vise informasjon om feil eller mangler for næring %s', async (_, Story) => {
        render(<Story.Component />);

        await screen.findAllByText('Arbeidsforhold og inntekt');
        await userEvent.click(screen.getByRole('button', { name: 'Er det feil eller mangler i oversikten?' }));

        expect(screen.getByText(/Vi henter opplysninger om næring fra Enhetsregisteret/)).toBeVisible();
        expect(screen.getByText(/Hvis du har flere foretak, trenger du ikke legge til disse/)).toBeVisible();
    });

    it('skal vise selvstendig næring som en egen boks i sammendraget', async () => {
        render(<ForForeldrepengerMedSelvstendigNæring.Component />);

        expect(await screen.findAllByText('Arbeidsforhold og inntekt')).toHaveLength(2);
        expect(screen.getByRole('heading', { name: 'Kari Konsulent' })).toBeInTheDocument();
        expect(screen.getByText('Selvstendig næringsdrivende')).toBeInTheDocument();
        expect(screen.queryByRole('button', { name: /Fjern Kari Konsulent/ })).not.toBeInTheDocument();
    });

    it('skal fjerne manuelt lagt til egen næring fra context', async () => {
        const saveEgenNæring = vi.fn();
        render(<ForForeldrepenger.Component egenNæring={manueltLagtTilNæring} saveEgenNæring={saveEgenNæring} />);

        await screen.findAllByText('Arbeidsforhold og inntekt');
        await userEvent.click(screen.getByRole('button', { name: /^Fjern Fiskebåten,/ }));

        expect(saveEgenNæring).toHaveBeenCalledWith(undefined);
        expect(screen.queryByRole('heading', { name: 'Fiskebåten' })).not.toBeInTheDocument();
    });

    it('skal ikke kunne fjerne egen næring når den kommer fra registeret', async () => {
        render(<ForForeldrepengerMedSelvstendigNæring.Component egenNæring={manueltLagtTilNæring} />);

        await screen.findAllByText('Arbeidsforhold og inntekt');

        expect(screen.queryByRole('button', { name: /Fjern/ })).not.toBeInTheDocument();
        expect(screen.queryByRole('heading', { name: 'Fiskebåten' })).not.toBeInTheDocument();
    });

    it('skal lagre selvstendig næringsdrivende når næring finnes i registeret', async () => {
        const saveOnNext = vi.fn();
        render(<ForForeldrepengerMedSelvstendigNæring.Component saveOnNext={saveOnNext} />);

        await screen.findAllByText('Arbeidsforhold og inntekt');
        await userEvent.click(screen.getByRole('button', { name: 'Neste steg' }));

        expect(saveOnNext).toHaveBeenCalledWith(
            expect.objectContaining({
                harJobbetSomSelvstendigNæringsdrivende: true,
            }),
        );
    });

    it('skal lagre selvstendig næringsdrivende når næring er lagt til manuelt', async () => {
        const saveOnNext = vi.fn();
        render(<ForForeldrepenger.Component egenNæring={manueltLagtTilNæring} saveOnNext={saveOnNext} />);

        await screen.findAllByText('Arbeidsforhold og inntekt');
        await userEvent.click(screen.getByRole('button', { name: 'Neste steg' }));

        expect(saveOnNext).toHaveBeenCalledWith(
            expect.objectContaining({
                harJobbetSomSelvstendigNæringsdrivende: true,
            }),
        );
    });

    it('skal lagre selvstendig næringsdrivende når registerdata lastes etter første render', async () => {
        const saveOnNext = vi.fn();
        const registrerteNæringer = [
            {
                organisasjonsnummer: '998877665',
                navn: 'Kari Konsulent',
                næringstype: 'ANNEN',
            },
        ] as const;
        const { rerender } = render(<ForForeldrepenger.Component registrerteNæringer={[]} saveOnNext={saveOnNext} />);

        await screen.findAllByText('Arbeidsforhold og inntekt');
        rerender(
            <ForForeldrepenger.Component registrerteNæringer={[...registrerteNæringer]} saveOnNext={saveOnNext} />,
        );
        await screen.findByText('Kari Konsulent');
        await userEvent.click(screen.getByRole('button', { name: 'Neste steg' }));

        expect(saveOnNext).toHaveBeenCalledWith(
            expect.objectContaining({
                harJobbetSomSelvstendigNæringsdrivende: true,
            }),
        );
    });

    it('skal vise alle inntektstyper når selvstendig næring finnes i registeret', async () => {
        render(<ForForeldrepengerMedSelvstendigNæring.Component />);

        await screen.findAllByText('Arbeidsforhold og inntekt');
        await userEvent.click(screen.getByRole('button', { name: 'Legg til inntekt' }));

        expect(screen.getByText('Hvilken type inntekt har du hatt?')).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: /ektefelles virksomhet/ })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: /fisker eller mannskap/ })).toBeInTheDocument();
        expect(screen.getByRole('radio', { name: /Annen pensjonsgivende inntekt/ })).toBeInTheDocument();
    });

    it('skal utlede at søker ikke har hatt arbeid i utlandet når ingen slik inntekt er lagt til', async () => {
        const saveOnNext = vi.fn();

        render(<ForSvangerskapspenger.Component saveOnNext={saveOnNext} />);

        expect(await screen.findAllByText('Arbeidsforhold og inntekt')).toHaveLength(2);
        await userEvent.click(screen.getByRole('button', { name: 'Neste steg' }));

        expect(saveOnNext).toHaveBeenCalledTimes(1);
        expect(saveOnNext).toHaveBeenNthCalledWith(1, {
            harHattArbeidIUtlandet: false,
            harJobbetSomFrilans: false,
            harJobbetSomSelvstendigNæringsdrivende: false,
        });
    });

    it('skal la SVP-søker gå videre med arbeid i utlandet som eneste inntektskilde', async () => {
        render(
            <ForSvangerskapspenger.Component
                aktiveArbeidsforhold={[]}
                andreInntektskilder={[
                    {
                        type: 'JOBB_I_UTLANDET',
                        arbeidsgiverNavn: 'Svensk arbeidsgiver',
                        land: 'SE',
                        fom: '2024-01-01',
                        pågående: true,
                    },
                ]}
            />,
        );

        expect(await screen.findByRole('button', { name: 'Neste steg' })).toBeInTheDocument();
        expect(
            screen.queryByText('Du kan ikke søke om svangerskapspenger siden du ikke har noen arbeidsforhold.'),
        ).not.toBeInTheDocument();
    });

    it('skal avslutte søknad', async () => {
        const onAvsluttOgSlett = vi.fn();

        render(<ForSvangerskapspenger.Component onFortsettSenere={vi.fn()} onAvsluttOgSlett={onAvsluttOgSlett} />);

        expect(await screen.findAllByText('Arbeidsforhold og inntekt')).toHaveLength(2);

        await userEvent.click(screen.getAllByText('Slett søknaden')[0]!);
        await userEvent.click(screen.getAllByText('Slett søknaden')[1]!);

        expect(onAvsluttOgSlett).toHaveBeenCalledTimes(1);
    });

    it('skal gå til et tidligere steg', async () => {
        const onStepChange = vi.fn();

        render(<ForSvangerskapspenger.Component onStepChange={onStepChange} />);

        await userEvent.click(screen.getByText('Barnet'));

        expect(onStepChange).toHaveBeenCalledTimes(1);
        expect(onStepChange).toHaveBeenNthCalledWith(1, 'BARNET_PATH');
    });
});
