import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useForm } from 'react-hook-form';

import { Radio } from '@navikt/ds-react';

import { IntlProvider, uiMessages } from '@navikt/fp-ui';

import { RhfForm } from '../form-wrappers/RhfForm';
import { RhfRadioGroup } from '../form-wrappers/RhfRadioGroup';
import { RhfTextField } from '../form-wrappers/RhfTextField';
import { useFeltId } from '../form-wrappers/feltId';
import { ErrorSummaryHookForm } from './ErrorSummaryHookForm';

type FormValues = {
    fornavn?: string;
    etternavn?: string;
    svar?: string;
};

const påkrevd = (melding: string) => (value: unknown) => (value ? null : melding);

const Skjema = () => {
    const formMethods = useForm<FormValues>();
    return (
        <IntlProvider locale="nb" messagesGroupedByLocale={{ nb: uiMessages.nb }}>
            <RhfForm formMethods={formMethods} onSubmit={() => undefined}>
                <ErrorSummaryHookForm />
                <RhfTextField
                    name="fornavn"
                    control={formMethods.control}
                    label="Fornavn"
                    validate={[påkrevd('Navn mangler')]}
                />
                <RhfTextField
                    name="etternavn"
                    control={formMethods.control}
                    label="Etternavn"
                    validate={[påkrevd('Navn mangler')]}
                />
                <RhfRadioGroup
                    name="svar"
                    control={formMethods.control}
                    label="Svar"
                    validate={[påkrevd('Svar mangler')]}
                >
                    <Radio value="ja">Ja</Radio>
                </RhfRadioGroup>
                <button type="submit">Send</button>
            </RhfForm>
        </IntlProvider>
    );
};

describe('<ErrorSummaryHookForm>', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('skal vise en lenke per felt med href til feltet, også når flere felt deler samme feilmelding', async () => {
        const consoleError = vi.spyOn(console, 'error');
        render(<Skjema />);

        await userEvent.click(screen.getByRole('button', { name: 'Send' }));

        const navnLenker = await screen.findAllByRole('link', { name: 'Navn mangler' });
        const svarLenke = screen.getByRole('link', { name: 'Svar mangler' });

        expect(screen.getAllByRole('link')).toHaveLength(3);
        expect(navnLenker.map((lenke) => lenke.getAttribute('href'))).toEqual([
            `#${screen.getByLabelText('Fornavn').id}`,
            `#${screen.getByLabelText('Etternavn').id}`,
        ]);
        expect(svarLenke).toHaveAttribute('href', `#${screen.getByRole('radio').closest('fieldset')?.id}`);
        expect(consoleError.mock.calls.flat().join(' ')).not.toContain('same key');
    });

    it('skal vise én lenke per felt i en liste når feltene har samme feilmelding', async () => {
        const SkjemaMedPerioder = () => {
            const formMethods = useForm<{ perioder: Array<{ fom?: string }> }>({
                defaultValues: { perioder: [{ fom: '' }, { fom: '' }] },
            });
            return (
                <IntlProvider locale="nb" messagesGroupedByLocale={{ nb: uiMessages.nb }}>
                    <RhfForm formMethods={formMethods} onSubmit={() => undefined}>
                        <ErrorSummaryHookForm />
                        {[0, 1].map((index) => (
                            <RhfTextField
                                key={index}
                                name={`perioder.${index}.fom`}
                                control={formMethods.control}
                                label={`Fra og med ${index + 1}`}
                                validate={[påkrevd('Dato mangler')]}
                            />
                        ))}
                        <button type="submit">Send</button>
                    </RhfForm>
                </IntlProvider>
            );
        };
        render(<SkjemaMedPerioder />);

        await userEvent.click(screen.getByRole('button', { name: 'Send' }));
        const lenker = await screen.findAllByRole('link', { name: 'Dato mangler' });

        expect(lenker.map((lenke) => lenke.getAttribute('href'))).toEqual([
            `#${screen.getByLabelText('Fra og med 1').id}`,
            `#${screen.getByLabelText('Fra og med 2').id}`,
        ]);

        await userEvent.click(lenker[1]!);
        expect(screen.getByLabelText('Fra og med 2')).toHaveFocus();
    });

    it('skal flytte fokus til feltet når lenken aktiveres med tastatur', async () => {
        render(<Skjema />);

        await userEvent.click(screen.getByRole('button', { name: 'Send' }));
        const [fornavnLenke] = await screen.findAllByRole('link', { name: 'Navn mangler' });

        await waitFor(() =>
            expect(screen.getByRole('heading', { name: 'Du må rette opp i følgende feil:' })).toHaveFocus(),
        );
        await userEvent.tab();
        expect(fornavnLenke).toHaveFocus();
        await userEvent.keyboard('{Enter}');
        expect(screen.getByLabelText('Fornavn')).toHaveFocus();

        await userEvent.click(screen.getByRole('link', { name: 'Svar mangler' }));
        expect(screen.getByRole('radio')).toHaveFocus();
    });

    it('skal flytte fokus til element med feltets id når feilen er satt med setError', async () => {
        const SkjemaMedVedlegg = () => {
            const formMethods = useForm<{ vedlegg: string[] }>({ defaultValues: { vedlegg: [] } });
            const vedleggId = useFeltId('vedlegg', formMethods.control);
            return (
                <IntlProvider locale="nb" messagesGroupedByLocale={{ nb: uiMessages.nb }}>
                    <RhfForm
                        formMethods={formMethods}
                        onSubmit={() => formMethods.setError('vedlegg', { message: 'Vedlegg mangler' })}
                    >
                        <ErrorSummaryHookForm />
                        <button type="button" id={vedleggId}>
                            Velg fil
                        </button>
                        <button type="submit">Send</button>
                    </RhfForm>
                </IntlProvider>
            );
        };
        render(<SkjemaMedVedlegg />);

        await userEvent.click(screen.getByRole('button', { name: 'Send' }));
        const lenke = await screen.findByRole('link', { name: 'Vedlegg mangler' });

        expect(lenke).toHaveAttribute('href', `#${screen.getByRole('button', { name: 'Velg fil' }).id}`);
        await waitFor(() =>
            expect(screen.getByRole('heading', { name: 'Du må rette opp i følgende feil:' })).toHaveFocus(),
        );
        await userEvent.click(lenke);
        expect(screen.getByRole('button', { name: 'Velg fil' })).toHaveFocus();
    });
});
