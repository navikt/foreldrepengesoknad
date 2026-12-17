import dayjs from 'dayjs';
import isBetween from 'dayjs/plugin/isBetween';
import isoWeek from 'dayjs/plugin/isoWeek';
import React, { useCallback, useMemo, useState } from 'react';

import { HGrid } from '@navikt/ds-react';

import { Month } from './Month';
import { CalendarPeriod } from './types/CalendarPeriod';

dayjs.extend(isoWeek);
dayjs.extend(isBetween);

interface Props {
    periods: CalendarPeriod[];
    showWeekNumbers?: boolean;
    nrOfColumns?: 1 | 2 | 3;
    isRangeSelection?: boolean;
    firstDateInCalendar: string;
    lastDateInCalendar?: string;
    lastSelectableDate?: string;
    setSelectedPeriods?: (value: React.SetStateAction<CalendarPeriod[]>) => void;
    gridAriaDescribedby?: string;
    // Nytt objekt per forespørsel, slik at samme måned kan få fokus flere ganger.
    monthToMoveFocusTo?: { month: string };
}

export const Calendar = ({
    periods,
    showWeekNumbers = true,
    nrOfColumns = 2,
    isRangeSelection = false,
    firstDateInCalendar,
    lastDateInCalendar,
    lastSelectableDate,
    setSelectedPeriods,
    gridAriaDescribedby,
    monthToMoveFocusTo,
}: Props) => {
    const [activeDay, setActiveDay] = useState<{ date: dayjs.Dayjs; moveFocus: boolean } | undefined>();
    const [hoverDate, setHoverDate] = useState<string | undefined>();

    const onDateHover = useCallback((date: string | undefined) => {
        setHoverDate(date);
    }, []);

    const pendingFom = useMemo(() => {
        if (!isRangeSelection) {
            return undefined;
        }
        return periods.find((p) => p.isSelected && p.fom === p.tom)?.fom;
    }, [isRangeSelection, periods]);

    const allMonths = useMemo(
        () => findMonths(firstDateInCalendar, lastDateInCalendar),
        [firstDateInCalendar, lastDateInCalendar],
    );
    const periodsByMonth = useMemo(() => groupPeriodsByMonth(allMonths, periods), [allMonths, periods]);

    const [previousMonthToMoveFocusTo, setPreviousMonthToMoveFocusTo] = useState(monthToMoveFocusTo);
    if (monthToMoveFocusTo !== previousMonthToMoveFocusTo) {
        setPreviousMonthToMoveFocusTo(monthToMoveFocusTo);
        if (monthToMoveFocusTo && setSelectedPeriods) {
            const month = dayjs(monthToMoveFocusTo.month);
            const firstWeekday = findFirstWeekdayInMonth({ year: month.year(), month: month.month() });
            if (isDateInMonths(firstWeekday, allMonths)) {
                setActiveDay({ date: firstWeekday, moveFocus: true });
            }
        }
    }

    const validActiveDay = activeDay && isDateInMonths(activeDay.date, allMonths) ? activeDay : undefined;
    const activeDate = validActiveDay?.date ?? findFirstWeekdayInMonth(allMonths[0]!);

    const onDayFocus = useCallback((date: dayjs.Dayjs) => {
        setActiveDay({ date, moveFocus: false });
    }, []);

    const onKeyboardNavigation = useCallback(
        (date: dayjs.Dayjs) => {
            if (isDateInMonths(date, allMonths)) {
                setActiveDay({ date, moveFocus: true });
            }
        },
        [allMonths],
    );

    const dateClickCallback = useCallback(
        (selectedDate: string) => getDateClickCallback(isRangeSelection, setSelectedPeriods)(selectedDate),
        [isRangeSelection, setSelectedPeriods],
    );

    return (
        <HGrid gap="space-12" columns={{ sm: 1, md: nrOfColumns }} onMouseLeave={() => setHoverDate(undefined)}>
            {allMonths.map(({ month, year }) => {
                const monthPeriods = periodsByMonth.get(getMonthKey(year, month)) ?? [];
                const isActiveMonth = activeDate.year() === year && activeDate.month() === month;

                return (
                    <Month
                        key={`${year}-${month}`}
                        year={year}
                        month={month}
                        periods={monthPeriods}
                        hoverDate={
                            pendingFom && hoverDate && isMonthInHoverRange(year, month, pendingFom, hoverDate)
                                ? hoverDate
                                : undefined
                        }
                        showWeekNumbers={showWeekNumbers}
                        describedById={gridAriaDescribedby}
                        lastSelectableDate={lastSelectableDate}
                        dateClickCallback={setSelectedPeriods ? dateClickCallback : undefined}
                        pendingFom={setSelectedPeriods ? pendingFom : undefined}
                        onDateHover={setSelectedPeriods ? onDateHover : undefined}
                        activeDate={isActiveMonth ? activeDate : undefined}
                        moveFocusToActiveDate={isActiveMonth && !!validActiveDay?.moveFocus}
                        onDayFocus={onDayFocus}
                        onKeyboardNavigation={onKeyboardNavigation}
                    />
                );
            })}
        </HGrid>
    );
};

const findMonths = (
    firstDateInCalendar: string,
    lastDateInCalendar?: string,
): Array<{ month: number; year: number }> => {
    const firstDate = dayjs(firstDateInCalendar);
    const lastDate = lastDateInCalendar ? dayjs(lastDateInCalendar) : dayjs(firstDateInCalendar).add(6, 'month');

    const numberOfMonthsBetween = monthDiff(firstDate, lastDate);

    return Array.from({ length: numberOfMonthsBetween + 1 }, (_, i) => {
        const date = firstDate.add(i, 'month');
        return { month: date.month(), year: date.year() };
    });
};

const monthDiff = (d1: dayjs.Dayjs, d2: dayjs.Dayjs): number => {
    let months = (d2.year() - d1.year()) * 12;
    months += d2.month() - d1.month();
    return Math.max(months, 0);
};

const findFirstWeekdayInMonth = ({ year, month }: { month: number; year: number }): dayjs.Dayjs => {
    let date = dayjs().year(year).month(month).startOf('month');
    while (date.isoWeekday() > 5) {
        date = date.add(1, 'day');
    }
    return date;
};

const isDateInMonths = (date: dayjs.Dayjs, months: Array<{ month: number; year: number }>): boolean =>
    months.some(({ year, month }) => date.year() === year && date.month() === month);

const getMonthKey = (year: number, month: number): string => `${year}-${month}`;

const groupPeriodsByMonth = (
    months: Array<{ month: number; year: number }>,
    periods: CalendarPeriod[],
): Map<string, CalendarPeriod[]> => {
    const result = new Map<string, CalendarPeriod[]>();
    for (const { year, month } of months) {
        const monthStart = dayjs().year(year).month(month).startOf('month');
        const monthEnd = monthStart.endOf('month');
        const periodsForMonth = periods.filter(
            (p) => dayjs(p.tom).isSameOrAfter(monthStart, 'day') && dayjs(p.fom).isSameOrBefore(monthEnd, 'day'),
        );
        result.set(getMonthKey(year, month), periodsForMonth);
    }
    return result;
};

const findFomDate = (selectedDate: string, period: CalendarPeriod) =>
    dayjs(period.fom).isBefore(dayjs(selectedDate)) ? period.fom : selectedDate;

const isMonthInHoverRange = (year: number, month: number, pendingFom: string, hoverDate: string): boolean => {
    const fom = dayjs(pendingFom).isBefore(hoverDate) ? dayjs(pendingFom) : dayjs(hoverDate);
    const tom = dayjs(pendingFom).isBefore(hoverDate) ? dayjs(hoverDate) : dayjs(pendingFom);
    const monthStart = dayjs().year(year).month(month).startOf('month');
    const monthEnd = monthStart.endOf('month');
    return !tom.isBefore(monthStart, 'day') && !fom.isAfter(monthEnd, 'day');
};

const findTomDate = (selectedDate: string, period: CalendarPeriod) => {
    const parsedSelectedDate = dayjs(selectedDate);
    if (dayjs(period.tom).isAfter(parsedSelectedDate) && dayjs(period.fom).isBefore(parsedSelectedDate)) {
        return selectedDate;
    }
    return dayjs(period.tom).isBefore(parsedSelectedDate) ? selectedDate : period.tom;
};

const sortPeriods = (a: CalendarPeriod, b: CalendarPeriod) => dayjs(a.fom).diff(dayjs(b.fom));

const getDateClickCallback =
    (isRangeSelection: boolean, setSelectedPeriods?: (value: React.SetStateAction<CalendarPeriod[]>) => void) =>
    (selectedDate: string) => {
        if (!setSelectedPeriods) {
            return;
        }

        if (isRangeSelection) {
            setSelectedPeriods((old) => {
                const fom = old.length === 0 ? selectedDate : findFomDate(selectedDate, old[0]!);
                const tom = old.length === 0 ? selectedDate : findTomDate(selectedDate, old[0]!);
                return old.some((p) => p.fom === selectedDate || p.tom === selectedDate)
                    ? []
                    : [
                          {
                              color: 'DARKBLUE',
                              fom,
                              tom,
                              isSelected: true,
                          },
                      ];
            });
        } else {
            setSelectedPeriods((old) =>
                old.some((p) => p.fom === selectedDate)
                    ? old.filter((p) => p.fom !== selectedDate)
                    : [
                          ...old,
                          {
                              color: 'DARKBLUE',
                              fom: selectedDate,
                              tom: selectedDate,
                              isSelected: true,
                          } satisfies CalendarPeriod,
                      ].sort(sortPeriods),
            );
        }
    };
