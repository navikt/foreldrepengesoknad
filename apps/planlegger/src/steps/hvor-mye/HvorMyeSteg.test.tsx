import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContextDataType } from 'appData/PlanleggerDataContext';

import { formatCurrencyWithKr } from '@navikt/fp-utils';

import * as stories from './HvorMyeSteg.stories';

const { FlereForsørgere, AleneforsørgerMor, FarOgFarKunFar2HarRett } = stories;

describe('<HvorMyeSteg>', () => {
    it('skal vises inputfelt for både mor og far', async () => {
        const gåTilNesteSide = vi.fn();
        const utils = render(<FlereForsørgere.Component gåTilNesteSide={gåTilNesteSide} />);

        expect(await screen.findAllByText('Hvor mye')).toHaveLength(2);

        const morLønn = utils.getByLabelText('Hva tjener Klara ca. i måneden? (valgfritt)');
        await userEvent.type(morLønn, '1000');
        const farLønn = utils.getByLabelText('Hva tjener Espen ca. i måneden? (valgfritt)');
        await userEvent.type(farLønn, '70000');

        await userEvent.click(screen.getByText('Neste'));

        expect(gåTilNesteSide).toHaveBeenNthCalledWith(1, {
            data: { lønnSøker1: '1000', lønnSøker2: '70000' },
            key: ContextDataType.HVOR_MYE,
            type: 'update',
        });
    });

    it('skal kun vise inputfelt for mor', async () => {
        render(<AleneforsørgerMor.Component />);
        expect(await screen.findAllByText('Hvor mye')).toHaveLength(2);
        expect(screen.getByText('Hva tjener du ca. i måneden? (valgfritt)')).toBeInTheDocument();
        expect(screen.queryByText('Hva tjener Espen ca. i måneden? (valgfritt)')).not.toBeInTheDocument();
    });

    it('skal vise full utregning for far2 når kun far2 har rett (far/far)', async () => {
        render(<FarOgFarKunFar2HarRett.Component />);

        expect(await screen.findAllByText('Hvor mye')).toHaveLength(2);

        const far2Lønn = screen.getByLabelText('Hva tjener Ola ca. i måneden? (valgfritt)');
        expect(screen.queryByLabelText('Hva tjener Espen ca. i måneden? (valgfritt)')).not.toBeInTheDocument();

        await userEvent.type(far2Lønn, '30000');

        expect(await screen.findByText(/Ola vil få rundt/)).toBeInTheDocument();
    });

    it('skal beregne dagsats når månedslønn har desimaler med komma', async () => {
        render(<FarOgFarKunFar2HarRett.Component />);

        const far2Lønn = await screen.findByLabelText('Hva tjener Ola ca. i måneden? (valgfritt)');
        await userEvent.type(far2Lønn, '30000,50');

        expect(await screen.findByText(/Ola vil få rundt 1\s385\skr per dag/)).toBeInTheDocument();
    });

    it('skal vise infoboks om at man ikke har rett til foreldrepenger når årslønn er under 1/2 G', async () => {
        render(<AleneforsørgerMor.Component />);

        const morLønn = await screen.findByLabelText('Hva tjener du ca. i måneden? (valgfritt)');
        await userEvent.type(morLønn, '4000');

        const satser = stories.AleneforsørgerMor.composed.args.satser;
        const minÅrslønn = Math.round(satser.grunnbeløp[0]!.verdi / 2);
        const minÅrslønnFormatted = formatCurrencyWithKr(minÅrslønn);
        const normaliserWhitespace = (tekst: string) => tekst.replaceAll(/\s+/g, ' ');

        expect(
            await screen.findByText((content) => {
                const normalisertContent = normaliserWhitespace(content);
                return (
                    normalisertContent.includes(normaliserWhitespace(`Med årslønn under ${minÅrslønnFormatted}`)) &&
                    normalisertContent.includes('har du ikke rett til foreldrepenger')
                );
            }),
        ).toBeInTheDocument();
        expect(screen.getByText(/48\s?000\s?kr i året/)).toBeInTheDocument();
        expect(
            screen.getByText((content) =>
                normaliserWhitespace(content).includes(normaliserWhitespace(`${minÅrslønnFormatted} i året`)),
            ),
        ).toBeInTheDocument();
    });

    it('skal ikke vise infoboks om manglende rett når årslønn er over 1/2 G', async () => {
        render(<AleneforsørgerMor.Component />);

        const morLønn = await screen.findByLabelText('Hva tjener du ca. i måneden? (valgfritt)');
        await userEvent.type(morLønn, '30000');

        expect(
            screen.queryByText('Med årslønn under 68 275 kr har du ikke rett til foreldrepenger'),
        ).not.toBeInTheDocument();
    });
});
