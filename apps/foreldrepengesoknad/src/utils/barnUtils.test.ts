import { BarnType } from '@navikt/fp-constants';
import { Barn, FpBarnDto_fpoversikt } from '@navikt/fp-types';

import { getFamiliehendelsedato, getRegistrerteBarnOmDeFinnes } from './barnUtils';

describe('barnUtils', () => {
    it('skal returnere fødselsdato når barn er født', () => {
        const barn = {
            type: BarnType.FØDT,
            fødselsdatoer: ['2021-10-05', '2021-10-06'],
            termindato: '2021-09-05',
            antallBarn: 2,
        } satisfies Barn;

        const dato = getFamiliehendelsedato(barn);

        expect(new Date(dato)).toEqual(new Date('2021-10-05'));
    });

    it('skal returnere termindato når barn ikke er født', () => {
        const barn = {
            type: BarnType.UFØDT,
            termindato: '2021-09-05',
            antallBarn: 1,
        } satisfies Barn;

        const dato = getFamiliehendelsedato(barn);

        expect(new Date(dato)).toEqual(new Date('2021-09-05'));
    });

    it('skal returnere adopsjonsdato når barn er adoptert', () => {
        const barn = {
            type: BarnType.ADOPTERT_STEBARN,
            antallBarn: 1,
            fødselsdatoer: ['2020-05-05'],
            adopsjonsdato: '2021-01-01',
        } satisfies Barn;

        const dato = getFamiliehendelsedato(barn);

        expect(dato).toBe('2021-01-01');
    });

    describe('kobling mot registrerte barn', () => {
        const registrertBarn = {
            fødselsdato: '2021-01-01',
            fnr: '123',
            kjønn: 'M',
        } satisfies FpBarnDto_fpoversikt;
        const annetRegistrertBarn = {
            fødselsdato: '2017-01-01',
            fnr: '456',
            kjønn: 'K',
        } satisfies FpBarnDto_fpoversikt;

        it.each([
            ['samme fnr selv om fødselsdatoen er ulik', { fødselsdatoer: ['2021-01-03'], fnr: ['123'] }],
            ['samme fødselsdato når fnr mangler', { fødselsdatoer: ['2021-01-01'] }],
        ])('skal finne registrert barn med %s', (_beskrivelse, identifikasjon) => {
            const barn = { type: BarnType.FØDT, antallBarn: 1, ...identifikasjon } satisfies Barn;

            expect(getRegistrerteBarnOmDeFinnes(barn, [annetRegistrertBarn, registrertBarn])).toEqual([registrertBarn]);
        });
    });

    it('skal ikke finne registrert barn når barn er ufødt', () => {
        const barn = {
            type: BarnType.UFØDT,
            antallBarn: 1,
            termindato: '2021-09-05',
        } satisfies Barn;
        const registrerteBarn = [
            {
                fødselsdato: '2021-01-01',
                fnr: '123',
                kjønn: 'M',
                navn: {
                    fornavn: '',
                    mellomnavn: undefined,
                    etternavn: '',
                },
            },
        ] satisfies FpBarnDto_fpoversikt[];

        const registrert = getRegistrerteBarnOmDeFinnes(barn, registrerteBarn);

        expect(registrert).toBeUndefined();
    });

    it('skal ikke finne registrert barn når barn har forskjellig fødselsdato', () => {
        const barn = {
            type: BarnType.FØDT,
            fødselsdatoer: ['2021-01-01'],
            antallBarn: 1,
        } satisfies Barn;
        const registrerteBarn = [
            {
                fødselsdato: '2017-01-01',
                fnr: '123',
                kjønn: 'M',
                navn: {
                    fornavn: '',
                    mellomnavn: undefined,
                    etternavn: '',
                },
            },
        ] satisfies FpBarnDto_fpoversikt[];

        const registrert = getRegistrerteBarnOmDeFinnes(barn, registrerteBarn);

        expect(registrert!.length).toEqual(0);
    });

    it('skal ikke finne registrert barn når ingen barn er registrert fra før', () => {
        const barn = {
            type: BarnType.FØDT,
            fødselsdatoer: ['2021-01-01'],
            antallBarn: 1,
        } satisfies Barn;
        const registrerteBarn = [] satisfies FpBarnDto_fpoversikt[];

        const registrert = getRegistrerteBarnOmDeFinnes(barn, registrerteBarn);

        expect(registrert).toBeUndefined();
    });
});
