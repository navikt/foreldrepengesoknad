import dayjs, { Dayjs } from 'dayjs';
import isoWeek from 'dayjs/plugin/isoWeek';
import React, { useEffect, useId, useMemo, useRef } from 'react';
import { useIntl } from 'react-intl';

import { Box, Heading, VStack } from '@navikt/ds-react';

import { ISO_DATE_FORMAT } from '@navikt/fp-constants';
import { capitalizeFirstLetter, formatDateIso } from '@navikt/fp-utils';

import { Day, DayShape, isWeekend, logOnLocalhost } from './Day';
import styles from './month.module.css';
import { CalendarPeriod } from './types/CalendarPeriod';
import { CalendarPeriodColor } from './types/CalendarPeriodColor';

dayjs.extend(isoWeek);

interface Props {
    year: number;
    month: number;
    showWeekNumbers: boolean;
    periods: CalendarPeriod[];
    activeDate: Dayjs | undefined;
    moveFocusToActiveDate: boolean;
    pendingFom: string | undefined;
    hoverDate: string | undefined;
    describedById?: string;
    lastSelectableDate?: string;
    dateClickCallback?: (date: string) => void;
    onDateHover?: (date: string | undefined) => void;
    onDayFocus: (date: Dayjs) => void;
    onKeyboardNavigation: (date: Dayjs) => void;
    focusHeading?: boolean;
}

export const Month = React.memo(
    ({
        year,
        month,
        showWeekNumbers,
        periods,
        activeDate,
        moveFocusToActiveDate,
        pendingFom,
        hoverDate,
        describedById,
        lastSelectableDate,
        dateClickCallback,
        onDateHover,
        onDayFocus,
        onKeyboardNavigation,
        focusHeading = false,
    }: Props) => {
        logOnLocalhost(`Rendering Month: ${month}-${year}`);
        const intl = useIntl();
        const headingId = useId();
        const isEditable = !!dateClickCallback;
        const headingRef = useRef<HTMLHeadingElement>(null);

        useEffect(() => {
            if (focusHeading) {
                headingRef.current?.focus();
            }
        }, [focusHeading]);

        const { periodMap, selectedPeriodMap } = useMemo(() => buildPeriodMaps(periods), [periods]);

        const firstDayOfMonth = dayjs().year(year).month(month).startOf('month');

        const hoverPreviewSet = useMemo(() => {
            const hoveredDays = new Set<string>();
            if (!pendingFom || !hoverDate) {
                return hoveredDays;
            }

            const fom = dayjs(pendingFom).isBefore(hoverDate) ? pendingFom : hoverDate;
            const tom = dayjs(pendingFom).isBefore(hoverDate) ? hoverDate : pendingFom;

            const lastDayOfMonth = firstDayOfMonth.endOf('month');

            let current = dayjs(fom).isBefore(firstDayOfMonth) ? firstDayOfMonth : dayjs(fom);
            const end = dayjs(tom).isAfter(lastDayOfMonth) ? lastDayOfMonth : dayjs(tom);

            while (!current.isAfter(end)) {
                if (!isWeekend(current)) {
                    hoveredDays.add(current.format(ISO_DATE_FORMAT));
                }
                current = current.add(1, 'day');
            }

            return hoveredDays;
        }, [pendingFom, hoverDate, firstDayOfMonth]);

        const daysInMonth = firstDayOfMonth.daysInMonth();
        const startWeekDay = firstDayOfMonth.isoWeekday();
        const endWeekDay = firstDayOfMonth.endOf('month').isoWeekday();

        const nrOfWeeks = Math.ceil((daysInMonth + (startWeekDay - 1) + (7 - endWeekDay)) / 7);

        const weekdayHeaders = Array.from({ length: 7 }, (_, i) => {
            const weekday = firstDayOfMonth.isoWeekday(i + 1);
            return { short: weekday.format('dd'), full: weekday.format('dddd') };
        });

        return (
            <Box
                borderWidth="1"
                maxWidth="400px"
                padding="space-12"
                borderRadius="4"
                borderColor="neutral-subtle"
                data-testid={`year:${year};month:${month}`}
                data-month-key={`${year}-${month}`}
            >
                <VStack gap="space-12">
                    <Heading
                        ref={headingRef}
                        id={headingId}
                        size="small"
                        level="4"
                        align="center"
                        tabIndex={isEditable ? -1 : undefined}
                    >
                        {`${capitalizeFirstLetter(firstDayOfMonth.format('MMMM'))} ${year}`}
                    </Heading>

                    <table
                        className={styles.table}
                        role={isEditable ? 'grid' : undefined}
                        aria-labelledby={headingId}
                        aria-multiselectable={isEditable ? true : undefined}
                        aria-describedby={isEditable ? describedById : undefined}
                    >
                        <thead>
                            <tr>
                                {showWeekNumbers && (
                                    <td className={styles.weeknr} role={isEditable ? 'gridcell' : undefined} />
                                )}
                                {weekdayHeaders.map(({ short, full }) => (
                                    <th key={short} scope="col" className={styles.weekday}>
                                        <span aria-hidden>{short}</span>
                                        <span className="sr-only">{full}</span>
                                    </th>
                                ))}
                            </tr>
                        </thead>
                        <tbody>
                            {Array.from({ length: nrOfWeeks }).map((_, week) => {
                                const weekNr = firstDayOfMonth.add(week * 7 - (startWeekDay - 1), 'day').isoWeek();
                                const weekLabel = showWeekNumbers
                                    ? intl.formatMessage({ id: 'Month.Uke' }, { ukenummer: weekNr })
                                    : undefined;
                                return (
                                    <tr key={`week-${weekNr}`}>
                                        {showWeekNumbers && (
                                            // Skjult for skjermleser fordi uken leses opp på datoene.
                                            <td className={styles.weeknr} role={isEditable ? 'gridcell' : undefined}>
                                                <span data-testid="ukenummer" aria-hidden>
                                                    {weekNr}
                                                </span>
                                            </td>
                                        )}
                                        {Array.from({ length: 7 }).map((__, day) => {
                                            const cellIndex = week * 7 + day;
                                            const isBeforeMonth = week === 0 && day < startWeekDay - 1;
                                            const isAfterMonth = week === nrOfWeeks - 1 && day >= endWeekDay;

                                            if (isBeforeMonth || isAfterMonth) {
                                                return (
                                                    <td
                                                        key={`empty-${cellIndex}`}
                                                        role={isEditable ? 'gridcell' : undefined}
                                                    />
                                                );
                                            }

                                            const date = firstDayOfMonth.add(cellIndex - (startWeekDay - 1), 'day');
                                            const isoDate = formatDateIso(date);

                                            const underlyingPeriod = periodMap.get(isoDate);
                                            const selectedPeriod = selectedPeriodMap.get(isoDate);
                                            const visiblePeriod = selectedPeriod ?? underlyingPeriod;
                                            const isActive = !!activeDate?.isSame(date, 'day');

                                            return (
                                                <Day
                                                    key={`${year}-${month}-${date.date()}`}
                                                    isoDate={isoDate}
                                                    periodeColor={findDayColor(date, visiblePeriod)}
                                                    srText={
                                                        isWeekend(date) && !underlyingPeriod?.iconFull
                                                            ? undefined
                                                            : underlyingPeriod?.srText
                                                    }
                                                    weekLabel={weekLabel}
                                                    isUpdated={visiblePeriod?.isUpdated}
                                                    isHoverPreview={hoverPreviewSet.has(isoDate)}
                                                    Icon={visiblePeriod?.icon}
                                                    iconFull={visiblePeriod?.iconFull}
                                                    CornerIcon={visiblePeriod?.cornerIcon}
                                                    shape={getDayShape(date, selectedPeriodMap, hoverPreviewSet)}
                                                    dateClickCallback={dateClickCallback}
                                                    onDateHover={onDateHover}
                                                    isActive={isActive}
                                                    isSelected={!!selectedPeriod}
                                                    erEtterSisteValgbareDag={
                                                        !!lastSelectableDate && date.isAfter(lastSelectableDate, 'day')
                                                    }
                                                    shouldMoveFocus={isActive && moveFocusToActiveDate}
                                                    onDayFocus={onDayFocus}
                                                    onKeyboardNavigation={onKeyboardNavigation}
                                                />
                                            );
                                        })}
                                    </tr>
                                );
                            })}
                        </tbody>
                    </table>
                </VStack>
            </Box>
        );
    },
    (prev, next) => {
        const keys = Object.keys(prev) as Array<keyof Props>;
        for (const key of keys) {
            if (key !== 'periods' && prev[key] !== next[key]) {
                return false;
            }
        }

        // Sjekk verdiar i perioder spesifikt, fordi periodane vil ligga i eit nytt array etter kvar endring
        if (prev.periods.length !== next.periods.length) {
            return false;
        }
        for (let i = 0; i < prev.periods.length; i++) {
            const prevPeriod = prev.periods[i]!;
            const nextPeriod = next.periods[i]!;
            const periodKeys = Object.keys(prevPeriod) as Array<keyof typeof prevPeriod>;
            for (const key of periodKeys) {
                if (prevPeriod[key] !== nextPeriod[key]) {
                    return false;
                }
            }
        }
        return true;
    },
);

const getDayShape = (
    date: dayjs.Dayjs,
    selectedPeriodMap: Map<string, CalendarPeriod>,
    hoverPreviewSet: Set<string>,
): DayShape => {
    const key = date.format(ISO_DATE_FORMAT);
    const isInPreview = hoverPreviewSet.has(key);
    const isInSelectedPeriod = selectedPeriodMap.has(key);

    if (!isInSelectedPeriod && !isInPreview) {
        return 'square';
    }

    const prevKey = getPreviousWeekday(date).format(ISO_DATE_FORMAT);
    const nextKey = getNextWeekday(date).format(ISO_DATE_FORMAT);

    const prevActive = isInPreview ? hoverPreviewSet.has(prevKey) : selectedPeriodMap.has(prevKey);
    const nextActive = isInPreview ? hoverPreviewSet.has(nextKey) : selectedPeriodMap.has(nextKey);

    if (!prevActive && !nextActive) {
        return 'square';
    }
    if (!prevActive) {
        return 'rounded-left';
    }
    if (!nextActive) {
        return 'rounded-right';
    }

    return 'square';
};

const getPreviousWeekday = (date: dayjs.Dayjs) => {
    let d = date.subtract(1, 'day');
    while (isWeekend(d)) {
        d = d.subtract(1, 'day');
    }
    return d;
};

const getNextWeekday = (date: dayjs.Dayjs) => {
    let d = date.add(1, 'day');
    while (isWeekend(d)) {
        d = d.add(1, 'day');
    }
    return d;
};

const findDayColor = (date: Dayjs, period?: CalendarPeriod): CalendarPeriodColor => {
    if (!period) {
        return isWeekend(date) ? 'GRAY' : 'NONE';
    }

    return isWeekend(date) ? 'GRAY' : period.color;
};

const buildPeriodMaps = (periods: CalendarPeriod[]) => {
    const periodMap = new Map<string, CalendarPeriod>();
    const selectedPeriodMap = new Map<string, CalendarPeriod>();
    for (const period of periods) {
        const map = period.isSelected ? selectedPeriodMap : periodMap;
        let current = dayjs(period.fom);
        const end = dayjs(period.tom);
        while (!current.isAfter(end, 'day')) {
            const iso = current.format('YYYY-MM-DD');
            if (!map.has(iso)) {
                map.set(iso, period);
            }
            current = current.add(1, 'day');
        }
    }
    return { periodMap, selectedPeriodMap };
};
