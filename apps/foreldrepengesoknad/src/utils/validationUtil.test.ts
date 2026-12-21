import { createIntl, createIntlCache } from 'react-intl';

import { getIllegalChars } from '@navikt/fp-validation';

import messages from '../intl/nb_NO.json';
import { validateFødselsnummer } from './validationUtil';

// Create the IntlProvider to retrieve context for wrapping around.
const cache = createIntlCache();

const GLYF = '\u{2F8A}';
const ERSTATNINGSTEGN = '\u{FFFD}';

const getIntlMock = () => {
    return createIntl(
        {
            locale: 'nb',
            defaultLocale: 'nb',
            messages: messages as Record<string, string>,
        },
        cache,
    );
};

describe('validationUtil', () => {
    const intl = getIntlMock();

    it('skal ikke gi feilmelding når søker oppgir gyldige fnr for seg og annen part', () => {
        const søkerFnr = '21091981146';
        const andrePartFnr = '05510552883';

        const resultat = validateFødselsnummer(intl, søkerFnr, 'fødselsnummer')(andrePartFnr);

        expect(resultat).toBeNull();
    });

    it.each([
        {
            beskrivelse: 'søker oppgir sitt eget fnr som andre parts fnr',
            andrePartFnr: '05510552883',
            forventetFeilmelding: 'Du kan ikke oppgi ditt eget fødselsnummer',
        },
        {
            beskrivelse: 'andre parts fnr er tom string',
            andrePartFnr: '',
            forventetFeilmelding: 'Du må skrive et gyldig fødselsnummer',
        },
        {
            beskrivelse: 'annen part er under seksten',
            andrePartFnr: '21091981146',
            forventetFeilmelding: 'Feil i fødselsnummer. Den andre forelderen må være over seksten år gammel',
        },
    ])('skal gi feilmelding når $beskrivelse', ({ andrePartFnr, forventetFeilmelding }) => {
        const søkerFnr = '05510552883';

        const resultat = validateFødselsnummer(intl, søkerFnr, 'fødselsnummer')(andrePartFnr);

        expect(resultat).toBe(forventetFeilmelding);
    });

    it('skal gi feilmelding når frn er utenlandsk og fnr er tom string', () => {
        const søkerFnr = '05510552883';
        const erUtenlandskFnr = true;
        const andrePartFnr = '';

        const resultat = validateFødselsnummer(intl, søkerFnr, 'fødselsnummer', erUtenlandskFnr)(andrePartFnr);

        expect(resultat).toBe('Fødselsnummer må fylles ut');
    });

    it('skal ikke gi feilmelding når frn er utenlandsk og fnr ikke tom string', () => {
        const søkerFnr = '05510552883';
        const erUtenlandskFnr = true;
        const andrePartFnr = '123';

        const resultat = validateFødselsnummer(intl, søkerFnr, 'fødselsnummer', erUtenlandskFnr)(andrePartFnr);

        expect(resultat).toBeNull();
    });
    it('skal ikke gi feilmelding når frn er utenlandsk og fnr inneholder ulovlige tegn', () => {
        const søkerFnr = '05510552883';
        const erUtenlandskFnr = true;
        const andrePartFnr = '887<>862024';

        const resultat = validateFødselsnummer(intl, søkerFnr, 'fødselsnummer', erUtenlandskFnr)(andrePartFnr);

        expect(resultat).toBe('<> er ugyldige tegn i feltet "fødselsnummer".');
    });
});

describe('getIllegalChars', () => {
    it('should return true for valids tring', () => {
        const result = getIllegalChars('abcd89217åæø');
        expect(result).toEqual('');
    });
    it('should return invalid chars for invalid string', () => {
        const result = getIllegalChars('¤Special !@#%^&*()`~<>');
        expect(result).toEqual('~<>');
    });
    it(`should return ${GLYF} (glyphen) as invalid char`, () => {
        const result = getIllegalChars(`${GLYF}Some text`);
        expect(result).toEqual(GLYF);
    });
    it(`should return ${ERSTATNINGSTEGN} (replacement char) as invalid char`, () => {
        const result = getIllegalChars(
            `Albert Åberg og/å Prøysen beholder sine nordiske tegn, mens replacement character ${ERSTATNINGSTEGN}er ikke lov`,
        );
        expect(result).toEqual(ERSTATNINGSTEGN);
    });
    it('should return empty string if all input is valid', () => {
        const result = getIllegalChars('Lovlig input.');
        expect(result).toEqual('');
    });
});
