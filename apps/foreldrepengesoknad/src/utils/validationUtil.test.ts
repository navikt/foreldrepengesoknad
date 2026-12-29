import { createIntl, createIntlCache } from 'react-intl';

import messages from '../intl/nb_NO.json';
import { validateFødselsnummer } from './validationUtil';

// Create the IntlProvider to retrieve context for wrapping around.
const cache = createIntlCache();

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
    it('skal gi feilmelding når fnr er utenlandsk og inneholder ulovlige tegn', () => {
        const søkerFnr = '05510552883';
        const erUtenlandskFnr = true;
        const andrePartFnr = '887<>862024';

        const resultat = validateFødselsnummer(intl, søkerFnr, 'fødselsnummer', erUtenlandskFnr)(andrePartFnr);

        expect(resultat).toBe('<> er ugyldige tegn i feltet "fødselsnummer".');
    });

    it.each([
        { lengde: 50, forventet: null },
        { lengde: 51, forventet: 'Fødselsnummeret kan ikke inneholde mer enn 50 tegn' },
    ])('skal håndtere utenlandsk fødselsnummer på $lengde tegn', ({ lengde, forventet }) => {
        expect(validateFødselsnummer(intl, '', 'Fødselsnummer', true)('1'.repeat(lengde))).toBe(forventet);
    });
});
