import { act, fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ReactElement } from 'react';

import { IntlProvider } from '../intl/IntlProvider';
import nbMessages from '../intl/messages/nb_NO.json';
import { Calendar } from './Calendar';
import * as stories from './Calendar.stories';
import { CalendarPeriod } from './types/CalendarPeriod';

const { Default, IkkeVisUkenr, PeriodsThatSpanOverAYear } = stories;

const renderMedIntl = (ui: ReactElement) =>
    render(ui, {
        wrapper: ({ children }) => (
            <IntlProvider locale="nb" messagesGroupedByLocale={{ nb: nbMessages }}>
                {children}
            </IntlProvider>
        ),
    });

const finnDagerMedTabIndex0 = (container: HTMLElement) => container.querySelectorAll('button[tabindex="0"]');

describe('<Calendar>', () => {
    it('skal ikke flytte fokus inn i kalenderen når den vises', () => {
        const { rerender } = renderMedIntl(
            <Calendar periods={[]} firstDateInCalendar="2024-01-01" setSelectedPeriods={() => undefined} />,
        );

        expect(document.body).toHaveFocus();

        rerender(<Calendar periods={[]} firstDateInCalendar="2024-02-01" setSelectedPeriods={() => undefined} />);

        expect(document.body).toHaveFocus();
    });

    it('skal flytte fokus til første ukedag i måneden for hver ny forespørsel, og ikke ta fokus tilbake ved rerender', () => {
        const kalender = (monthToMoveFocusTo?: { month: string }, periods: CalendarPeriod[] = []) => (
            <Calendar
                periods={periods}
                firstDateInCalendar="2024-01-01"
                lastDateInCalendar="2024-03-31"
                setSelectedPeriods={() => undefined}
                monthToMoveFocusTo={monthToMoveFocusTo}
            />
        );
        const { rerender } = renderMedIntl(kalender());

        const forespørsel = { month: '2024-03-15' };
        rerender(kalender(forespørsel));

        expect(screen.getByRole('button', { name: 'fredag 1. mars 2024, Uke 9' })).toHaveFocus();

        act(() => screen.getByRole('button', { name: 'tirsdag 2. januar 2024, Uke 1' }).focus());
        rerender(kalender(forespørsel, [{ fom: '2024-01-08', tom: '2024-01-12', color: 'BLUE' }]));

        expect(screen.getByRole('button', { name: 'tirsdag 2. januar 2024, Uke 1' })).toHaveFocus();

        rerender(kalender({ month: '2024-03-15' }));

        expect(screen.getByRole('button', { name: 'fredag 1. mars 2024, Uke 9' })).toHaveFocus();
    });

    it('skal ikke flytte fokus inn i kalenderen i lesemodus', () => {
        render(<Default.Component />);

        expect(document.body).toHaveFocus();
    });

    it('skal ha nøyaktig én dag i tab-rekkefølgen på tvers av måneder', async () => {
        const { container } = renderMedIntl(
            <Calendar
                periods={[]}
                firstDateInCalendar="2024-06-01"
                lastDateInCalendar="2024-08-31"
                setSelectedPeriods={() => undefined}
            />,
        );

        expect(finnDagerMedTabIndex0(container)).toHaveLength(1);
        expect(finnDagerMedTabIndex0(container)[0]).toHaveAccessibleName('mandag 3. juni 2024, Uke 23');

        await userEvent.tab();
        expect(screen.getByRole('button', { name: 'mandag 3. juni 2024, Uke 23' })).toHaveFocus();

        fireEvent.focus(screen.getByRole('button', { name: 'mandag 1. juli 2024, Uke 27' }));

        expect(finnDagerMedTabIndex0(container)).toHaveLength(1);
        expect(finnDagerMedTabIndex0(container)[0]).toHaveAccessibleName('mandag 1. juli 2024, Uke 27');
    });

    it('skal ha én dag i tab-rekkefølgen når måneden med aktiv dag forsvinner', () => {
        const { container, rerender } = renderMedIntl(
            <Calendar
                periods={[]}
                firstDateInCalendar="2024-01-01"
                lastDateInCalendar="2024-03-31"
                setSelectedPeriods={() => undefined}
            />,
        );

        fireEvent.focus(screen.getByRole('button', { name: 'fredag 1. mars 2024, Uke 9' }));

        rerender(
            <Calendar
                periods={[]}
                firstDateInCalendar="2024-01-01"
                lastDateInCalendar="2024-02-29"
                setSelectedPeriods={() => undefined}
            />,
        );

        expect(finnDagerMedTabIndex0(container)).toHaveLength(1);
        expect(finnDagerMedTabIndex0(container)[0]).toHaveAccessibleName('mandag 1. januar 2024, Uke 1');
        expect(document.body).toHaveFocus();
    });

    it('skal flytte fokus med piltaster, også til neste måned', async () => {
        renderMedIntl(
            <Calendar
                periods={[]}
                firstDateInCalendar="2024-01-01"
                lastDateInCalendar="2024-02-29"
                setSelectedPeriods={() => undefined}
            />,
        );

        await userEvent.tab();
        expect(screen.getByRole('button', { name: 'mandag 1. januar 2024, Uke 1' })).toHaveFocus();

        await userEvent.keyboard('{ArrowRight}');
        expect(screen.getByRole('button', { name: 'tirsdag 2. januar 2024, Uke 1' })).toHaveFocus();

        act(() => screen.getByRole('button', { name: 'onsdag 31. januar 2024, Uke 5' }).focus());
        await userEvent.keyboard('{ArrowDown}');
        expect(screen.getByRole('button', { name: 'onsdag 7. februar 2024, Uke 6' })).toHaveFocus();
    });

    it('skal gå innom helgedager med piltaster, forklare dem for skjermleser og ikke la dem velges', async () => {
        const setSelectedPeriods = vi.fn();
        renderMedIntl(
            <Calendar periods={[]} firstDateInCalendar="2024-01-01" setSelectedPeriods={setSelectedPeriods} />,
        );

        act(() => screen.getByRole('button', { name: 'fredag 5. januar 2024, Uke 1' }).focus());
        await userEvent.keyboard('{ArrowRight}');

        const lørdag = screen.getByRole('button', {
            name: 'lørdag 6. januar 2024, Uke 1, helg',
        });
        expect(lørdag).toHaveFocus();
        expect(lørdag).toHaveAttribute('aria-disabled', 'true');

        await userEvent.keyboard('{Enter}');
        await userEvent.keyboard(' ');
        expect(setSelectedPeriods).not.toHaveBeenCalled();

        await userEvent.keyboard('{ArrowRight}');
        expect(screen.getByRole('button', { name: /^søndag 7\. januar 2024, Uke 1, helg/ })).toHaveFocus();

        await userEvent.keyboard('{ArrowRight}');
        expect(screen.getByRole('button', { name: 'mandag 8. januar 2024, Uke 2' })).toHaveFocus();
    });

    it('skal ikke la dager etter siste valgbare dag velges', async () => {
        const setSelectedPeriods = vi.fn();
        renderMedIntl(
            <Calendar
                periods={[]}
                firstDateInCalendar="2028-05-01"
                lastDateInCalendar="2028-05-31"
                lastSelectableDate="2028-05-08"
                setSelectedPeriods={setSelectedPeriods}
            />,
        );

        expect(screen.getByRole('button', { name: 'fredag 5. mai 2028, Uke 18' })).not.toHaveAttribute('aria-disabled');

        const sisteDag = screen.getByRole('button', { name: 'mandag 8. mai 2028, Uke 19' });
        expect(sisteDag).not.toHaveAttribute('aria-disabled');
        await userEvent.click(sisteDag);
        expect(setSelectedPeriods).toHaveBeenCalledTimes(1);

        const dagenEtter = screen.getByRole('button', { name: 'tirsdag 9. mai 2028, Uke 19, kan ikke velges' });
        expect(dagenEtter).toHaveAttribute('aria-disabled', 'true');
        await userEvent.click(dagenEtter);
        act(() => dagenEtter.focus());
        await userEvent.keyboard('{Enter}');
        expect(setSelectedPeriods).toHaveBeenCalledTimes(1);
    });

    it('skal kalle helgedager bare helg i lesemodus', () => {
        renderMedIntl(<Calendar periods={[]} firstDateInCalendar="2024-01-01" />);

        expect(screen.getByRole('cell', { name: 'lørdag 6. januar 2024, Uke 1, helg' })).not.toHaveAttribute(
            'aria-disabled',
        );
    });

    it.each([true, false])(
        'skal ikke lese periodeteksten på helgedager, men beholde merkedager på helg (redigerbar: %s)',
        (redigerbar) => {
            renderMedIntl(
                <Calendar
                    periods={[
                        {
                            fom: '2024-01-06',
                            tom: '2024-01-06',
                            color: 'NONE',
                            srText: 'Termindato',
                            icon: <span />,
                            iconFull: true,
                        },
                        { fom: '2024-01-01', tom: '2024-01-31', color: 'BLUE', srText: 'Mors periode' },
                    ]}
                    firstDateInCalendar="2024-01-01"
                    lastDateInCalendar="2024-01-31"
                    setSelectedPeriods={redigerbar ? () => undefined : undefined}
                />,
            );

            const rolle = redigerbar ? 'button' : 'cell';
            expect(
                screen.getByRole(rolle, { name: 'lørdag 6. januar 2024, Termindato, Uke 1, helg' }),
            ).toBeInTheDocument();
            expect(screen.getByRole(rolle, { name: 'søndag 7. januar 2024, Uke 1, helg' })).toBeInTheDocument();
            expect(screen.getByRole(rolle, { name: 'mandag 8. januar 2024, Mors periode, Uke 2' })).toBeInTheDocument();
        },
    );

    it('skal beholde fokus når piltast peker utenfor kalenderen', async () => {
        const { container } = renderMedIntl(
            <Calendar periods={[]} firstDateInCalendar="2024-01-01" setSelectedPeriods={() => undefined} />,
        );

        await userEvent.tab();
        await userEvent.keyboard('{ArrowUp}');

        expect(screen.getByRole('button', { name: 'mandag 1. januar 2024, Uke 1' })).toHaveFocus();
        expect(finnDagerMedTabIndex0(container)).toHaveLength(1);
    });

    it('lar nettleseren håndtere zoom og andre snarveier når første kalenderdag har fokus', async () => {
        renderMedIntl(<Calendar periods={[]} firstDateInCalendar="2024-01-01" setSelectedPeriods={() => undefined} />);

        await userEvent.tab();
        const førsteDag = screen.getByRole('button', { name: 'mandag 1. januar 2024, Uke 1' });
        expect(førsteDag).toHaveFocus();

        for (const options of [
            { key: '+', ctrlKey: true },
            { key: '=', ctrlKey: true },
            { key: '+', metaKey: true },
            { key: 'a' },
            { key: 'ArrowRight', ctrlKey: true },
        ]) {
            const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...options });
            fireEvent(førsteDag, event);
            expect(event.defaultPrevented).toBe(false);
        }

        const pilHøyre = new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true });
        fireEvent(førsteDag, pilHøyre);
        expect(pilHøyre.defaultPrevented).toBe(true);
    });

    it('skal vise riktige dagmarkeringer og familiehendelse', () => {
        const { container } = render(<Default.Component />);

        expect(container.querySelectorAll('[data-periode-color="NONE"]')).toHaveLength(22);
        expect(container.querySelectorAll('[data-periode-color="GRAY"]')).toHaveLength(69);
        expect(container.querySelectorAll('[data-periode-color="BLUE"]')).toHaveLength(68);
        expect(container.querySelectorAll('[data-periode-color="LIGHTGREEN"]')).toHaveLength(85);
        expect(screen.getByRole('cell', { name: 'onsdag 21. februar 2024, Termindato, Uke 8' })).toContainElement(
            screen.getByTestId('day:21;dayColor:BLUE;with-icon'),
        );
    });

    it('skal vise korrekt navn på måneder når perioden går over to år', () => {
        render(<PeriodsThatSpanOverAYear.Component />);

        expect(screen.getAllByRole('heading', { level: 4 })).toHaveLength(18);
        expect(screen.getByText('Februar 2024')).toBeInTheDocument();
        expect(screen.getByText('Mars 2024')).toBeInTheDocument();
        expect(screen.getByText('April 2024')).toBeInTheDocument();
        expect(screen.getByText('Mai 2024')).toBeInTheDocument();
        expect(screen.getByText('Juni 2024')).toBeInTheDocument();
        expect(screen.getByText('Juli 2024')).toBeInTheDocument();
    });

    it('skal vise korrekte ukenummer i januar (skal ikke telle videre fra forrige år)', async () => {
        render(<PeriodsThatSpanOverAYear.Component />);

        const januar2025 = await screen.findByTestId('year:2025;month:0');
        const ukenummer = within(januar2025)
            .getAllByTestId('ukenummer')
            .map((el) => el.textContent);

        expect(ukenummer).toEqual(['1', '2', '3', '4', '5']);
    });

    it('skal lese opp ukedager med fullt navn for skjermleser', async () => {
        render(<PeriodsThatSpanOverAYear.Component />);

        const januar2025 = await screen.findByTestId('year:2025;month:0');

        expect(within(januar2025).getByText('mandag')).toBeInTheDocument();
        expect(within(januar2025).getByText('søndag')).toBeInTheDocument();
        expect(within(januar2025).getByText('ma')).toHaveAttribute('aria-hidden');
    });

    it('skal skjule ukenummer for skjermleser og lese uke på datoene i stedet', () => {
        const { unmount } = render(<Default.Component />);

        for (const ukenummer of screen.getAllByTestId('ukenummer')) {
            expect(ukenummer).toHaveAttribute('aria-hidden', 'true');
        }
        expect(screen.getByRole('cell', { name: 'fredag 1. mars 2024, Mors periode, Uke 9' })).toBeInTheDocument();

        unmount();
        render(<IkkeVisUkenr.Component />);

        expect(screen.getByRole('cell', { name: 'fredag 1. mars 2024, Mors periode' })).toBeInTheDocument();
    });

    it('skal ha ett navngitt grid per måned med ukedager som kolonneoverskrifter i redigeringsmodus', () => {
        renderMedIntl(
            <>
                <div id="instruksjon">Bruk piltastene</div>
                <Calendar
                    periods={[]}
                    firstDateInCalendar="2024-01-01"
                    lastDateInCalendar="2024-02-29"
                    setSelectedPeriods={() => undefined}
                    gridAriaDescribedby="instruksjon"
                />
            </>,
        );

        const grids = screen.getAllByRole('grid');
        expect(grids).toHaveLength(2);
        for (const grid of grids) {
            expect(grid).toHaveAttribute('aria-multiselectable', 'true');
            expect(grid).toHaveAccessibleDescription('Bruk piltastene');
        }

        const januar = screen.getByRole('grid', { name: 'Januar 2024' });
        expect(within(januar).getAllByRole('columnheader')).toHaveLength(7);
        expect(within(januar).queryAllByRole('cell')).toHaveLength(0);
        expect(within(januar).getByRole('columnheader', { name: 'mandag' })).toBeInTheDocument();
        expect(within(januar).getByRole('columnheader', { name: 'søndag' })).toBeInTheDocument();
        expect(
            within(januar).getByRole('button', { name: 'mandag 1. januar 2024, Uke 1' }).closest('td'),
        ).toHaveAttribute('role', 'gridcell');
    });

    it('skal markere valgte hverdager med aria-selected og beholde periodeteksten', () => {
        renderMedIntl(
            <Calendar
                periods={[
                    { fom: '2024-01-01', tom: '2024-01-31', color: 'BLUE', srText: 'Mors periode' },
                    { fom: '2024-01-05', tom: '2024-01-08', color: 'DARKBLUE', isSelected: true },
                ]}
                firstDateInCalendar="2024-01-01"
                lastDateInCalendar="2024-01-31"
                setSelectedPeriods={() => undefined}
            />,
        );

        const valgtFredag = screen.getByRole('button', { name: 'fredag 5. januar 2024, Mors periode, Uke 1, valgt' });
        expect(valgtFredag).toBe(screen.getByTestId('day:5;dayColor:DARKBLUE'));
        expect(valgtFredag.closest('td')).toHaveAttribute('aria-selected', 'true');

        expect(
            screen.getByRole('button', { name: 'mandag 8. januar 2024, Mors periode, Uke 2, valgt' }).closest('td'),
        ).toHaveAttribute('aria-selected', 'true');
        expect(
            screen.getByRole('button', { name: 'torsdag 4. januar 2024, Mors periode, Uke 1' }).closest('td'),
        ).toHaveAttribute('aria-selected', 'false');

        const lørdagIValgtPeriode = screen.getByRole('button', { name: 'lørdag 6. januar 2024, Uke 1, helg' });
        expect(lørdagIValgtPeriode).toHaveAttribute('aria-disabled', 'true');
        expect(lørdagIValgtPeriode.closest('td')).not.toHaveAttribute('aria-selected');
    });

    it('skal vise en vanlig tabell per måned uten knapper eller tabstopp i lesemodus', () => {
        const { container } = renderMedIntl(
            <Calendar
                periods={[{ fom: '2024-01-01', tom: '2024-01-31', color: 'BLUE', srText: 'Mors periode' }]}
                firstDateInCalendar="2024-01-01"
                lastDateInCalendar="2024-02-29"
            />,
        );

        expect(screen.queryByRole('grid')).not.toBeInTheDocument();
        expect(screen.queryByRole('button')).not.toBeInTheDocument();
        expect(container.querySelectorAll('[tabindex]')).toHaveLength(0);
        expect(container.querySelectorAll('[aria-selected]')).toHaveLength(0);

        const januar = screen.getByRole('table', { name: 'Januar 2024' });
        expect(within(januar).getAllByRole('columnheader')).toHaveLength(7);
        expect(within(januar).getByRole('cell', { name: 'tirsdag 2. januar 2024, Mors periode, Uke 1' })).toBeVisible();
        expect(screen.getByRole('table', { name: 'Februar 2024' })).toBeInTheDocument();
    });
});
