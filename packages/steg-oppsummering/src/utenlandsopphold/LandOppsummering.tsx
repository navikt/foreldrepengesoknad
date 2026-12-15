import dayjs from 'dayjs';
import { FormattedMessage, IntlShape, useIntl } from 'react-intl';

import { FormSummary } from '@navikt/ds-react';

import { UtenlandsoppholdPeriode } from '@navikt/fp-types';
import { formatDate, getCountryName } from '@navikt/fp-utils';
import { isToday } from '@navikt/fp-validation';

const formaterDato = (dato: string | undefined, intl: IntlShape) => {
    if (!dato) {
        return intl.formatMessage({ id: 'LandOppsummering.TomIkkeOppgitt' });
    }
    if (isToday(dato)) {
        return intl.formatMessage({ id: 'LandOppsummering.IDag' });
    }
    return formatDate(dato);
};

const sortOpphold = (o1: UtenlandsoppholdPeriode, o2: UtenlandsoppholdPeriode) => {
    return dayjs(o1.fom).diff(dayjs(o2.fom), 'day');
};

interface Props {
    utenlandsoppholdListe: UtenlandsoppholdPeriode[];
}

export const LandOppsummering = ({ utenlandsoppholdListe }: Props) => {
    const intl = useIntl();
    return (
        <FormSummary.Answers>
            {[...utenlandsoppholdListe].sort(sortOpphold).map((opphold) => (
                <FormSummary.Answer key={`${opphold.landkode}-${opphold.fom}-${opphold.tom ?? ''}`}>
                    <FormSummary.Label>{getCountryName(opphold.landkode, intl.locale)}</FormSummary.Label>
                    <FormSummary.Value>
                        <FormattedMessage
                            id="LandOppsummering.periode"
                            values={{ fra: formaterDato(opphold.fom, intl), til: formaterDato(opphold.tom, intl) }}
                        />
                    </FormSummary.Value>
                </FormSummary.Answer>
            ))}
        </FormSummary.Answers>
    );
};
