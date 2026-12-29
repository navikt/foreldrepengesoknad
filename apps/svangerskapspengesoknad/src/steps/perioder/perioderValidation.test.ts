import { IntlShape } from 'react-intl';
import { TilOgMedDatoType } from 'types/Tilrettelegging';
import { describe, expect, it } from 'vitest';

import { validatePeriodeFom, validatePeriodeTom, validateStillingsprosentPåPerioder } from './perioderValidation';

const intl = { formatMessage: ({ id }: { id: string }) => id } as unknown as IntlShape;

describe('validateStillingsprosentPåPerioder', () => {
    it.each(['-', '.', ',', 'abc'])('avviser %j som ikke er et tall', (value) => {
        expect(validateStillingsprosentPåPerioder(intl, false, undefined, [], 100)(value)).toBe(
            'valideringsfeil.stillingsprosent.måVæreEtTall',
        );
    });

    it('avviser negativ stillingsprosent', () => {
        expect(validateStillingsprosentPåPerioder(intl, false, undefined, [], 100)('-10')).toBe(
            'valideringsfeil.stillingsprosent.kanIkkeVæreNegativ',
        );
    });

    it('avviser mer enn 100 prosent når opprinnelig stillingsprosent er 0', () => {
        const perioder = [{ fom: '2024-01-01', tom: '', stillingsprosent: '50', tomType: undefined }];
        const validate = validateStillingsprosentPåPerioder(intl, false, undefined, perioder, 0);

        expect(validate('101')).toBe('valideringsfeil.stillingsprosent.måVæreMindreEllerLik100Prosent');
        expect(validate('100')).toBeNull();
    });
});

describe('validatePeriodeFom', () => {
    const sisteDagForSvangerskapspenger = '2024-02-18';

    it('avviser startdato før behovsdatoen', () => {
        const validate = validatePeriodeFom(
            intl,
            0,
            [{ fom: '2024-01-10', tom: '', stillingsprosent: '', tomType: undefined }],
            '2024-01-10',
            sisteDagForSvangerskapspenger,
            '',
            undefined,
        );

        expect(validate('2024-01-09')).toBe('valideringsfeil.periode.fom.førBehovForTilretteleggingFom');
        expect(validate('2024-01-10')).toBeNull();
    });

    it('avviser startdato etter sluttdatoen for arbeid', () => {
        const validate = validatePeriodeFom(
            intl,
            0,
            [{ fom: '2024-01-10', tom: '', stillingsprosent: '', tomType: undefined }],
            undefined,
            sisteDagForSvangerskapspenger,
            'Arbeidsgiver',
            '2024-01-10',
        );

        expect(validate('2024-01-11')).toBe('valideringsfeil.periode.fom.etterSluttDatoArbeid');
        expect(validate('2024-01-10')).toBeNull();
    });

    it('avviser et døgns hull mellom perioder', () => {
        const perioder = [
            { fom: '2024-01-01', tom: '2024-01-10', stillingsprosent: '50', tomType: TilOgMedDatoType.VALGFRI_DATO },
        ];
        const validate = validatePeriodeFom(intl, 1, perioder, undefined, sisteDagForSvangerskapspenger, '', undefined);

        expect(validate('2024-01-12')).toBe('valideringsfeil.periode.ikkeSammenhengende');
        expect(validate('2024-01-11')).toBeNull();
    });
});

describe('validatePeriodeTom', () => {
    it('avviser sluttdato etter sluttdatoen for arbeid', () => {
        const validate = validatePeriodeTom(intl, 'Arbeidsgiver', '2024-01-10');

        expect(validate('2024-01-11')).toBe('valideringsfeil.periode.tom.etterSluttDatoArbeid');
        expect(validate('2024-01-10')).toBeNull();
    });
});
