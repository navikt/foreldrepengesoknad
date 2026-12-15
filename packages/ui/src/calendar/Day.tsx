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
    shouldMoveFocus: boolean;
    srText?: string;
    weekLabel?: string;
    isUpdated?: boolean;
    isHoverPreview?: boolean;
    Icon?: ReactElement;
    iconFull?: boolean;
    CornerIcon?: ReactElement;
    shape: DayShape;
    erEtterSisteValgbareDag?: boolean;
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
        shouldMoveFocus,
        srText,
        weekLabel,
        isUpdated,
        isHoverPreview,
        Icon,
        iconFull,
        CornerIcon,
        shape,
        erEtterSisteValgbareDag,
        dateClickCallback,
        onDateHover,
        onDayFocus,
        onKeyboardNavigation,
    }: Props) => {
        const intl = useIntl();
        const date = dayjs(isoDate);
        const day = date.date();
        const erHelg = isWeekend(date);

        const buttonRef = React.useRef<HTMLButtonElement>(null);

        React.useEffect(() => {
            if (shouldMoveFocus) {
                buttonRef.current?.focus();
            }
        }, [shouldMoveFocus]);

        const erSperret = !!dateClickCallback && (erHelg || !!erEtterSisteValgbareDag);
        const isClickable = !!dateClickCallback && !erSperret;

        const helgSrText = dateClickCallback
            ? intl.formatMessage({ id: 'Calendar.Helg.KanIkkeVelges' })
            : intl.formatMessage({ id: 'Calendar.Helg' });

        const ariaLabel = [
            `${date.format('dddd')} ${formaterDatoUtenDag(date)}`,
            srText,
            weekLabel,
            erHelg ? helgSrText : undefined,
            erSperret && !erHelg ? intl.formatMessage({ id: 'Calendar.KanIkkeVelges' }) : undefined,
        ]
            .filter(Boolean)
            .join(', ');

        return (
            <button
                ref={buttonRef}
                type="button"
                data-testid={`day:${day};dayColor:${periodeColor}${Icon ? ';with-icon' : ''}${CornerIcon ? ';with-corner-icon' : ''}`}
                data-shape={shape}
                data-clickable={isClickable}
                data-sperret={erSperret && !erHelg}
                data-fade-in={isUpdated}
                data-periode-color={periodeColor}
                data-hover-preview={isHoverPreview && isClickable && periodeColor !== 'DARKBLUE'}
                tabIndex={isActive ? 0 : -1}
                className={styles.days}
                onFocus={() => onDayFocus(date)}
                onMouseEnter={onDateHover && isClickable ? () => onDateHover(isoDate) : undefined}
                onClick={isClickable ? () => dateClickCallback(isoDate) : undefined}
                onKeyDown={
                    dateClickCallback
                        ? (e) =>
                              handleKeyNavigationAndSelection(
                                  e,
                                  date,
                                  isClickable,
                                  dateClickCallback,
                                  onKeyboardNavigation,
                                  onDateHover,
                              )
                        : undefined
                }
                aria-disabled={erSperret ? true : undefined}
                aria-label={ariaLabel}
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
            </button>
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
    isClickable: boolean,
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
