import { AnnenForelder } from 'types/AnnenForelder';

import { BarnType } from '@navikt/fp-constants';
import { Barn } from '@navikt/fp-types';

import { getStønadskvoteParams } from './getStønadskvoteParams';

const barn = {
    type: BarnType.FØDT,
    antallBarn: 1,
    fødselsdatoer: ['2024-01-01'],
} satisfies Barn;

const oppgittForelder = {
    kanIkkeOppgis: false,
    fornavn: 'Kari',
    etternavn: 'Utvikler',
    fnr: '1',
    erAleneOmOmsorg: false,
} satisfies AnnenForelder;

const rettigheter: Array<[string, 'mor' | 'far', AnnenForelder, string]> = [
    ['mor ikke kan oppgi den andre forelderen', 'mor', { kanIkkeOppgis: true }, 'ALENEOMSORG'],
    ['mor har aleneomsorg', 'mor', { ...oppgittForelder, erAleneOmOmsorg: true }, 'ALENEOMSORG'],
    ['far har aleneomsorg', 'far', { ...oppgittForelder, erAleneOmOmsorg: true }, 'ALENEOMSORG'],
    [
        'den andre forelderen har rett i Norge',
        'mor',
        { ...oppgittForelder, harRettPåForeldrepengerINorge: true },
        'BEGGE_RETT',
    ],
    [
        'den andre forelderen har rett i EØS',
        'mor',
        { ...oppgittForelder, harRettPåForeldrepengerINorge: false, harRettPåForeldrepengerIEØS: true },
        'BEGGE_RETT',
    ],
    [
        'den andre forelderen ikke har rett',
        'far',
        { ...oppgittForelder, harRettPåForeldrepengerINorge: false },
        'BARE_SØKER_RETT',
    ],
];

describe('getStønadskvoteParams', () => {
    it.each(rettigheter)(
        'skal gi riktig rettighetstype når %s',
        (_beskrivelse, rolle, annenForelder, rettighetstype) => {
            const params = getStønadskvoteParams(barn, annenForelder, { situasjon: 'fødsel', rolle }, undefined);

            expect(params.rettighetstype).toBe(rettighetstype);
        },
    );
});
