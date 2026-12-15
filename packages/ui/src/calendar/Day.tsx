import dayjs, { Dayjs } from 'dayjs';
import React, { ReactElement } from 'react';
import { IntlShape, useIntl } from 'react-intl';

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

        const dayRef = React.useRef<HTMLButtonElement>(null);

        React.useEffect(() => {
            if (shouldMoveFocus) {
                dayRef.current?.focus();
            }
        }, [shouldMoveFocus]);

        const isEditable = !!dateClickCallback;
        const erSperret = isEditable && (erHelg || !!erEtterSisteValgbareDag);
        const isClickable = isEditable && !erSperret;
        const erSperretUtenomHelg = erSperret && !erHelg;

        const srLabel = lagSrLabel(intl, date, {
            srText,
            weekLabel,
            erHelg,
            visValgt: isEditable && isSelected && !erHelg,
            kanIkkeVelges: erSperretUtenomHelg,
        });

        const dagProps = {
            'data-testid': lagTestId(day, periodeColor, !!Icon, !!CornerIcon),
            className: styles.days,
            'data-shape': shape,
            'data-clickable': isClickable,
            'data-sperret': erSperretUtenomHelg,
            'data-fade-in': isUpdated,
            'data-periode-color': periodeColor,
            'data-hover-preview': isHoverPreview && isClickable && periodeColor !== 'DARKBLUE',
        };

        const visuelt = (
            <DagInnhold day={day} periodeColor={periodeColor} Icon={Icon} iconFull={iconFull} CornerIcon={CornerIcon} />
        );

        if (!isEditable) {
            // Teksten ligger som innhold og ikke som aria-label, fordi skjermlesere i lesemodus leser
            // innholdet i tabellceller og ofte overser aria-label på div.
            return (
                <td className={styles.cell}>
                    <div {...dagProps}>
                        <span aria-hidden className={styles.visuelt}>
                            {visuelt}
                        </span>
                        <span className="sr-only">{srLabel}</span>
                    </div>
                </td>
            );
        }

        // Valgt-status står både som aria-selected på cellen og som tekst i knappen, fordi skjermlesere
        // ikke alltid leser opp aria-selected på cellen når fokus står på knappen inni.
        return (
            <td role="gridcell" className={styles.cell} aria-selected={erSperret ? undefined : isSelected}>
                <button
                    ref={dayRef}
                    type="button"
                    {...dagProps}
                    tabIndex={isActive ? 0 : -1}
                    aria-disabled={erSperret ? true : undefined}
                    aria-label={srLabel}
                    onFocus={() => onDayFocus(date)}
                    onMouseEnter={onDateHover && isClickable ? () => onDateHover(isoDate) : undefined}
                    onClick={isClickable ? () => dateClickCallback(isoDate) : undefined}
                    onKeyDown={(e) =>
                        handleKeyNavigationAndSelection(
                            e,
                            date,
                            isClickable,
                            dateClickCallback,
                            onKeyboardNavigation,
                            onDateHover,
                        )
                    }
                >
                    {visuelt}
                </button>
            </td>
        );
    },
);

const lagSrLabel = (
    intl: IntlShape,
    date: Dayjs,
    status: { srText?: string; weekLabel?: string; erHelg: boolean; visValgt: boolean; kanIkkeVelges: boolean },
) =>
    [
        `${date.format('dddd')} ${formaterDatoUtenDag(date)}`,
        status.srText,
        status.weekLabel,
        status.erHelg && intl.formatMessage({ id: 'Calendar.Helg' }),
        status.visValgt && intl.formatMessage({ id: 'Calendar.Valgt' }),
        status.kanIkkeVelges && intl.formatMessage({ id: 'Calendar.KanIkkeVelges' }),
    ]
        .filter(Boolean)
        .join(', ');

const lagTestId = (day: number, periodeColor: CalendarPeriodColor, harIkon: boolean, harHjørneikon: boolean) =>
    [`day:${day}`, `dayColor:${periodeColor}`, harIkon && 'with-icon', harHjørneikon && 'with-corner-icon']
        .filter(Boolean)
        .join(';');

const DagInnhold = ({
    day,
    periodeColor,
    Icon,
    iconFull,
    CornerIcon,
}: Pick<Props, 'periodeColor' | 'Icon' | 'iconFull' | 'CornerIcon'> & { day: number }) => {
    if (Icon && iconFull) {
        return (
            <>
                {Icon}
                {CornerIcon && <div className={styles.cornerIcon}>{CornerIcon}</div>}
            </>
        );
    }
    if (Icon && periodeColor !== 'GRAY') {
        return (
            <>
                <span>{day}</span>
                <div className={styles.icon}>{Icon}</div>
            </>
        );
    }
    return <span>{day}</span>;
};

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
