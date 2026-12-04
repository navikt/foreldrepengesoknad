import dayjs, { Dayjs } from 'dayjs';
import React, { ReactElement } from 'react';
import { useIntl } from 'react-intl';

import { ISO_DATE_FORMAT } from '@navikt/fp-constants';
import { formaterDatoUtenDag } from '@navikt/fp-utils';

import styles from './day.module.css';
import { CalendarPeriodColor } from './types/CalendarPeriodColor';

export type DayShape = 'square' | 'rounded-right' | 'rounded-left';

type Props = {
    isoDate: string;
    periodeColor: CalendarPeriodColor;
    isActive: boolean;
    isSelected: boolean;
    shouldMoveFocus: boolean;
    srText?: string;
    weekLabel?: string;
    isUpdated?: boolean;
    isHoverPreview?: boolean;
    Icon?: ReactElement;
    iconFull?: boolean;
    CornerIcon?: ReactElement;
    shape: DayShape;
    dateClickCallback?: (date: string) => void;
    onDateHover?: (date: string | undefined) => void;
    onDayFocus: (date: Dayjs) => void;
    onKeyboardNavigation: (date: Dayjs) => void;
};

export const Day = React.memo(
    ({
        isoDate,
        periodeColor,
        isActive,
        isSelected,
        shouldMoveFocus,
        srText,
        weekLabel,
        isUpdated,
        isHoverPreview,
        Icon,
        iconFull,
        CornerIcon,
        shape,
        dateClickCallback,
        onDateHover,
        onDayFocus,
        onKeyboardNavigation,
    }: Props) => {
        const intl = useIntl();
        const date = dayjs(isoDate);
        const day = date.date();
        const erHelg = isWeekend(date);

        const cellRef = React.useRef<HTMLTableCellElement>(null);

        React.useEffect(() => {
            if (shouldMoveFocus) {
                cellRef.current?.focus();
            }
        }, [shouldMoveFocus]);

        const isEditable = !!dateClickCallback;
        const isClickable = isEditable && !erHelg;

        const helgSrText = isEditable
            ? intl.formatMessage({ id: 'Calendar.Helg.KanIkkeVelges' })
            : intl.formatMessage({ id: 'Calendar.Helg' });

        const srLabel = [
            `${date.format('dddd')} ${formaterDatoUtenDag(date)}`,
            srText,
            weekLabel,
            erHelg ? helgSrText : undefined,
        ]
            .filter(Boolean)
            .join(', ');

        const testId = `day:${day};dayColor:${periodeColor}${Icon ? ';with-icon' : ''}${CornerIcon ? ';with-corner-icon' : ''}`;

        // Teksten ligger som innhold i cellen og ikke som aria-label, fordi skjermlesere i lesemodus
        // leser innholdet i tabellceller og ofte overser aria-label på td.
        const innhold = (
            <>
                <div
                    aria-hidden
                    className={styles.days}
                    data-shape={shape}
                    data-clickable={isClickable}
                    data-fade-in={isUpdated}
                    data-periode-color={periodeColor}
                    data-hover-preview={isHoverPreview && !erHelg && periodeColor !== 'DARKBLUE'}
                >
                    {(!Icon || (!iconFull && periodeColor === 'GRAY')) && <span>{day}</span>}

                    {Icon && iconFull && (
                        <>
                            {Icon}
                            {CornerIcon && <div className={styles.cornerIcon}>{CornerIcon}</div>}
                        </>
                    )}
                    {Icon && !iconFull && periodeColor !== 'GRAY' && (
                        <>
                            <span>{day}</span>
                            <div className={styles.icon}>{Icon}</div>
                        </>
                    )}
                </div>
                <span className="sr-only">{srLabel}</span>
            </>
        );

        if (!isEditable) {
            return (
                <td data-testid={testId} className={styles.cell}>
                    {innhold}
                </td>
            );
        }

        // Fokus og valgt-status ligger på selve cellen, som i ARIA APG Date Picker. Skjermlesere leser
        // ikke alltid opp aria-selected på cellen når fokus står på en knapp inni den.
        return (
            <td
                ref={cellRef}
                role="gridcell"
                data-testid={testId}
                className={styles.cell}
                tabIndex={isActive ? 0 : -1}
                aria-selected={erHelg ? undefined : isSelected}
                aria-disabled={erHelg ? true : undefined}
                onFocus={() => onDayFocus(date)}
                onMouseEnter={onDateHover && isClickable ? () => onDateHover(isoDate) : undefined}
                onClick={isClickable ? () => dateClickCallback(isoDate) : undefined}
                onKeyDown={(e) =>
                    handleKeyNavigationAndSelection(e, date, dateClickCallback, onKeyboardNavigation, onDateHover)
                }
            >
                {innhold}
            </td>
        );
    },
);

export const isWeekend = (date: Dayjs) => date.isoWeekday() === 6 || date.isoWeekday() === 7;

export const logOnLocalhost = (message: string) => {
    const isVitest = import.meta.env.MODE === 'test';
    if (globalThis.location.hostname === 'localhost' && !isVitest) {
        // eslint-disable-next-line no-console -- Logg rendring av Month og Day på localhost for å enkelt avdekke ytelsesproblem
        console.log(message);
    }
};

const handleKeyNavigationAndSelection = (
    e: React.KeyboardEvent,
    date: Dayjs,
    dateClickCallback: (date: string) => void,
    onKeyboardNavigation: (date: Dayjs) => void,
    onDateHover?: (date: string | undefined) => void,
) => {
    if (
        e.ctrlKey ||
        e.metaKey ||
        e.altKey ||
        !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', ' '].includes(e.key)
    ) {
        return;
    }

    e.preventDefault();
    const isClickable = !!dateClickCallback && !isWeekend(date);

    const navigateTo = (newDate: Dayjs) => {
        onKeyboardNavigation(newDate);
        onDateHover?.(newDate.format(ISO_DATE_FORMAT));
    };

    switch (e.key) {
        case 'ArrowLeft':
            navigateTo(date.subtract(1, 'day'));
            break;
        case 'ArrowRight':
            navigateTo(date.add(1, 'day'));
            break;
        case 'ArrowUp':
            navigateTo(date.subtract(7, 'day'));
            break;
        case 'ArrowDown':
            navigateTo(date.add(7, 'day'));
            break;
        case 'Enter':
        case ' ':
            if (isClickable) {
                dateClickCallback(date.format(ISO_DATE_FORMAT));
            }
    }
};
