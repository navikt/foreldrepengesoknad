import dayjs from 'dayjs';
import { useEffect } from 'react';
import { useFieldArray, useFormContext } from 'react-hook-form';
import { IntlShape, useIntl } from 'react-intl';

import { VStack } from '@navikt/ds-react';

import { RhfDatepicker } from '@navikt/fp-form-hooks';
import {
    erUnder15ÅrPåDato,
    isBeforeOrSame,
    isBeforeTodayOrToday,
    isRequired,
    isValidDate,
} from '@navikt/fp-validation';

type FormValues = {
    fødselsdatoer?: Array<{
        dato?: string;
    }>;
};

interface Props {
    antallBarn?: number;
    antallBarnDropDown?: string;
    adopsjonsdato?: string;
}

export const AdopsjonFodselFieldArray = ({ adopsjonsdato, antallBarn, antallBarnDropDown }: Props) => {
    const intl = useIntl();
    const { control } = useFormContext<FormValues>();
    const { fields, remove, append } = useFieldArray({
        control,
        name: 'fødselsdatoer',
    });

    useEffect(() => {
        if (!antallBarn || (antallBarn === 3 && !antallBarnDropDown)) {
            return;
        }
        const antall = !antallBarnDropDown || antallBarn < 3 ? antallBarn : Number(antallBarnDropDown);
        const diff = fields.length - antall;
        if (diff > 0) {
            const indexes = Array.from({ length: diff }).keys();
            for (const index of indexes) {
                remove(fields.length - index - 1);
            }
        }
        if (diff < 0) {
            append(Array.from({ length: -diff }, () => ({ dato: undefined })));
        }
    }, [antallBarn, antallBarnDropDown, append, fields.length, remove]);

    return (
        <VStack gap="space-40">
            {fields.map((field, index) => (
                <RhfDatepicker
                    key={field.id}
                    name={`fødselsdatoer.${index}.dato`}
                    control={control}
                    minDate={dayjs(adopsjonsdato).subtract(15, 'year').add(1, 'day')}
                    maxDate={
                        adopsjonsdato && dayjs(adopsjonsdato).isBefore(dayjs(), 'day') ? dayjs(adopsjonsdato) : dayjs()
                    }
                    useStrategyAbsolute
                    label={
                        fields.length === 1
                            ? intl.formatMessage({ id: 'AdopsjonFodselFieldArray.Fødselsdato' })
                            : getFødselsdatoLabel(intl, index + 1)
                    }
                    validate={[
                        isRequired(intl.formatMessage({ id: 'AdopsjonFodselFieldArray.Fodselsdato.DuMåOppgi' })),
                        isValidDate(intl.formatMessage({ id: 'AdopsjonFodselFieldArray.Fødselsdato.Gyldig' })),
                        (fødselsdato) => {
                            return fødselsdato && adopsjonsdato
                                ? isBeforeTodayOrToday(
                                      intl.formatMessage({
                                          id: 'AdopsjonFodselFieldArray.fodselsdato.MåVæreIdagEllerTidligere',
                                      }),
                                  )(fødselsdato)
                                : null;
                        },
                        isBeforeOrSame(
                            intl.formatMessage({
                                id: 'AdopsjonFodselFieldArray.Fodselsdato.IkkeEtterOmsorgsovertakelse',
                            }),
                            adopsjonsdato,
                        ),
                        erUnder15ÅrPåDato(
                            intl.formatMessage({ id: 'AdopsjonFodselFieldArray.Fodselsdato.Under15År' }),
                            adopsjonsdato,
                        ),
                    ]}
                />
            ))}
        </VStack>
    );
};

const getFødselsdatoLabel = (intl: IntlShape, barnNummer: number) => {
    switch (barnNummer) {
        case 1: {
            return intl.formatMessage({ id: 'AdopsjonFodselFieldArray.Spørsmål.Fødselsdato.1' });
        }
        case 2: {
            return intl.formatMessage({ id: 'AdopsjonFodselFieldArray.Spørsmål.Fødselsdato.2' });
        }
        case 3: {
            return intl.formatMessage({ id: 'AdopsjonFodselFieldArray.Spørsmål.Fødselsdato.3' });
        }
        case 4: {
            return intl.formatMessage({ id: 'AdopsjonFodselFieldArray.Spørsmål.Fødselsdato.4' });
        }
        case 5: {
            return intl.formatMessage({ id: 'AdopsjonFodselFieldArray.Spørsmål.Fødselsdato.5' });
        }
        case 6: {
            return intl.formatMessage({ id: 'AdopsjonFodselFieldArray.Spørsmål.Fødselsdato.6' });
        }
        case 7: {
            return intl.formatMessage({ id: 'AdopsjonFodselFieldArray.Spørsmål.Fødselsdato.7' });
        }
        case 8: {
            return intl.formatMessage({ id: 'AdopsjonFodselFieldArray.Spørsmål.Fødselsdato.8' });
        }
        case 9: {
            return intl.formatMessage({ id: 'AdopsjonFodselFieldArray.Spørsmål.Fødselsdato.9' });
        }
        default: {
            throw new Error(`Manglar fødselsdato-label for barn nummer ${barnNummer}`);
        }
    }
};
