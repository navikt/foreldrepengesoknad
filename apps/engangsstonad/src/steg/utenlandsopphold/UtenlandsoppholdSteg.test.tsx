import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ContextDataType } from 'appData/EsDataContext';
import { Path } from 'appData/paths';

import * as stories from './UtenlandsoppholdSteg.stories';

const { Default } = stories;

describe('<UtenlandsoppholdSteg>', () => {
    it.each([
        {
            beskrivelse: 'en har bodd i Norge og skal bo i Norge',
            tidligereOpphold: false,
            senereOpphold: false,
            tidligereSvar: 'Jeg har bodd i Norge',
            senereSvar: 'Jeg skal bo i Norge',
            ryddedePerioder: [ContextDataType.UTENLANDSOPPHOLD_TIDLIGERE, ContextDataType.UTENLANDSOPPHOLD_SENERE],
            nesteRute: Path.OPPSUMMERING,
        },
        {
            beskrivelse: 'en har bodd i utlandet og skal bo i Norge',
            tidligereOpphold: true,
            senereOpphold: false,
            tidligereSvar: 'Jeg har bodd helt eller delvis i utlandet',
            senereSvar: 'Jeg skal bo i Norge',
            ryddedePerioder: [ContextDataType.UTENLANDSOPPHOLD_SENERE],
            nesteRute: Path.TIDLIGERE_UTENLANDSOPPHOLD,
        },
        {
            beskrivelse: 'en har bodd i Norge og skal bo i utlandet',
            tidligereOpphold: false,
            senereOpphold: true,
            tidligereSvar: 'Jeg har bodd i Norge',
            senereSvar: 'Jeg skal bo helt eller delvis i utlandet',
            ryddedePerioder: [ContextDataType.UTENLANDSOPPHOLD_TIDLIGERE],
            nesteRute: Path.SENERE_UTENLANDSOPPHOLD,
        },
        {
            beskrivelse: 'en har bodd og skal bo i utlandet',
            tidligereOpphold: true,
            senereOpphold: true,
            tidligereSvar: 'Jeg har bodd helt eller delvis i utlandet',
            senereSvar: 'Jeg skal bo helt eller delvis i utlandet',
            ryddedePerioder: [],
            nesteRute: Path.TIDLIGERE_UTENLANDSOPPHOLD,
        },
    ])(
        'skal håndtere når $beskrivelse',
        async ({ tidligereOpphold, senereOpphold, tidligereSvar, senereSvar, ryddedePerioder, nesteRute }) => {
            const nesteStegFn = vi.fn();
            const mellomlagreOgNaviger = vi.fn();

            render(<Default.Component gåTilNesteSide={nesteStegFn} mellomlagreOgNaviger={mellomlagreOgNaviger} />);

            expect(await screen.findByText('Søknad om engangsstønad')).toBeInTheDocument();
            expect(screen.getAllByText('Bo i utlandet')).toHaveLength(2);
            expect(screen.getByText('Steg 3 av 4')).toBeInTheDocument();

            await userEvent.click(screen.getByText(tidligereSvar));
            await userEvent.click(screen.getByText(senereSvar));
            await userEvent.click(screen.getByText('Neste steg'));

            expect(nesteStegFn).toHaveBeenNthCalledWith(1, {
                data: {
                    harBoddUtenforNorgeSiste12Mnd: tidligereOpphold,
                    skalBoUtenforNorgeNeste12Mnd: senereOpphold,
                },
                key: ContextDataType.UTENLANDSOPPHOLD,
                type: 'update',
            });

            for (const [index, key] of ryddedePerioder.entries()) {
                expect(nesteStegFn).toHaveBeenNthCalledWith(index + 2, {
                    data: undefined,
                    key,
                    type: 'update',
                });
            }

            expect(nesteStegFn).toHaveBeenCalledTimes(ryddedePerioder.length + 2);
            expect(nesteStegFn).toHaveBeenNthCalledWith(ryddedePerioder.length + 2, {
                data: nesteRute,
                key: ContextDataType.CURRENT_PATH,
                type: 'update',
            });
            expect(mellomlagreOgNaviger).toHaveBeenCalledOnce();
        },
    );
});
