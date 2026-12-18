import { EksternArbeidsforholdDto_fpoversikt } from '@navikt/fp-types';

import { getAktiveArbeidsforhold, getFørsteUttaksdag2UkerFørFødsel } from './arbeidsforholdUtils';

const lagArbeidsforhold = (fom: string, tom?: string): EksternArbeidsforholdDto_fpoversikt => ({
    arbeidsgiverId: '123456789',
    arbeidsgiverIdType: 'orgnr',
    arbeidsgiverNavn: 'Arbeidsgiver AS',
    stillingsprosent: 100,
    fom,
    tom,
});

describe('arbeidsforholdUtils', () => {
    describe('getFørsteUttaksdag2UkerFørFødsel', () => {
        it('skal gi to uker før termin når fødsel skjer på termindato', () => {
            // Mandag 8. januar er nærmeste ukedag på/etter søndag 7. januar (termin 21.01 - 2 uker).
            expect(getFørsteUttaksdag2UkerFørFødsel('2024-01-21', '2024-01-21')).toEqual('2024-01-08');
        });

        it('skal gi to uker før termin når fødsel skjer etter termin', () => {
            const termindato = '2024-01-21';
            const fødselsdato = '2024-02-04';
            expect(getFørsteUttaksdag2UkerFørFødsel(fødselsdato, termindato)).toEqual('2024-01-08');
        });

        it('skal gi to uker før fødsel når barnet er født mer enn to uker før termin', () => {
            // Regression test for TFP-5892: fødsel skjer 6 uker før termin. Da skal far/medmor
            // kunne starte to uker før fødselsdatoen, ikke først fra fødselsdatoen.
            const termindato = '2024-03-03';
            const fødselsdato = '2024-01-21';
            expect(getFørsteUttaksdag2UkerFørFødsel(fødselsdato, termindato)).toEqual('2024-01-08');
        });

        it('skal falle tilbake til to uker før fødsel når termindato mangler', () => {
            expect(getFørsteUttaksdag2UkerFørFødsel('2024-01-21', undefined)).toEqual('2024-01-08');
        });
    });

    describe('getAktiveArbeidsforhold', () => {
        // Mor: første uttaksdag tre uker før termin mandag 1. mars 2027 er mandag 8. februar.
        const termindato = '2027-03-01';

        it('skal ikke ta med arbeidsforhold som starter etter familiehendelsen', () => {
            const framtidig = lagArbeidsforhold('2027-09-01');
            const starterPåTermin = lagArbeidsforhold(termindato);

            expect(getAktiveArbeidsforhold([framtidig, starterPåTermin], false, false, termindato, termindato)).toEqual(
                [starterPåTermin],
            );
        });

        it('skal ikke ta med arbeidsforhold som sluttet dagen før første mulige uttaksdag', () => {
            const sluttetFør = lagArbeidsforhold('2020-01-01', '2027-02-07');
            const sluttetPåFørsteUttaksdag = lagArbeidsforhold('2020-01-01', '2027-02-08');

            expect(
                getAktiveArbeidsforhold([sluttetFør, sluttetPåFørsteUttaksdag], false, false, termindato, termindato),
            ).toEqual([sluttetPåFørsteUttaksdag]);
        });

        it('skal regne fra to uker før termin for far når barnet er født etter termin', () => {
            const fødselsdato = '2027-03-15';
            const sluttetMellomTerminOgFødselMinusToUker = lagArbeidsforhold('2020-01-01', '2027-02-20');

            expect(
                getAktiveArbeidsforhold([sluttetMellomTerminOgFødselMinusToUker], false, true, fødselsdato, termindato),
            ).toEqual([sluttetMellomTerminOgFødselMinusToUker]);
        });
    });
});
