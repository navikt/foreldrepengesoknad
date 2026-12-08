import { IntlShape, useIntl } from 'react-intl';
import { AnnenForelder } from 'types/AnnenForelder';

import { EksternArbeidsforholdDto_fpoversikt, KontoTypeUttak, NavnPåForeldre, UttakDto } from '@navikt/fp-types';

import { getAktivitetTekst } from '../OppsummeringUtils';
import { Feltoppsummering } from './Feltoppsummering';

interface Props {
    uttak: UttakDto;
    navnPåForeldre: NavnPåForeldre;
    registrerteArbeidsforhold: EksternArbeidsforholdDto_fpoversikt[] | undefined;
    annenForelder: AnnenForelder;
    erSøker: boolean;
}

// Gradering av overført kvote er bare mulig når den andre forelderen er syk eller innlagt.
const kanGraderes = (uttak: UttakDto) =>
    uttak.overføringÅrsak === 'SYKDOM_ANNEN_FORELDER' || uttak.overføringÅrsak === 'INSTITUSJONSOPPHOLD_ANNEN_FORELDER';

const getNavnPåAnnenForelder = (navnPåForeldre: NavnPåForeldre, konto: KontoTypeUttak | undefined, intl: IntlShape) => {
    if (konto === 'FEDREKVOTE') {
        return navnPåForeldre.farMedmor;
    }
    if (konto === 'MØDREKVOTE') {
        return navnPåForeldre.mor;
    }
    return intl.formatMessage({ id: 'annen.forelder' });
};

export const Overføringsperiodedetaljer = ({
    uttak,
    navnPåForeldre,
    registrerteArbeidsforhold,
    annenForelder,
    erSøker,
}: Props) => {
    const intl = useIntl();
    const navnAnnenForelder = getNavnPåAnnenForelder(navnPåForeldre, uttak.kontoType, intl);
    return (
        <>
            <Feltoppsummering
                feltnavn={intl.formatMessage({ id: 'oppsummering.uttak.årsak' })}
                verdi={getÅrsakTekst(intl, uttak, navnAnnenForelder)}
            />
            {kanGraderes(uttak) && (
                <Feltoppsummering
                    feltnavn={intl.formatMessage(
                        { id: 'oppsummering.uttak.kombineresMedarbeid' },
                        { erSøker, fornavn: annenForelder.kanIkkeOppgis ? '' : annenForelder.fornavn },
                    )}
                    verdi={uttak.gradering ? intl.formatMessage({ id: 'ja' }) : intl.formatMessage({ id: 'nei' })}
                />
            )}
            {uttak.gradering?.arbeidstidprosent && (
                <Feltoppsummering
                    feltnavn={intl.formatMessage({ id: 'oppsummering.uttak.stillingsprosent' })}
                    verdi={uttak.gradering.arbeidstidprosent.toString()}
                />
            )}
            {uttak.gradering?.aktivitet && erSøker && (
                <Feltoppsummering
                    feltnavn={intl.formatMessage({ id: 'oppsummering.uttak.arbeidstaker.label' })}
                    verdi={getAktivitetTekst(intl, uttak.gradering.aktivitet, registrerteArbeidsforhold)}
                />
            )}
        </>
    );
};

const getÅrsakTekst = (intl: IntlShape, uttak: UttakDto, navnAnnenForelder: string) => {
    const { overføringÅrsak } = uttak;

    if (overføringÅrsak === 'ALENEOMSORG') {
        return intl.formatMessage({ id: 'uttaksplan.overføringsårsaktype.ALENEOMSORG' }, { navnAnnenForelder });
    }
    if (overføringÅrsak === 'IKKE_RETT_ANNEN_FORELDER') {
        return intl.formatMessage(
            { id: 'uttaksplan.overføringsårsaktype.IKKE_RETT_ANNEN_FORELDER' },
            { navnAnnenForelder },
        );
    }
    if (overføringÅrsak === 'INSTITUSJONSOPPHOLD_ANNEN_FORELDER') {
        return intl.formatMessage(
            { id: 'uttaksplan.overføringsårsaktype.INSTITUSJONSOPPHOLD_ANNEN_FORELDER' },
            { navnAnnenForelder },
        );
    }
    if (overføringÅrsak === 'SYKDOM_ANNEN_FORELDER') {
        return intl.formatMessage(
            { id: 'uttaksplan.overføringsårsaktype.SYKDOM_ANNEN_FORELDER' },
            { navnAnnenForelder },
        );
    }

    return '';
};
