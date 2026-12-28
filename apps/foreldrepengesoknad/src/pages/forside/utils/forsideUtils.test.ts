import dayjs from 'dayjs';

import { FpBarnDto_fpoversikt, FpSak_fpoversikt } from '@navikt/fp-types';

import { ValgtBarn, ValgtBarnType } from '../../../types/ValgtBarn';
import { SelectableBarnOptions } from '../types/ForsideFormValues';
import { bestemSøknadsstart, getSelectableBarnOptions } from './forsideUtils';

const fødselsdato = dayjs().subtract(1, 'year').format('YYYY-MM-DD');
const sak = {
    dekningsgrad: 'HUNDRE',
    familiehendelse: {
        fødselsdato: fødselsdato,
        antallBarn: 1,
    },
    gjeldendeVedtak: { perioder: [] },
    harAnnenForelderTilsvarendeRettEØS: false,
    gjelderAdopsjon: false,
    kanSøkeOmEndring: true,
    morUføretrygd: false,
    rettighetType: 'BEGGE_RETT',
    sakAvsluttet: false,
    sakTilhørerMor: true,
    saksnummer: '123456',
    ønskerJustertUttakVedFødsel: false,
    oppdatertTidspunkt: '2022-05-06',
    åpenBehandling: undefined,
    annenPart: { fnr: '123456789' },
    barn: [{ fnr: '987654321' }],
    forelder: 'MOR',
} satisfies FpSak_fpoversikt;

describe('forsideUtils - getSelectableBarnOptions', () => {
    const barnFraPDL = {
        navn: { fornavn: 'Grønn', etternavn: 'Dinosaur' },
        fødselsdato: fødselsdato,
        fnr: '123456789',
        kjønn: 'K',
    } satisfies FpBarnDto_fpoversikt;
    const barnFraPDL2 = {
        navn: { fornavn: 'Svart', etternavn: 'Edderkopp' },
        fødselsdato: dayjs(fødselsdato).add(2, 'month').format('YYYY-MM-DD'),
        fnr: '123456780',
        kjønn: 'K',
    } satisfies FpBarnDto_fpoversikt;
    const barnTvilling = {
        navn: { fornavn: 'Blå', etternavn: 'Dinosaur' },
        fødselsdato: dayjs(fødselsdato).add(1, 'day').format('YYYY-MM-DD'),
        fnr: '123456788',
        kjønn: 'K',
    } satisfies FpBarnDto_fpoversikt;
    const barnMerEnn3ÅrOg3Mnd = {
        navn: { fornavn: 'Blå', etternavn: 'Dinosaur' },
        fødselsdato: '2019-09-21',
        fnr: '123456788',
        kjønn: 'K',
    } satisfies FpBarnDto_fpoversikt;
    it('skal kun returnere ett barn hvis barn fra PDL og sak har fødselsdato', () => {
        const result = getSelectableBarnOptions([sak], [barnFraPDL]);
        expect(result.length).toBe(1);
        expect(result[0]!.fornavn).toEqual(['Grønn ']);
        expect(result[0]!.fnr).toEqual(['123456789']);
    });
    it('skal returnere to barn hvis barn fra PDL og barn ikke har samme fødselsdato som saken', () => {
        const result = getSelectableBarnOptions([sak], [barnFraPDL2]);
        expect(result.length).toBe(2);
        expect(result[0]!.fornavn).toEqual(undefined);
        expect(result[0]!.fnr).toEqual(undefined);
        expect(result[1]!.fornavn).toEqual(['Svart']);
        expect(result[1]!.fnr).toEqual(['123456780']);
    });
    it('skal returnere kun ett valgt hvis to barn fra PDL er født innen en dag fra hverandre', () => {
        const result = getSelectableBarnOptions([], [barnFraPDL, barnTvilling]);
        expect(result.length).toBe(1);
        expect(result[0]!.fornavn).toEqual(['Grønn ', 'Blå ']);
        expect(result[0]!.fnr).toEqual(['123456789', '123456788']);
    });
    it('skal ikke vise barna fra pdl som er over 3 år gamle og 3 måneder', () => {
        const result = getSelectableBarnOptions([], [barnMerEnn3ÅrOg3Mnd]);
        expect(result.length).toBe(0);
    });

    describe('døde barn', () => {
        const dødsdatoForMerEnn3MndSiden = dayjs().subtract(3, 'month').subtract(1, 'day').format('YYYY-MM-DD');
        const dødsdatoForMindreEnn3MndSiden = dayjs().subtract(3, 'month').add(1, 'day').format('YYYY-MM-DD');
        const dødfødtBarn = {
            fødselsdato: dødsdatoForMerEnn3MndSiden,
            dødsdato: dødsdatoForMerEnn3MndSiden,
            fnr: '123456787',
            kjønn: 'K',
        } satisfies FpBarnDto_fpoversikt;
        const sakForDødfødtBarn = {
            ...sak,
            familiehendelse: { ...sak.familiehendelse, fødselsdato: dødfødtBarn.fødselsdato },
        } satisfies FpSak_fpoversikt;

        it('skal vise barn som døde for mindre enn 3 måneder siden', () => {
            const result = getSelectableBarnOptions([], [{ ...barnFraPDL, dødsdato: dødsdatoForMindreEnn3MndSiden }]);

            expect(result).toHaveLength(1);
            expect(result[0]!.alleBarnaLever).toBe(false);
        });

        it.each([
            ['barn som døde', { ...barnFraPDL, dødsdato: dødsdatoForMerEnn3MndSiden }],
            ['dødfødt barn', dødfødtBarn],
        ])('skal ikke vise %s for mer enn 3 måneder siden når det ikke finnes sak', (_beskrivelse, barn) => {
            expect(getSelectableBarnOptions([], [barn])).toHaveLength(0);
        });

        it.each([
            ['barn som døde', sak, { ...barnFraPDL, dødsdato: dødsdatoForMerEnn3MndSiden }],
            ['dødfødt barn', sakForDødfødtBarn, dødfødtBarn],
        ])('skal vise %s for mer enn 3 måneder siden når det finnes sak', (_beskrivelse, sakForBarnet, barn) => {
            const result = getSelectableBarnOptions([sakForBarnet], [barn]);

            expect(result).toHaveLength(1);
            expect(result[0]!.sak).toBe(sakForBarnet);
            expect(result[0]!.fnr).toEqual([barn.fnr]);
            expect(result[0]!.alleBarnaLever).toBe(false);
        });

        it('skal ikke vise tvillinger når en av dem døde for mer enn 3 måneder siden og det ikke finnes sak', () => {
            const result = getSelectableBarnOptions(
                [],
                [barnFraPDL, { ...barnTvilling, dødsdato: dødsdatoForMerEnn3MndSiden }],
            );

            expect(result).toHaveLength(0);
        });

        it('skal vise tvillinger med sak selv om en av dem døde for mer enn 3 måneder siden', () => {
            const result = getSelectableBarnOptions(
                [{ ...sak, familiehendelse: { ...sak.familiehendelse, antallBarn: 2 } }],
                [barnFraPDL, { ...barnTvilling, dødsdato: dødsdatoForMerEnn3MndSiden }],
            );

            expect(result).toHaveLength(1);
            expect(result[0]!.fnr).toEqual([barnFraPDL.fnr, barnTvilling.fnr]);
            expect(result[0]!.alleBarnaLever).toBe(false);
        });
    });

    it('skal bare skjule barnet som hører til den avsluttede saken', () => {
        const result = getSelectableBarnOptions([{ ...sak, sakAvsluttet: true }], [barnFraPDL, barnFraPDL2]);

        expect(result).toHaveLength(1);
        expect(result[0]!.fnr).toEqual([barnFraPDL2.fnr]);
    });

    it('skal ikke koble barn med annen registrert annen part til termin-sak', () => {
        const termindato = dayjs().subtract(2, 'month').format('YYYY-MM-DD');
        const terminSak = {
            ...sak,
            sakTilhørerMor: false,
            forelder: 'FAR_MEDMOR',
            familiehendelse: { termindato, antallBarn: 1 },
            annenPart: { fnr: '11111111111' },
            barn: undefined,
        } satisfies FpSak_fpoversikt;
        const barnetTilSaken = {
            fødselsdato: termindato,
            fnr: '22222222222',
            kjønn: 'K',
            annenPart: { fnr: '11111111111', navn: { fornavn: 'Mor', etternavn: 'En' } },
        } satisfies FpBarnDto_fpoversikt;
        const barnMedAnnenMor = {
            fødselsdato: dayjs(termindato).subtract(2, 'month').format('YYYY-MM-DD'),
            fnr: '33333333333',
            kjønn: 'M',
            annenPart: { fnr: '44444444444', navn: { fornavn: 'Mor', etternavn: 'To' } },
        } satisfies FpBarnDto_fpoversikt;

        const result = getSelectableBarnOptions([terminSak], [barnMedAnnenMor, barnetTilSaken]);

        expect(result.length).toBe(2);
        expect(result[0]!.sak).toBe(terminSak);
        expect(result[0]!.fnr).toEqual(['22222222222']);
        expect(result[1]!.sak).toBeUndefined();
        expect(result[1]!.fnr).toEqual(['33333333333']);
    });
    it('skal ikke koble barn med annen registrert annen part til sak med fødselsdato uten barn', () => {
        const fødselssak = {
            ...sak,
            annenPart: { fnr: '11111111111' },
            barn: undefined,
        } satisfies FpSak_fpoversikt;
        const barnMedAnnenMor = {
            fødselsdato,
            fnr: '33333333333',
            kjønn: 'M',
            annenPart: { fnr: '44444444444', navn: { fornavn: 'Mor', etternavn: 'To' } },
        } satisfies FpBarnDto_fpoversikt;

        const result = getSelectableBarnOptions([fødselssak], [barnMedAnnenMor]);

        expect(result.length).toBe(2);
        expect(result[0]!.fnr).toBeUndefined();
        expect(result[1]!.sak).toBeUndefined();
        expect(result[1]!.fnr).toEqual(['33333333333']);
    });
    it('skal koble barn uten registrert annen part til sak med samme fødselsdato', () => {
        const fødselssak = {
            ...sak,
            annenPart: { fnr: '11111111111' },
            barn: undefined,
        } satisfies FpSak_fpoversikt;

        const result = getSelectableBarnOptions([fødselssak], [barnFraPDL]);

        expect(result.length).toBe(1);
        expect(result[0]!.fnr).toEqual(['123456789']);
    });
});

describe('forsideUtils - gruppering av PDL-barn', () => {
    const barnA = {
        fnr: '22222222222',
        fødselsdato,
        kjønn: 'K',
        annenPart: { fnr: '11111111111', navn: { fornavn: 'Mor', etternavn: 'En' } },
    } satisfies FpBarnDto_fpoversikt;
    const barnB = {
        ...barnA,
        fnr: '33333333333',
        annenPart: { fnr: '44444444444', navn: { fornavn: 'Mor', etternavn: 'To' } },
    } satisfies FpBarnDto_fpoversikt;

    it.each(['termin', 'fødsel', 'uten sak'] as const)('skal holde barn med ulike mødre atskilt ved %s', (sakstype) => {
        const valgtSak = {
            ...sak,
            sakTilhørerMor: false,
            forelder: 'FAR_MEDMOR',
            barn: undefined,
            annenPart: { fnr: barnA.annenPart.fnr },
            familiehendelse:
                sakstype === 'termin' ? { termindato: fødselsdato, antallBarn: 1 } : { fødselsdato, antallBarn: 1 },
        } satisfies FpSak_fpoversikt;

        for (const registrerteBarn of [
            [barnA, barnB],
            [barnB, barnA],
        ]) {
            const result = getSelectableBarnOptions(sakstype === 'uten sak' ? [] : [valgtSak], registrerteBarn);

            expect(result).toHaveLength(2);
            expect(result.find((barn) => barn.fnr?.includes(barnA.fnr))).toMatchObject({
                fnr: [barnA.fnr],
                antallBarn: 1,
            });
            expect(result.find((barn) => barn.fnr?.includes(barnB.fnr))).toMatchObject({
                fnr: [barnB.fnr],
                antallBarn: 1,
                annenForelder: barnB.annenPart,
            });
            expect(result.find((barn) => barn.fnr?.includes(barnB.fnr))?.sak).toBeUndefined();
        }
    });

    it('skal ikke gjenbruke barn fra en sak i et flerlingvalg selv om annen part er lik', () => {
        const valgtSak = {
            ...sak,
            barn: [{ fnr: barnA.fnr }],
            annenPart: { fnr: barnA.annenPart.fnr },
            familiehendelse: { termindato: fødselsdato, antallBarn: 1 },
        } satisfies FpSak_fpoversikt;

        const result = getSelectableBarnOptions([valgtSak], [barnA, { ...barnB, annenPart: barnA.annenPart }]);

        expect(result).toHaveLength(2);
        expect(result.map((barn) => barn.fnr)).toEqual([[barnA.fnr], [barnB.fnr]]);
        expect(result.map((barn) => barn.antallBarn)).toEqual([1, 1]);
    });

    it('skal fortsatt gruppere tvillinger med samme annen part', () => {
        const result = getSelectableBarnOptions([], [barnA, { ...barnB, annenPart: barnA.annenPart }]);

        expect(result).toHaveLength(1);
        expect(result[0]).toMatchObject({ antallBarn: 2, annenForelder: barnA.annenPart });
        expect(result[0]?.fnr).toEqual(expect.arrayContaining([barnA.fnr, barnB.fnr]));
    });
});

describe('forsideUtils - bestemSøknadsstart', () => {
    const lagValgtBarn = (overrides: Partial<ValgtBarn>): ValgtBarn => ({
        id: 'barn-1',
        type: ValgtBarnType.FØDT,
        antallBarn: 1,
        sortableDato: fødselsdato,
        alleBarnaLever: true,
        ...overrides,
    });

    it('skal returnere PLANLAGT_BARN når brukaren vel det planlagte barnet frå planleggjaren', () => {
        const start = bestemSøknadsstart(
            { harForståttRettigheterOgPlikter: true, valgteBarn: SelectableBarnOptions.SØKNAD_GJELDER_PLANLAGT_BARN },
            [],
            [],
        );
        expect(start.type).toBe('PLANLAGT_BARN');
    });

    it('skal returnere NYTT_BARN når valt id ikkje finst blant selectableBarn', () => {
        const start = bestemSøknadsstart(
            { harForståttRettigheterOgPlikter: true, valgteBarn: SelectableBarnOptions.SØKNAD_GJELDER_NYTT_BARN },
            [lagValgtBarn({ id: 'barn-1' })],
            [],
        );
        expect(start.type).toBe('NYTT_BARN');
    });

    it('skal returnere ENDRING når valt barn kan søke om endring og saka finst', () => {
        const valgteBarn = lagValgtBarn({ id: 'barn-1', kanSøkeOmEndring: true, sak });
        const start = bestemSøknadsstart(
            { harForståttRettigheterOgPlikter: true, valgteBarn: 'barn-1' },
            [valgteBarn],
            [sak],
        );
        expect(start).toEqual({ type: 'ENDRING', valgteBarn, sak });
    });

    it('skal returnere NY_FRA_BARN når valt barn ikkje kan søke om endring', () => {
        const valgteBarn = lagValgtBarn({ id: 'barn-1', kanSøkeOmEndring: false, sak });
        const start = bestemSøknadsstart(
            { harForståttRettigheterOgPlikter: true, valgteBarn: 'barn-1' },
            [valgteBarn],
            [sak],
        );
        expect(start).toEqual({ type: 'NY_FRA_BARN', valgteBarn });
    });

    it('skal returnere NY_FRA_BARN når barnet kan endrast men saka ikkje finst i saker', () => {
        const valgtBarn = lagValgtBarn({ id: 'barn-1', kanSøkeOmEndring: true, sak });
        const start = bestemSøknadsstart(
            { harForståttRettigheterOgPlikter: true, valgteBarn: 'barn-1' },
            [valgtBarn],
            [],
        );
        expect(start.type).toBe('NY_FRA_BARN');
    });
});
