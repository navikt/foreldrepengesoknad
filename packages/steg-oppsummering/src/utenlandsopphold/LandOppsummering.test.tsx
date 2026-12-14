import { render, screen } from '@testing-library/react';

import { IntlProvider } from '@navikt/fp-ui';

import nbMessages from '../intl/messages/nb_NO.json';
import { LandOppsummering } from './LandOppsummering';

describe('<LandOppsummering>', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('skal sortere utenlandsopphold kronologisk uten å endre listen', () => {
        const utenlandsoppholdListe = [
            { landkode: 'SE', fom: '2024-03-01', tom: '2024-03-05' },
            { landkode: 'ES', fom: '2022-01-01', tom: '2022-01-05' },
            { landkode: 'SE', fom: '2023-02-01', tom: '2023-02-05' },
        ];
        const opprinneligListe = [...utenlandsoppholdListe];
        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);

        render(
            <IntlProvider locale="nb" messagesGroupedByLocale={{ nb: nbMessages }}>
                <LandOppsummering utenlandsoppholdListe={utenlandsoppholdListe} />
            </IntlProvider>,
        );

        expect(screen.getAllByText(/^(Sverige|Spania)$/).map((element) => element.textContent)).toEqual([
            'Spania',
            'Sverige',
            'Sverige',
        ]);
        expect(screen.getAllByText(/^Fra /).map((element) => element.textContent)).toEqual([
            'Fra 01.01.2022 til 05.01.2022',
            'Fra 01.02.2023 til 05.02.2023',
            'Fra 01.03.2024 til 05.03.2024',
        ]);
        expect(utenlandsoppholdListe).toEqual(opprinneligListe);
        expect(consoleError).not.toHaveBeenCalled();
    });
});
