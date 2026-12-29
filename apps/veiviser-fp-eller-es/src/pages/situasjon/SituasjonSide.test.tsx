import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { SidetittelProvider } from '@navikt/fp-ui';

import * as stories from './SituasjonSide.stories';

const { Default } = stories;

const velgSvar = (spørsmål: string, svar: 'Ja' | 'Nei') => {
    const radiogruppe = screen.getByText(spørsmål).closest('fieldset');
    if (!radiogruppe) {
        throw new Error(`Fant ikke radiogruppe for spørsmålet: ${spørsmål}`);
    }

    return userEvent.click(within(radiogruppe).getByRole('radio', { name: svar }));
};

const arbeidEllerNav =
    'Er du arbeidstaker, frilanser, selvstendig næringsdrivende eller mottar du utbetalinger fra Nav?';
const harHattInntekt = 'Har du hatt inntekt 6 av de 10 siste månedene?';
const borDuINorge = 'Bor du i Norge?';
const jobberDuINorge = 'Jobber du i Norge?';
const harAndreInntektskilder = 'Har du andre inntektskilder?';

const oppgiMånedslønn = (lønn: string) =>
    userEvent.type(screen.getByLabelText('Omtrent hvor mye tjener du i måneden før skatt?'), lønn);

describe('<SituasjonSide>', () => {
    it('setter sidetittelen for situasjonssiden', async () => {
        render(
            <SidetittelProvider appTittel="Foreldrepenger eller engangsstønad?">
                <Default.Component />
            </SidetittelProvider>,
        );

        expect(await screen.findByText('Hvem er du?')).toBeInTheDocument();
        expect(document.title).toBe('Hvem er du? – Foreldrepenger eller engangsstønad?');
    });

    it.each([
        {
            navn: 'i arbeid med inntekt, bor i Norge',
            besvar: async () => {
                await velgSvar(arbeidEllerNav, 'Ja');
                await velgSvar(harHattInntekt, 'Ja');
                await oppgiMånedslønn('50000');
                await velgSvar(borDuINorge, 'Ja');
            },
            forventet: {
                erIArbeid: true,
                harHattAndreInntekter: null,
                harHattInntekt: true,
                lønnPerMåned: '50000',
                borDuINorge: true,
                jobberDuINorge: null,
            },
        },
        {
            navn: 'i arbeid med inntekt under 1/2 G, bor i Norge',
            besvar: async () => {
                await velgSvar(arbeidEllerNav, 'Ja');
                await velgSvar(harHattInntekt, 'Ja');
                await oppgiMånedslønn('5000');
                await velgSvar(borDuINorge, 'Ja');
            },
            forventet: {
                erIArbeid: true,
                harHattAndreInntekter: null,
                harHattInntekt: true,
                lønnPerMåned: '5000',
                borDuINorge: true,
                jobberDuINorge: null,
            },
        },
        {
            navn: 'i arbeid med inntekt, bor ikke i Norge, men jobber der',
            besvar: async () => {
                await velgSvar(arbeidEllerNav, 'Ja');
                await velgSvar(harHattInntekt, 'Ja');
                await oppgiMånedslønn('50000');
                await velgSvar(borDuINorge, 'Nei');
                await velgSvar(jobberDuINorge, 'Ja');
            },
            forventet: {
                erIArbeid: true,
                harHattAndreInntekter: null,
                harHattInntekt: true,
                lønnPerMåned: '50000',
                borDuINorge: false,
                jobberDuINorge: true,
            },
        },
        {
            navn: 'i arbeid uten nok inntekt, bor i Norge',
            besvar: async () => {
                await velgSvar(arbeidEllerNav, 'Ja');
                await velgSvar(harHattInntekt, 'Nei');
                await velgSvar(borDuINorge, 'Ja');
            },
            forventet: {
                erIArbeid: true,
                harHattAndreInntekter: null,
                harHattInntekt: false,
                lønnPerMåned: null,
                borDuINorge: true,
                jobberDuINorge: null,
            },
        },
        {
            navn: 'i arbeid uten nok inntekt, verken bor eller jobber i Norge',
            besvar: async () => {
                await velgSvar(arbeidEllerNav, 'Ja');
                await velgSvar(harHattInntekt, 'Nei');
                await velgSvar(borDuINorge, 'Nei');
                await velgSvar(jobberDuINorge, 'Nei');
            },
            forventet: {
                erIArbeid: true,
                harHattAndreInntekter: null,
                harHattInntekt: false,
                lønnPerMåned: null,
                borDuINorge: false,
                jobberDuINorge: false,
            },
        },
        {
            navn: 'ikke i arbeid, men har andre inntektskilder',
            besvar: async () => {
                await velgSvar(arbeidEllerNav, 'Nei');
                await velgSvar(harAndreInntektskilder, 'Ja');
                await velgSvar(harHattInntekt, 'Ja');
                await oppgiMånedslønn('50000');
                await velgSvar(borDuINorge, 'Ja');
            },
            forventet: {
                erIArbeid: false,
                harHattAndreInntekter: true,
                harHattInntekt: true,
                lønnPerMåned: '50000',
                borDuINorge: true,
                jobberDuINorge: null,
            },
        },
        {
            navn: 'ikke i arbeid og uten andre inntektskilder',
            besvar: async () => {
                await velgSvar(arbeidEllerNav, 'Nei');
                await velgSvar(harAndreInntektskilder, 'Nei');
                await velgSvar(borDuINorge, 'Ja');
            },
            forventet: {
                erIArbeid: false,
                harHattAndreInntekter: false,
                harHattInntekt: null,
                lønnPerMåned: null,
                borDuINorge: true,
                jobberDuINorge: null,
            },
        },
    ])('skal lagre svarene når bruker er $navn', async ({ besvar, forventet }) => {
        const setFpEllerEsSituasjon = vi.fn();
        render(<Default.Component setFpEllerEsSituasjon={setFpEllerEsSituasjon} />);

        await userEvent.click(await screen.findByText('Mor'));
        await besvar();
        await userEvent.click(screen.getByText('Se resultatet'));

        expect(setFpEllerEsSituasjon).toHaveBeenCalledExactlyOnceWith({ situasjon: 'mor', ...forventet });
    });

    it('Melding om 1/2G skal først vises onBlur, men så skjules hvis man deretter skriver høyere beløp', async () => {
        const setFpEllerEsSituasjon = vi.fn();
        const utils = render(<Default.Component setFpEllerEsSituasjon={setFpEllerEsSituasjon} />);
        await userEvent.click(screen.getByText('Mor'));
        await velgSvar(arbeidEllerNav, 'Ja');
        await velgSvar(harHattInntekt, 'Ja');

        const alertErSynlig = () =>
            expect(
                screen.getByText('For å kunne ha rett til foreldrepenger må man tjene minst', { exact: false }),
            ).toBeInTheDocument();

        const alertErIkkeSynlig = () =>
            expect(
                screen.queryByText('For å kunne ha rett til foreldrepenger må man tjene minst', { exact: false }),
            ).not.toBeInTheDocument();

        // Skal først vise under 1/2G melding når det tabbes og beløpet er under
        const hvorMye = utils.getByLabelText('Omtrent hvor mye tjener du i måneden før skatt?');
        await userEvent.type(hvorMye, '5');
        alertErIkkeSynlig();
        await userEvent.tab();
        alertErSynlig();

        // Når man fortsetter å skrive skal den forsvinne idet beløpet går over 1/2G
        await userEvent.type(hvorMye, '0000');
        alertErIkkeSynlig();

        // Skal se dukke opp igjen dersom man blur'er feltet
        await userEvent.type(hvorMye, '{backspace}'.repeat(3));
        await userEvent.tab();
        alertErSynlig();
    });

    const jobbetMinst6av10 = 'For å kunne ha rett til foreldrepenger må man ha jobbet 6 av de 10 siste månedene';
    const måVæreMedlem =
        'For å kunne ha rett til foreldrepenger eller engangsstønad må man være medlem av folketrygden';

    it('skal ikke vise oppfølgingsspørsmål eller infobokser før forrige spørsmål er besvart', async () => {
        render(<Default.Component />);

        expect(await screen.findByText('Hvem er du?')).toBeInTheDocument();
        expect(screen.queryByText(arbeidEllerNav)).not.toBeInTheDocument();
        expect(screen.queryByText(harAndreInntektskilder)).not.toBeInTheDocument();
        expect(screen.queryByText(harHattInntekt)).not.toBeInTheDocument();
        expect(screen.queryByText(borDuINorge)).not.toBeInTheDocument();
        expect(screen.queryByText(jobberDuINorge)).not.toBeInTheDocument();
        expect(screen.queryByText(jobbetMinst6av10)).not.toBeInTheDocument();
        expect(screen.queryByText(måVæreMedlem)).not.toBeInTheDocument();

        await userEvent.click(screen.getByText('Mor'));

        expect(screen.getByText(arbeidEllerNav)).toBeInTheDocument();
        expect(screen.queryByText(harAndreInntektskilder)).not.toBeInTheDocument();
        expect(screen.queryByText(borDuINorge)).not.toBeInTheDocument();
        expect(screen.queryByText(jobberDuINorge)).not.toBeInTheDocument();
        expect(screen.queryByText(jobbetMinst6av10)).not.toBeInTheDocument();
        expect(screen.queryByText(måVæreMedlem)).not.toBeInTheDocument();

        await velgSvar(arbeidEllerNav, 'Ja');

        expect(screen.getByText(harHattInntekt)).toBeInTheDocument();
        expect(screen.queryByText(harAndreInntektskilder)).not.toBeInTheDocument();
        expect(screen.queryByText(jobbetMinst6av10)).not.toBeInTheDocument();
        expect(screen.queryByText(borDuINorge)).not.toBeInTheDocument();
    });

    it('skal vise oppfølgingsspørsmål og infobokser når svaret er nei', async () => {
        render(<Default.Component />);

        await userEvent.click(await screen.findByText('Mor'));
        await velgSvar(arbeidEllerNav, 'Nei');

        expect(screen.getByText(harAndreInntektskilder)).toBeInTheDocument();
        expect(screen.queryByText(jobbetMinst6av10)).not.toBeInTheDocument();
        expect(screen.queryByText(borDuINorge)).not.toBeInTheDocument();

        await velgSvar(harAndreInntektskilder, 'Nei');

        expect(screen.getByText(jobbetMinst6av10)).toBeInTheDocument();
        expect(screen.getByText(borDuINorge)).toBeInTheDocument();
        expect(screen.queryByText(jobberDuINorge)).not.toBeInTheDocument();

        await velgSvar(borDuINorge, 'Nei');

        expect(screen.getByText(jobberDuINorge)).toBeInTheDocument();
        expect(screen.queryByText(måVæreMedlem)).not.toBeInTheDocument();

        await velgSvar(jobberDuINorge, 'Nei');

        expect(screen.getByText(måVæreMedlem)).toBeInTheDocument();
    });

    it('skal vise infoboks om inntekt når en ikke har hatt inntekt 6 av 10 måneder', async () => {
        render(<Default.Component />);

        await userEvent.click(await screen.findByText('Mor'));
        await velgSvar(arbeidEllerNav, 'Ja');
        await velgSvar(harHattInntekt, 'Nei');

        expect(screen.getByText(jobbetMinst6av10)).toBeInTheDocument();
        expect(screen.getByText(borDuINorge)).toBeInTheDocument();
    });

    it('skal skjule oppfølgingsspørsmål og infobokser når et tidligere svar endres og etterfølgende svar nullstilles', async () => {
        render(<Default.Component />);

        await userEvent.click(await screen.findByText('Mor'));
        await velgSvar(arbeidEllerNav, 'Ja');
        await velgSvar(harHattInntekt, 'Nei');
        await velgSvar(borDuINorge, 'Nei');
        await velgSvar(jobberDuINorge, 'Nei');

        expect(screen.getByText(måVæreMedlem)).toBeInTheDocument();

        await velgSvar(arbeidEllerNav, 'Nei');

        expect(screen.getByText(harAndreInntektskilder)).toBeInTheDocument();
        expect(screen.queryByText(harHattInntekt)).not.toBeInTheDocument();
        expect(screen.queryByText(jobbetMinst6av10)).not.toBeInTheDocument();
        expect(screen.queryByText(borDuINorge)).not.toBeInTheDocument();
        expect(screen.queryByText(jobberDuINorge)).not.toBeInTheDocument();
        expect(screen.queryByText(måVæreMedlem)).not.toBeInTheDocument();
    });
});
