import { ChevronDownCircleIcon, ChevronUpCircleIcon, HeartFillIcon, TeddyBearFillIcon } from '@navikt/aksel-icons';
import dayjs from 'dayjs';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import { useEffect, useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';

import { BodyShort, Button, HStack, Tooltip, VStack } from '@navikt/ds-react';

import { Barn, BrukerRolleSak_fpoversikt, isAdoptertBarn, isFødtBarn } from '@navikt/fp-types';
import { CalendarLabel, CalendarPeriod, CalendarPeriodColor } from '@navikt/fp-ui';
import { notEmpty } from '@navikt/fp-validation';

import { LegendLabel } from '../../types/LegendLabel';
import { UttaksplanperiodeMedKunTapteDager, erPeriodeDto } from '../../types/UttaksplanPeriode';
import { useAlleUttakPerioderInklTapteDager } from '../../utils/lagHullPerioder';
import { useUttaksplanData } from './../../context/UttaksplanDataContext';
import {
    UttaksplanKalenderLegendInfo,
    erLegendLabelKlikkbar,
    getCalendarLabel,
    getFocusStyle,
    getLegendIkon,
    getLegendLabelFromPeriode,
    getSelectableStyle,
    getSelectedStyle,
    sortLegendInfoByLabel,
} from './uttaksplanLegendUtils';

dayjs.extend(isSameOrBefore);
dayjs.extend(isSameOrAfter);

interface Props {
    perioderForKalendervisning: CalendarPeriod[];
    selectLegend?: (color: CalendarPeriodColor) => void;
    readOnly: boolean;
    skjulTekstSomDefault?: boolean;
    barnehagestartdato?: string;
}

export const UttaksplanLegend = ({
    perioderForKalendervisning,
    selectLegend,
    skjulTekstSomDefault = false,
    readOnly,
    barnehagestartdato,
}: Props) => {
    const intl = useIntl();

    const [visHorisontalt, setVisHorisontalt] = useState(true);
    const skalFlytteFokus = useRef(false);
    const visningsknappRef = useRef<HTMLButtonElement>(null);

    // Åpne- og lukkeknappen bytter plass, så fokus må flyttes til den nye knappen.
    useEffect(() => {
        if (skalFlytteFokus.current) {
            skalFlytteFokus.current = false;
            visningsknappRef.current?.focus();
        }
    }, [visHorisontalt]);

    const byttVisning = (horisontalt: boolean) => {
        skalFlytteFokus.current = true;
        setVisHorisontalt(horisontalt);
    };

    const {
        foreldreInfo: { søker },
        barn,
        familiehendelsedato,
    } = useUttaksplanData();

    const saksperioderInkludertHull = useAlleUttakPerioderInklTapteDager();

    const unikePeriodeLabelsMedFarge = saksperioderInkludertHull.reduce<UttaksplanKalenderLegendInfo[]>(
        (acc, periode) => {
            const label = getLegendLabelFromPeriode(periode, søker === 'FAR_MEDMOR');

            if (!label) {
                return acc;
            }

            const periodeForKalendervisning = perioderForKalendervisning.find(
                (p) =>
                    dayjs(p.fom).isSameOrBefore(periode.tom) &&
                    dayjs(p.tom).isSameOrAfter(periode.fom) &&
                    !erBarnehageplassPeriode(p, barnehagestartdato) &&
                    !erFamiliehendelsePeriode(p, familiehendelsedato),
            );

            if (!periodeForKalendervisning) {
                return acc;
            }

            if (acc.some((item) => item.calendarPeriod.color === periodeForKalendervisning.color)) {
                return acc;
            }

            return [
                ...acc,
                {
                    label,
                    forelder: utledForelder(periode, søker),
                    calendarPeriod: periodeForKalendervisning,
                },
            ];
        },
        [],
    );

    const barnehageplassPeriode = perioderForKalendervisning.find((p) =>
        erBarnehageplassPeriode(p, barnehagestartdato),
    );
    if (barnehageplassPeriode) {
        unikePeriodeLabelsMedFarge.push({
            label: 'BARNEHAGEPLASS',
            calendarPeriod: barnehageplassPeriode,
        });
    }

    unikePeriodeLabelsMedFarge.push(
        {
            label: getFamiliehendelseKalendarLabel(barn),
            calendarPeriod: notEmpty(
                perioderForKalendervisning.find((p) => erFamiliehendelsePeriode(p, familiehendelsedato)),
            ),
        },
        {
            label: 'HELG',
            calendarPeriod: {
                fom: '',
                tom: '',
                color: 'GRAY',
                srText: perioderForKalendervisning.find((p) => p.color === 'GRAY')?.srText || '',
            },
        },
    );

    const sortedLegends = [...unikePeriodeLabelsMedFarge].sort(sortLegendInfoByLabel);

    return (
        <HStackEllerVStack gap={skjulTekstSomDefault ? 'space-8' : 'space-16'} visHorisontalt={visHorisontalt}>
            {skjulTekstSomDefault && !visHorisontalt && (
                <HStack gap="space-8" align="center">
                    <FormattedMessage id="UttaksplanLegend.HvaFargeneBetyr" />
                    <Button
                        ref={visningsknappRef}
                        type="button"
                        variant="tertiary"
                        size="small"
                        className="mb-1"
                        aria-label={intl.formatMessage({ id: 'UttaksplanLegend.LukkFargeForklaring' })}
                        aria-expanded
                        icon={<ChevronUpCircleIcon aria-hidden fontSize="1.5rem" />}
                        onClick={() => byttVisning(true)}
                    />
                </HStack>
            )}
            {sortedLegends.map((info) => (
                <LabelButtonMedEllerUtenToolip
                    key={getPeriodKey(info)}
                    info={info}
                    selectLegend={selectLegend}
                    readOnly={readOnly}
                    visTekst={!skjulTekstSomDefault || !visHorisontalt}
                />
            ))}
            {skjulTekstSomDefault && visHorisontalt && (
                <Button
                    ref={visningsknappRef}
                    type="button"
                    variant="tertiary"
                    size="small"
                    className="mb-1"
                    aria-label={intl.formatMessage({ id: 'UttaksplanLegend.ApneFargeForklaring' })}
                    aria-expanded={false}
                    icon={<ChevronDownCircleIcon aria-hidden fontSize="1.5rem" />}
                    onClick={() => byttVisning(false)}
                />
            )}
        </HStackEllerVStack>
    );
};

const utledForelder = (periode: UttaksplanperiodeMedKunTapteDager, søker: BrukerRolleSak_fpoversikt) => {
    if (!erPeriodeDto(periode)) {
        return periode.forelder;
    }
    const uttak = periode.søker ?? periode.annenPart;
    if (!uttak) {
        // Rein EØS-periode – EøsUttakDto har ikkje noko eige forelder-felt (sjå
        // uttaksplanLegendUtils), så vi fell tilbake til den same forenklinga som elles: EØS
        // gjeld alltid annenPart, derav søkjar sin eigen rolle her (matchar getLegendLabelFromPeriode).
        return søker;
    }
    return uttak.forelder;
};

const HStackEllerVStack = ({
    children,
    gap,
    visHorisontalt,
}: {
    children: React.ReactNode;
    gap: 'space-8' | 'space-16';
    visHorisontalt: boolean;
}) =>
    visHorisontalt ? (
        <HStack gap={gap} align="center">
            {children}
        </HStack>
    ) : (
        <VStack gap={gap}>{children}</VStack>
    );

const LabelButtonMedEllerUtenToolip = ({
    info,
    selectLegend,
    readOnly,
    visTekst,
}: {
    info: UttaksplanKalenderLegendInfo;
    selectLegend?: (color: CalendarPeriodColor) => void;
    readOnly: boolean;
    visTekst: boolean;
}) => {
    const intl = useIntl();

    const {
        foreldreInfo: { søker, navnPåForeldre, erMedmorDelAvSøknaden, erIkkeSøkerSpesifisert, rettighetType },
        valgtStønadskvote,
    } = useUttaksplanData();

    const harAktivitetsfriKvote = valgtStønadskvote.kontoer.some((k) => k.konto === 'AKTIVITETSFRI_KVOTE');

    const erFarEllerMedmor = søker === 'FAR_MEDMOR';
    const navnAnnenPart = erFarEllerMedmor ? navnPåForeldre.mor : navnPåForeldre.farMedmor;

    const label = getCalendarLabel(info, {
        intl,
        navnAnnenPart,
        søker,
        erIkkeSøkerSpesifisert: erIkkeSøkerSpesifisert ?? false,
        erMedmorDelAvSøknaden,
        harAktivitetsfriKvote,
        rettighetType,
    });

    if (visTekst) {
        return (
            <LabelButton
                info={info}
                label={label}
                selectLegend={selectLegend}
                readOnly={readOnly}
                visTekst={visTekst}
            />
        );
    }
    return (
        <Tooltip content={label} describesChild>
            <div>
                <LabelButton
                    info={info}
                    label={label}
                    selectLegend={selectLegend}
                    readOnly={readOnly}
                    visTekst={visTekst}
                />
            </div>
        </Tooltip>
    );
};

const LabelButton = ({
    info,
    label,
    selectLegend,
    readOnly,
    visTekst,
}: {
    info: UttaksplanKalenderLegendInfo;
    selectLegend?: (color: CalendarPeriodColor) => void;
    label: string;
    readOnly: boolean;
    visTekst: boolean;
}) => {
    const [selectedLabel, setSelectedLabel] = useState<LegendLabel | undefined>(undefined);

    const klikkbar = erLegendLabelKlikkbar(info.label);
    const ikon = getLegendIkon(info.label);
    const erKlikkbar = !!selectLegend && klikkbar && !readOnly;
    const erValgt = selectedLabel === info.label;

    const innhold = (
        <>
            {ikon === 'FAMILIEHENDELSE' && (
                <HStack gap="space-4">
                    <HeartFillIcon aria-hidden color="var(--ax-bg-brand-magenta-strong)" width={25} height={25} />
                    {visTekst && <BodyShort>{label}</BodyShort>}
                </HStack>
            )}
            {ikon === 'BARNEHAGE' && (
                <HStack gap="space-4">
                    <TeddyBearFillIcon aria-hidden color="var(--ax-brand-beige-800)" width={25} height={25} />
                    {visTekst && <BodyShort>{label}</BodyShort>}
                </HStack>
            )}
            {!ikon && (
                <CalendarLabel color={info.calendarPeriod.color}>
                    {visTekst && <BodyShort className="text-left">{label}</BodyShort>}
                </CalendarLabel>
            )}
            {!visTekst && erKlikkbar && <BodyShort visuallyHidden>{label}</BodyShort>}
        </>
    );

    if (!erKlikkbar) {
        // Dagene i kalenderen leser selv opp perioden, så fargeboksene uten tekst gir ingenting til skjermleser.
        return (
            <div className="rounded-sm" aria-hidden={!visTekst || undefined}>
                {innhold}
            </div>
        );
    }

    return (
        <button
            type="button"
            onClick={() => {
                selectLegend(info.calendarPeriod.color);
                setSelectedLabel(erValgt ? undefined : info.label);
            }}
            className={
                `rounded-sm ${getSelectableStyle(true)}` +
                ` ${getFocusStyle(info.calendarPeriod.color)} ${getSelectedStyle(erValgt, info.calendarPeriod.color)} `
            }
            aria-pressed={erValgt}
        >
            {innhold}
        </button>
    );
};

const getFamiliehendelseKalendarLabel = (barn: Barn): LegendLabel => {
    if (!isAdoptertBarn(barn)) {
        return isFødtBarn(barn) ? 'FØDSEL' : 'TERMIN';
    }
    return 'ADOPSJON';
};

const getPeriodKey = (info: UttaksplanKalenderLegendInfo) => {
    return `${info.calendarPeriod.fom}${info.calendarPeriod.tom}${info.calendarPeriod.icon ? `;with-icon` : ''}`;
};

const erFamiliehendelsePeriode = (p: CalendarPeriod, familiehendelsedato: string): boolean => {
    return p.fom === familiehendelsedato && p.tom === familiehendelsedato && !!p.icon;
};

const erBarnehageplassPeriode = (p: CalendarPeriod, barnehagestartdato: string | undefined): boolean => {
    return p.fom === barnehagestartdato && p.tom === barnehagestartdato && !!p.icon;
};
