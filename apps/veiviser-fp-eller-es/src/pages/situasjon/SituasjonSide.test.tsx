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

    it('skal ha rett til foreldrepenger når mor er i arbeid, har inntekt over grensen og bor i Norge', async () => {
        const setFpEllerEsSituasjon = vi.fn();
        const utils = render(<Default.Component setFpEllerEsSituasjon={setFpEllerEsSituasjon} />);

        expect(await screen.findByText('Foreldrepenger eller engangsstønad')).toBeInTheDocument();

        expect(screen.getByText('Hvem er du?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Mor'));

        expect(
            screen.getByText(
                'Er du arbeidstaker, frilanser, selvstendig næringsdrivende eller mottar du utbetalinger fra Nav?',
            ),
        ).toBeInTheDocument();
        await velgSvar(arbeidEllerNav, 'Ja');

        expect(screen.getByText('Har du hatt inntekt 6 av de 10 siste månedene?')).toBeInTheDocument();
        await velgSvar(harHattInntekt, 'Ja');

        const hvorMye = utils.getByLabelText('Omtrent hvor mye tjener du i måneden før skatt?');
        await userEvent.type(hvorMye, '50000');

        expect(screen.getByText('Bor du i Norge?')).toBeInTheDocument();
        await velgSvar(borDuINorge, 'Ja');

        await userEvent.click(screen.getByText('Se resultatet'));

        expect(setFpEllerEsSituasjon).toHaveBeenNthCalledWith(1, {
            borDuINorge: true,
            erIArbeid: true,
            harHattInntekt: true,
            lønnPerMåned: '50000',
            situasjon: 'mor',
            harHattAndreInntekter: null,
            jobberDuINorge: null,
        });
    });

    it('skal ha rett til foreldrepenger når en ikke bor i Norge men er medlem av folketrygden', async () => {
        const setFpEllerEsSituasjon = vi.fn();
        const utils = render(<Default.Component setFpEllerEsSituasjon={setFpEllerEsSituasjon} />);

        expect(await screen.findByText('Foreldrepenger eller engangsstønad')).toBeInTheDocument();

        expect(screen.getByText('Hvem er du?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Mor'));

        expect(
            screen.getByText(
                'Er du arbeidstaker, frilanser, selvstendig næringsdrivende eller mottar du utbetalinger fra Nav?',
            ),
        ).toBeInTheDocument();
        await velgSvar(arbeidEllerNav, 'Ja');

        expect(screen.getByText('Har du hatt inntekt 6 av de 10 siste månedene?')).toBeInTheDocument();
        await velgSvar(harHattInntekt, 'Ja');

        const hvorMye = utils.getByLabelText('Omtrent hvor mye tjener du i måneden før skatt?');
        await userEvent.type(hvorMye, '50000');

        expect(screen.getByText('Bor du i Norge?')).toBeInTheDocument();
        await velgSvar(borDuINorge, 'Nei');

        expect(screen.getByText('Jobber du i Norge?')).toBeInTheDocument();
        await velgSvar(jobberDuINorge, 'Ja');

        await userEvent.click(screen.getByText('Se resultatet'));

        expect(setFpEllerEsSituasjon).toHaveBeenNthCalledWith(1, {
            borDuINorge: false,
            jobberDuINorge: true,
            erIArbeid: true,
            harHattInntekt: true,
            lønnPerMåned: '50000',
            situasjon: 'mor',
            harHattAndreInntekter: null,
        });
    });

    it('skal ikke ha rett til foreldrepenger når en ikke bor i Norge og ikke er medlem av folketrygden', async () => {
        const setFpEllerEsSituasjon = vi.fn();
        const utils = render(<Default.Component setFpEllerEsSituasjon={setFpEllerEsSituasjon} />);

        expect(await screen.findByText('Foreldrepenger eller engangsstønad')).toBeInTheDocument();

        expect(screen.getByText('Hvem er du?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Mor'));

        expect(
            screen.getByText(
                'Er du arbeidstaker, frilanser, selvstendig næringsdrivende eller mottar du utbetalinger fra Nav?',
            ),
        ).toBeInTheDocument();
        await velgSvar(arbeidEllerNav, 'Ja');

        expect(screen.getByText('Har du hatt inntekt 6 av de 10 siste månedene?')).toBeInTheDocument();
        await velgSvar(harHattInntekt, 'Ja');

        const hvorMye = utils.getByLabelText('Omtrent hvor mye tjener du i måneden før skatt?');
        await userEvent.type(hvorMye, '50000');

        expect(screen.getByText('Bor du i Norge?')).toBeInTheDocument();
        await velgSvar(borDuINorge, 'Nei');

        expect(screen.getByText('Jobber du i Norge?')).toBeInTheDocument();
        await velgSvar(jobberDuINorge, 'Nei');

        expect(
            screen.getByText(
                'For å kunne ha rett til foreldrepenger eller engangsstønad må man være medlem av folketrygden',
            ),
        ).toBeInTheDocument();

        await userEvent.click(screen.getByText('Se resultatet'));

        expect(setFpEllerEsSituasjon).toHaveBeenNthCalledWith(1, {
            borDuINorge: false,
            jobberDuINorge: false,
            erIArbeid: true,
            harHattInntekt: true,
            lønnPerMåned: '50000',
            situasjon: 'mor',
            harHattAndreInntekter: null,
        });
    });

    it('skal har rett til engangsstønad når mor har inntekt under grensen og bor i Norge', async () => {
        const setFpEllerEsSituasjon = vi.fn();
        const utils = render(<Default.Component setFpEllerEsSituasjon={setFpEllerEsSituasjon} />);

        expect(await screen.findByText('Foreldrepenger eller engangsstønad')).toBeInTheDocument();

        expect(screen.getByText('Hvem er du?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Mor'));

        expect(
            screen.getByText(
                'Er du arbeidstaker, frilanser, selvstendig næringsdrivende eller mottar du utbetalinger fra Nav?',
            ),
        ).toBeInTheDocument();
        await velgSvar(arbeidEllerNav, 'Ja');

        expect(screen.getByText('Har du hatt inntekt 6 av de 10 siste månedene?')).toBeInTheDocument();
        await velgSvar(harHattInntekt, 'Ja');

        const hvorMye = utils.getByLabelText('Omtrent hvor mye tjener du i måneden før skatt?');
        await userEvent.type(hvorMye, '5000');

        expect(screen.getByText('Bor du i Norge?')).toBeInTheDocument();
        await velgSvar(borDuINorge, 'Ja');

        await userEvent.click(screen.getByText('Se resultatet'));

        expect(setFpEllerEsSituasjon).toHaveBeenNthCalledWith(1, {
            borDuINorge: true,
            erIArbeid: true,
            harHattInntekt: true,
            lønnPerMåned: '5000',
            situasjon: 'mor',
            harHattAndreInntekter: null,
            jobberDuINorge: null,
        });
    });

    it('skal har rett til engangsstønad når mor har inntekt under grensen, ikke bor i Norge men har medlemskap i folketrygden', async () => {
        const setFpEllerEsSituasjon = vi.fn();
        const utils = render(<Default.Component setFpEllerEsSituasjon={setFpEllerEsSituasjon} />);

        expect(await screen.findByText('Foreldrepenger eller engangsstønad')).toBeInTheDocument();

        expect(screen.getByText('Hvem er du?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Mor'));

        expect(
            screen.getByText(
                'Er du arbeidstaker, frilanser, selvstendig næringsdrivende eller mottar du utbetalinger fra Nav?',
            ),
        ).toBeInTheDocument();
        await velgSvar(arbeidEllerNav, 'Ja');

        expect(screen.getByText('Har du hatt inntekt 6 av de 10 siste månedene?')).toBeInTheDocument();
        await velgSvar(harHattInntekt, 'Ja');

        const hvorMye = utils.getByLabelText('Omtrent hvor mye tjener du i måneden før skatt?');
        await userEvent.type(hvorMye, '5000');

        expect(screen.getByText('Bor du i Norge?')).toBeInTheDocument();
        await velgSvar(borDuINorge, 'Nei');

        expect(screen.getByText('Jobber du i Norge?')).toBeInTheDocument();
        await velgSvar(jobberDuINorge, 'Ja');

        await userEvent.click(screen.getByText('Se resultatet'));

        expect(setFpEllerEsSituasjon).toHaveBeenNthCalledWith(1, {
            borDuINorge: false,
            jobberDuINorge: true,
            erIArbeid: true,
            harHattInntekt: true,
            lønnPerMåned: '5000',
            situasjon: 'mor',
            harHattAndreInntekter: null,
        });
    });

    it('skal ikke ha rett til engangsstønad når mor har inntekt under grensen, ikke bor i Norge og ikke har medlemskap i folketrygden', async () => {
        const setFpEllerEsSituasjon = vi.fn();
        const utils = render(<Default.Component setFpEllerEsSituasjon={setFpEllerEsSituasjon} />);

        expect(await screen.findByText('Foreldrepenger eller engangsstønad')).toBeInTheDocument();

        expect(screen.getByText('Hvem er du?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Mor'));

        expect(
            screen.getByText(
                'Er du arbeidstaker, frilanser, selvstendig næringsdrivende eller mottar du utbetalinger fra Nav?',
            ),
        ).toBeInTheDocument();
        await velgSvar(arbeidEllerNav, 'Ja');

        expect(screen.getByText('Har du hatt inntekt 6 av de 10 siste månedene?')).toBeInTheDocument();
        await velgSvar(harHattInntekt, 'Ja');

        const hvorMye = utils.getByLabelText('Omtrent hvor mye tjener du i måneden før skatt?');
        await userEvent.type(hvorMye, '5000');

        expect(screen.getByText('Bor du i Norge?')).toBeInTheDocument();
        await velgSvar(borDuINorge, 'Nei');

        expect(screen.getByText('Jobber du i Norge?')).toBeInTheDocument();
        await velgSvar(jobberDuINorge, 'Nei');

        await userEvent.click(screen.getByText('Se resultatet'));

        expect(setFpEllerEsSituasjon).toHaveBeenNthCalledWith(1, {
            borDuINorge: false,
            jobberDuINorge: false,
            erIArbeid: true,
            harHattInntekt: true,
            lønnPerMåned: '5000',
            situasjon: 'mor',
            harHattAndreInntekter: null,
        });
    });

    it('skal ha rett til engangsstønad når en ikke har inntekt de siste 6 av 10 månendene, men bor i Norge', async () => {
        const setFpEllerEsSituasjon = vi.fn();
        render(<Default.Component setFpEllerEsSituasjon={setFpEllerEsSituasjon} />);

        expect(await screen.findByText('Foreldrepenger eller engangsstønad')).toBeInTheDocument();

        expect(screen.getByText('Hvem er du?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Mor'));

        expect(
            screen.getByText(
                'Er du arbeidstaker, frilanser, selvstendig næringsdrivende eller mottar du utbetalinger fra Nav?',
            ),
        ).toBeInTheDocument();
        await velgSvar(arbeidEllerNav, 'Ja');

        expect(screen.getByText('Har du hatt inntekt 6 av de 10 siste månedene?')).toBeInTheDocument();
        await velgSvar(harHattInntekt, 'Nei');

        expect(
            screen.getByText('For å kunne ha rett til foreldrepenger må man ha jobbet 6 av de 10 siste månedene'),
        ).toBeInTheDocument();

        expect(screen.getByText('Bor du i Norge?')).toBeInTheDocument();
        await velgSvar(borDuINorge, 'Ja');

        await userEvent.click(screen.getByText('Se resultatet'));

        expect(setFpEllerEsSituasjon).toHaveBeenNthCalledWith(1, {
            borDuINorge: true,
            erIArbeid: true,
            harHattInntekt: false,
            situasjon: 'mor',
            harHattAndreInntekter: null,
            jobberDuINorge: null,
            lønnPerMåned: null,
        });
    });

    it('skal ha rett til engangsstønad når en ikke har inntekt de siste 6 av 10 månendene, ikke bor i Norge, men har medlemskap i Folketrygden', async () => {
        const setFpEllerEsSituasjon = vi.fn();
        render(<Default.Component setFpEllerEsSituasjon={setFpEllerEsSituasjon} />);

        expect(await screen.findByText('Foreldrepenger eller engangsstønad')).toBeInTheDocument();

        expect(screen.getByText('Hvem er du?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Mor'));

        expect(
            screen.getByText(
                'Er du arbeidstaker, frilanser, selvstendig næringsdrivende eller mottar du utbetalinger fra Nav?',
            ),
        ).toBeInTheDocument();
        await velgSvar(arbeidEllerNav, 'Ja');

        expect(screen.getByText('Har du hatt inntekt 6 av de 10 siste månedene?')).toBeInTheDocument();
        await velgSvar(harHattInntekt, 'Nei');

        expect(
            screen.getByText('For å kunne ha rett til foreldrepenger må man ha jobbet 6 av de 10 siste månedene'),
        ).toBeInTheDocument();

        expect(screen.getByText('Bor du i Norge?')).toBeInTheDocument();
        await velgSvar(borDuINorge, 'Nei');

        expect(screen.getByText('Jobber du i Norge?')).toBeInTheDocument();
        await velgSvar(jobberDuINorge, 'Nei');

        expect(screen.getByText(/For å kunne ha rett til foreldrepenger eller engangsstønad/)).toBeInTheDocument();
        await velgSvar(jobberDuINorge, 'Ja');

        await userEvent.click(screen.getByText('Se resultatet'));

        expect(setFpEllerEsSituasjon).toHaveBeenNthCalledWith(1, {
            borDuINorge: false,
            jobberDuINorge: true,
            erIArbeid: true,
            harHattInntekt: false,
            situasjon: 'mor',
            harHattAndreInntekter: null,
            lønnPerMåned: null,
        });
    });

    it(
        'skal ikke ha rett til engangsstønad når en ikke har inntekt de siste 6 av 10 månendene, ' +
            'ikke bor i Norge og ikke har medlemskap i Folketrygden',
        async () => {
            const setFpEllerEsSituasjon = vi.fn();
            render(<Default.Component setFpEllerEsSituasjon={setFpEllerEsSituasjon} />);

            expect(await screen.findByText('Foreldrepenger eller engangsstønad')).toBeInTheDocument();

            expect(screen.getByText('Hvem er du?')).toBeInTheDocument();
            await userEvent.click(screen.getByText('Mor'));

            expect(
                screen.getByText(
                    'Er du arbeidstaker, frilanser, selvstendig næringsdrivende eller mottar du utbetalinger fra Nav?',
                ),
            ).toBeInTheDocument();
            await velgSvar(arbeidEllerNav, 'Ja');

            expect(screen.getByText('Har du hatt inntekt 6 av de 10 siste månedene?')).toBeInTheDocument();
            await velgSvar(harHattInntekt, 'Nei');

            expect(
                screen.getByText('For å kunne ha rett til foreldrepenger må man ha jobbet 6 av de 10 siste månedene'),
            ).toBeInTheDocument();

            expect(screen.getByText('Bor du i Norge?')).toBeInTheDocument();
            await velgSvar(borDuINorge, 'Nei');

            expect(screen.getByText('Jobber du i Norge?')).toBeInTheDocument();
            await velgSvar(jobberDuINorge, 'Nei');

            expect(screen.getByText(/For å kunne ha rett til foreldrepenger eller engangsstønad/)).toBeInTheDocument();

            await userEvent.click(screen.getByText('Se resultatet'));

            expect(setFpEllerEsSituasjon).toHaveBeenNthCalledWith(1, {
                borDuINorge: false,
                jobberDuINorge: false,
                harHattInntekt: false,
                erIArbeid: true,
                situasjon: 'mor',
                harHattAndreInntekter: null,
                lønnPerMåned: null,
            });
        },
    );

    it('skal ha rett til foreldrepenger når en ikke er arbeidstaker men har andre inntektskilder', async () => {
        const setFpEllerEsSituasjon = vi.fn();
        const utils = render(<Default.Component setFpEllerEsSituasjon={setFpEllerEsSituasjon} />);

        expect(await screen.findByText('Foreldrepenger eller engangsstønad')).toBeInTheDocument();

        expect(screen.getByText('Hvem er du?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Mor'));

        expect(
            screen.getByText(
                'Er du arbeidstaker, frilanser, selvstendig næringsdrivende eller mottar du utbetalinger fra Nav?',
            ),
        ).toBeInTheDocument();
        await velgSvar(arbeidEllerNav, 'Nei');

        expect(screen.getByText('Har du andre inntektskilder?')).toBeInTheDocument();
        await velgSvar(harAndreInntektskilder, 'Ja');

        expect(screen.getByText('Har du hatt inntekt 6 av de 10 siste månedene?')).toBeInTheDocument();
        await velgSvar(harHattInntekt, 'Ja');

        const hvorMye = utils.getByLabelText('Omtrent hvor mye tjener du i måneden før skatt?');
        await userEvent.type(hvorMye, '50000');

        expect(screen.getByText('Bor du i Norge?')).toBeInTheDocument();
        await velgSvar(borDuINorge, 'Ja');

        await userEvent.click(screen.getByText('Se resultatet'));

        expect(setFpEllerEsSituasjon).toHaveBeenNthCalledWith(1, {
            borDuINorge: true,
            erIArbeid: false,
            harHattAndreInntekter: true,
            harHattInntekt: true,
            lønnPerMåned: '50000',
            situasjon: 'mor',
            jobberDuINorge: null,
        });
    });

    it('skal ha rett til engangsstønad når en ikke er arbeidstaker og ikke har andre inntektskilder, men bor i Norge', async () => {
        const setFpEllerEsSituasjon = vi.fn();
        render(<Default.Component setFpEllerEsSituasjon={setFpEllerEsSituasjon} />);

        expect(await screen.findByText('Foreldrepenger eller engangsstønad')).toBeInTheDocument();

        expect(screen.getByText('Hvem er du?')).toBeInTheDocument();
        await userEvent.click(screen.getByText('Mor'));

        expect(
            screen.getByText(
                'Er du arbeidstaker, frilanser, selvstendig næringsdrivende eller mottar du utbetalinger fra Nav?',
            ),
        ).toBeInTheDocument();
        await velgSvar(arbeidEllerNav, 'Nei');

        expect(screen.getByText('Har du andre inntektskilder?')).toBeInTheDocument();
        await velgSvar(harAndreInntektskilder, 'Nei');

        expect(screen.getByText('Bor du i Norge?')).toBeInTheDocument();
        await velgSvar(borDuINorge, 'Ja');

        await userEvent.click(screen.getByText('Se resultatet'));

        expect(setFpEllerEsSituasjon).toHaveBeenNthCalledWith(1, {
            borDuINorge: true,
            erIArbeid: false,
            harHattAndreInntekter: false,
            situasjon: 'mor',
            harHattInntekt: null,
            jobberDuINorge: null,
            lønnPerMåned: null,
        });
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
