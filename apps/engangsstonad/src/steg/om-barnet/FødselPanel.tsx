import dayjs from 'dayjs';
import { useFormContext } from 'react-hook-form';
import { FormattedMessage, useIntl } from 'react-intl';
import { Fødsel } from 'types/OmBarnet';

import { Alert, Radio } from '@navikt/ds-react';

import { ISO_DATE_REGEX, SIX_MONTHS_AGO } from '@navikt/fp-constants';
import { RhfDatepicker, RhfRadioGroup, RhfSelect } from '@navikt/fp-form-hooks';
import {
    erI22SvangerskapsukeEllerSenere,
    isAfterOrSame,
    isBeforeOrSame,
    isBeforeTodayOrToday,
    isLessThanThreeWeeksBeforeFødsel,
    isRequired,
    isValidDate,
} from '@navikt/fp-validation';

export type FormValues = {
    antallBarnDropDown?: string;
} & Fødsel;

// Sanity-sjekk mot openbert feilskrivne fødselsår (t.d. "1901" i staden for "2001").
const TIDLIGSTE_GYLDIGE_FØDSELSDATO = '2020-01-01';

export const FødselPanel = () => {
    const intl = useIntl();

    const { watch, control } = useFormContext<FormValues>();

    const erBarnetFødt = watch('erBarnetFødt');
    const antallBarn = watch('antallBarn');
    const fødselsdato = watch('fødselsdato');

    const maksTermindatoForFødtBarn =
        fødselsdato && ISO_DATE_REGEX.test(fødselsdato) ? dayjs(fødselsdato).add(6, 'months') : undefined;

    return (
        <>
            <RhfRadioGroup
                name="erBarnetFødt"
                control={control}
                label={<FormattedMessage id="FødselPanel.Spørsmål.ErBarnetFødt" />}
                validate={[isRequired(intl.formatMessage({ id: 'FødselPanel.Spørsmål.ErBarnetFødt.Required' }))]}
            >
                <Radio value={true}>
                    <FormattedMessage id="FødselPanel.Radiobutton.Ja" />
                </Radio>
                <Radio value={false}>
                    <FormattedMessage id="FødselPanel.Radiobutton.Nei" />
                </Radio>
            </RhfRadioGroup>
            <RhfDatepicker
                name="termindato"
                control={control}
                label={<FormattedMessage id="FødselPanel.Termindato" />}
                description={intl.formatMessage({ id: 'FødselPanel.TermindatoFodselsdato.beskrivelse' })}
                minDate={dayjs(fødselsdato).subtract(3, 'week')}
                maxDate={erBarnetFødt ? maksTermindatoForFødtBarn : dayjs().add(18, 'weeks').add(3, 'days')}
                validate={[
                    isRequired(intl.formatMessage({ id: 'FødselPanel.Termindato.DuMåOppgi' })),
                    isValidDate(intl.formatMessage({ id: 'FødselPanel.Termindato.Gyldig' })),
                    isLessThanThreeWeeksBeforeFødsel(
                        intl.formatMessage({ id: 'FødselPanel.Termindato.TermindatoKanIkkeVære3UkerFørFødsel' }),
                        fødselsdato,
                    ),
                    erBarnetFødt
                        ? isBeforeOrSame(
                              intl.formatMessage({ id: 'FødselPanel.Termindato.ForLangtFremITid' }),
                              maksTermindatoForFødtBarn,
                          )
                        : erI22SvangerskapsukeEllerSenere(
                              intl.formatMessage({ id: 'FødselPanel.Termindato.DuMåVæreIUke22' }),
                          ),
                ]}
            />
            {erBarnetFødt && (
                <>
                    <RhfDatepicker
                        name="fødselsdato"
                        control={control}
                        label={<FormattedMessage id="FødselPanel.Fødselsdato" />}
                        minDate={dayjs(TIDLIGSTE_GYLDIGE_FØDSELSDATO)}
                        maxDate={dayjs()}
                        validate={[
                            isRequired(intl.formatMessage({ id: 'FødselPanel.Fødselsdato.DuMåOppgi' })),
                            isValidDate(intl.formatMessage({ id: 'FødselPanel.Fødselsdato.Gyldig' })),
                            isBeforeTodayOrToday(
                                intl.formatMessage({ id: 'FødselPanel.Fodselsdato.MåVæreIdagEllerTidligere' }),
                            ),
                            isAfterOrSame(
                                intl.formatMessage({ id: 'FødselPanel.Fodselsdato.TidligsteGyldigeDato' }),
                                TIDLIGSTE_GYLDIGE_FØDSELSDATO,
                            ),
                        ]}
                    />
                    {fødselsdato && ISO_DATE_REGEX.test(fødselsdato) && dayjs(fødselsdato).isBefore(SIX_MONTHS_AGO) && (
                        <Alert variant="warning">
                            <FormattedMessage id="FødselPanel.Fodselsdato.Advarsel.MerEnn6MånederTilbake" />
                        </Alert>
                    )}
                </>
            )}
            <RhfRadioGroup
                name="antallBarn"
                control={control}
                label={
                    erBarnetFødt
                        ? intl.formatMessage({ id: 'FødselPanel.AntallBarn.Født' })
                        : intl.formatMessage({ id: 'FødselPanel.AntallBarn.Termin' })
                }
                description={intl.formatMessage({ id: 'FødselPanel.AntallBarn.TerminBeskrivelse' })}
                validate={[
                    isRequired(
                        erBarnetFødt
                            ? intl.formatMessage({ id: 'FødselPanel.AntallBarn.Født.Required' })
                            : intl.formatMessage({ id: 'FødselPanel.AntallBarn.Venter.Required' }),
                    ),
                ]}
            >
                <Radio value={1}>
                    <FormattedMessage id="FødselPanel.Radiobutton.Ettbarn" />
                </Radio>
                <Radio value={2}>
                    <FormattedMessage id="FødselPanel.Radiobutton.Tvillinger" />
                </Radio>
                <Radio value={3}>
                    <FormattedMessage id="FødselPanel.Radiobutton.Flere" />
                </Radio>
            </RhfRadioGroup>
            {antallBarn >= 3 && (
                <RhfSelect
                    name="antallBarnDropDown"
                    control={control}
                    label={
                        erBarnetFødt
                            ? intl.formatMessage({ id: 'FødselPanel.AntallBarn.Født' })
                            : intl.formatMessage({ id: 'FødselPanel.AntallBarn.Termin' })
                    }
                    validate={[
                        isRequired(
                            erBarnetFødt
                                ? intl.formatMessage({ id: 'FødselPanel.AntallBarn.Født.Required' })
                                : intl.formatMessage({ id: 'FødselPanel.AntallBarn.Venter.Required' }),
                        ),
                    ]}
                >
                    <option value="3">3</option>
                    <option value="4">4</option>
                    <option value="5">5</option>
                    <option value="6">6</option>
                    <option value="7">7</option>
                    <option value="8">8</option>
                    <option value="9">9</option>
                </RhfSelect>
            )}
        </>
    );
};
