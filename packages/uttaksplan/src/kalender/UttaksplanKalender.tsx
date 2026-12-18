import { TrashIcon } from '@navikt/aksel-icons';
import dayjs from 'dayjs';
import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { FormattedMessage, IntlShape, useIntl } from 'react-intl';

import { Alert, BodyShort, Button, HStack, InlineMessage, Link, Radio, RadioGroup, VStack } from '@navikt/ds-react';

import { links } from '@navikt/fp-constants';
import { Calendar, CalendarPeriod, CalendarPeriodColor } from '@navikt/fp-ui';
import { formaterDatoUtenDag } from '@navikt/fp-utils';

import { useUttaksplanData } from '../context/UttaksplanDataContext';
import { useUttaksplanRedigering } from '../context/UttaksplanRedigeringContext';
import { useUttaksplanKalenderAlerts } from '../regler/alert/informasjonsAlertHooks';
import { getVarighetString } from '../utils/dateUtils';
import { UttaksplanLegend } from './legend/UttaksplanLegend';
import { KalenderPdf } from './pdf/KalenderPdf';
import { RedigerKalenderIndex } from './redigering/RedigerKalenderIndex';
import { finnAntallDager, slåSammenTilstøtendePerioder } from './redigering/utils/kalenderPeriodeUtils';
import { useAntallMånederIKalenderData } from './utils/useAntallMånederIKalenderData';
import { usePerioderForKalendervisning } from './utils/usePerioderForKalendervisning';

interface Props {
    readOnly: boolean;
    barnehagestartdato?: string;
    scrollToKvoteOppsummering?: () => void;
}

export const UttaksplanKalender = ({ readOnly, barnehagestartdato, scrollToKvoteOppsummering }: Props) => {
    const intl = useIntl();

    const [antallMånederLagtTilPåSluttenAvKalender, setAntallMånederLagtTilPåSluttenAvKalender] = useState(0);
    const [skalViseFørsteMuligeDatoIKalender, setSkalViseFørsteMuligeDatoIKalender] = useState(false);
    // Knappen som ble klikket kan forsvinne når månedene er lagt til. Da flyttes fokus til
    // første ukedag i den første nye måneden, slik at fokus ikke faller tilbake til body.
    const [månedSomSkalFåFokus, setMånedSomSkalFåFokus] = useState<{ month: string }>();

    const [erRedigeringAktiv, setErRedigeringAktiv] = useState(false);
    const [isRangeSelection, setIsRangeSelection] = useState(true);
    const [valgtePerioder, setValgtePerioder] = useState<CalendarPeriod[]>([]);
    const [sisteEndringVarDagvalg, setSisteEndringVarDagvalg] = useState(false);
    const [endredePerioder, setEndredePerioder] = useState<Array<{ fom: string; tom: string }>>([]);

    const scrollAbortRef = useRef<AbortController | null>(null);

    useEffect(() => {
        return () => scrollAbortRef.current?.abort();
    }, []);

    const setEndredePerioderMedScroll = useCallback((perioder: Array<{ fom: string; tom: string }>) => {
        if (perioder.length === 0) {
            setEndredePerioder([]);
            return;
        }

        const førsteDato = dayjs(perioder[0]!.fom);
        const element = document.querySelector(`[data-month-key="${førsteDato.year()}-${førsteDato.month()}"]`);

        scrollAbortRef.current?.abort();
        scrollAbortRef.current = new AbortController();
        const signal = scrollAbortRef.current.signal;

        void ventPåScrollFerdig(element, signal).then(() => {
            if (!signal.aborted) {
                setEndredePerioder(perioder);
            }
        });
    }, []);

    const setRedigeringAktivOgValgtePerioder = useCallback<React.Dispatch<React.SetStateAction<CalendarPeriod[]>>>(
        (perioder) => {
            setErRedigeringAktiv(true);
            // Behold same referanse når valet allereie er tomt, slik at gjentekne kall med ein tom
            // liste ikkje planlegg unødvendige re-renders. Det hindrar «Maximum update depth exceeded».
            setValgtePerioder((forrige) => {
                const neste = typeof perioder === 'function' ? perioder(forrige) : perioder;
                return forrige.length === 0 && neste.length === 0 ? forrige : neste;
            });
            setEndredePerioder((forrige) => (forrige.length === 0 ? forrige : []));
            setSisteEndringVarDagvalg(false);
        },
        [],
    );

    // Bare dagvalg i kalenderen skal gi «Ingen dager er valgt». Radioknapper, panelet og
    // «Stopp redigering» gir selv tydelig tilbakemelding, og en ekstra melding ville kollidert.
    const velgDagerIKalender = useCallback<React.Dispatch<React.SetStateAction<CalendarPeriod[]>>>(
        (perioder) => {
            setRedigeringAktivOgValgtePerioder(perioder);
            setSisteEndringVarDagvalg(true);
        },
        [setRedigeringAktivOgValgtePerioder],
    );

    const { perioder } = useUttaksplanData();

    const uttaksplanRedigering = useUttaksplanRedigering();

    const perioderForKalendervisning = usePerioderForKalendervisning(endredePerioder, barnehagestartdato);

    const { manglerMorsAktivitetAlert, manglerGraderingsaktivitetAlert } = useUttaksplanKalenderAlerts(perioder);

    const {
        førsteDatoIKalender,
        sisteDatoIKalender,
        kanLeggeTilFlereMånederPåStarten,
        kanLeggeTilFlereMånederPåSlutten,
        sisteValgbareDato,
        førsteMuligeDato,
        maksAntallEkstraMånederPåSlutten,
    } = useAntallMånederIKalenderData(
        antallMånederLagtTilPåSluttenAvKalender,
        skalViseFørsteMuligeDatoIKalender,
        barnehagestartdato,
    );

    const setValgtLegend = (color: CalendarPeriodColor) => {
        const perioderMedFarge = perioderForKalendervisning.filter((p) => p.color === color);
        setRedigeringAktivOgValgtePerioder(
            perioderMedFarge.map((periode) => ({
                color: 'DARKBLUE',
                fom: periode?.fom,
                tom: periode?.tom,
                isSelected: true,
            })),
        );
    };

    const erRedigeringInaktiv = !erRedigeringAktiv && valgtePerioder.length === 0;

    const tastaturinstruksjonId = useId();

    return (
        <VStack gap="space-8">
            <VStack gap="space-24">
                {!readOnly && (
                    <HStack gap="space-16">
                        <Button
                            type="button"
                            size="small"
                            variant="primary"
                            onClick={() => {
                                setErRedigeringAktiv((prev) => !prev);
                                setValgtePerioder([]);
                                setSisteEndringVarDagvalg(false);
                            }}
                        >
                            {erRedigeringAktiv ? (
                                <FormattedMessage id="UttaksplanKalender.StopRedigering" />
                            ) : (
                                <FormattedMessage id="UttaksplanKalender.StartRedigering" />
                            )}
                        </Button>
                        {uttaksplanRedigering && (
                            <Button
                                type="button"
                                size="small"
                                variant="secondary"
                                icon={<TrashIcon aria-hidden height={24} width={24} />}
                                onClick={() => uttaksplanRedigering.setVisFjernAltModal(true)}
                                aria-haspopup="dialog"
                                aria-expanded={uttaksplanRedigering.visFjernAltModal}
                                aria-controls={
                                    uttaksplanRedigering.visFjernAltModal ? 'FjernAltIUttaksplanModal' : undefined
                                }
                            >
                                <FormattedMessage id="UttaksplanHandlingKnapper.FjernAlt" />
                            </Button>
                        )}
                    </HStack>
                )}
                {!readOnly && !erRedigeringInaktiv && (
                    <RadioGroup
                        legend={<FormattedMessage id="UttaksplanKalender.VelgDagEllerPeriode" />}
                        onChange={(erValgtPeriode: boolean) => {
                            setRedigeringAktivOgValgtePerioder([]);
                            setIsRangeSelection(erValgtPeriode);
                        }}
                        value={isRangeSelection}
                    >
                        <HStack gap="space-16">
                            <Radio value={true}>
                                <FormattedMessage id="UttaksplanKalender.VelgPeriode" />
                            </Radio>
                            <Radio value={false}>
                                <FormattedMessage id="UttaksplanKalender.VelgEnkeltDager" />
                            </Radio>
                        </HStack>
                    </RadioGroup>
                )}

                {manglerMorsAktivitetAlert && (
                    <Alert variant={manglerMorsAktivitetAlert.variant}>
                        <VStack gap="space-2">
                            <BodyShort>{manglerMorsAktivitetAlert.melding}</BodyShort>
                            <Link href={links.aktivitetskrav} target="_blank" rel="noopener noreferrer">
                                <FormattedMessage id="UttaksplanKalender.HvaErAktivitetskrav" />
                            </Link>
                        </VStack>
                    </Alert>
                )}

                {manglerGraderingsaktivitetAlert && (
                    <Alert variant={manglerGraderingsaktivitetAlert.variant}>
                        <BodyShort>{manglerGraderingsaktivitetAlert.melding}</BodyShort>
                    </Alert>
                )}

                {erRedigeringInaktiv && (
                    <div className="ax-md:pb-2 mb-4 flex flex-wrap" id="legend">
                        <UttaksplanLegend
                            perioderForKalendervisning={perioderForKalendervisning}
                            readOnly={readOnly}
                            selectLegend={setValgtLegend}
                            barnehagestartdato={barnehagestartdato}
                        />
                    </div>
                )}

                {/* På mobil er panelet sticky i bunnen, slik at det legger seg mellom kalenderen og
                    «Vis senere måneder» når brukeren scroller ned, i stedet for å ligge over footeren. */}
                <div className="ax-md:grid ax-md:grid-cols-[minmax(0,1fr)_auto] flex flex-col">
                    {kanLeggeTilFlereMånederPåStarten && !erRedigeringInaktiv && (
                        <Button
                            onClick={() => {
                                setMånedSomSkalFåFokus({ month: førsteMuligeDato });
                                setSkalViseFørsteMuligeDatoIKalender(true);
                            }}
                            type="button"
                            variant="secondary"
                            size="small"
                            className="ax-md:col-start-1 mb-4 w-full"
                        >
                            <FormattedMessage id="UttaksplanKalender.VisTidligereMåneder" />
                        </Button>
                    )}
                    <section
                        className="ax-md:col-start-1"
                        aria-label={intl.formatMessage({ id: 'UttaksplanKalender.KalenderLabel' })}
                    >
                        {!readOnly && (
                            <>
                                <div id={tastaturinstruksjonId} hidden>
                                    <FormattedMessage id="UttaksplanKalender.Tastaturinstruksjon" />
                                </div>
                                <output aria-live="polite" className="sr-only">
                                    {lagStatusForValgteDager(
                                        valgtePerioder,
                                        isRangeSelection,
                                        sisteEndringVarDagvalg,
                                        intl,
                                    )}
                                </output>
                            </>
                        )}
                        <Calendar
                            periods={perioderForKalendervisning.concat(valgtePerioder).sort(sortPeriods)}
                            setSelectedPeriods={readOnly ? undefined : velgDagerIKalender}
                            gridAriaDescribedby={readOnly ? undefined : tastaturinstruksjonId}
                            nrOfColumns={2}
                            isRangeSelection={isRangeSelection}
                            firstDateInCalendar={førsteDatoIKalender}
                            lastDateInCalendar={sisteDatoIKalender}
                            lastSelectableDate={sisteValgbareDato}
                            monthToMoveFocusTo={månedSomSkalFåFokus}
                        />
                    </section>
                    {!readOnly && !erRedigeringInaktiv && uttaksplanRedigering && scrollToKvoteOppsummering && (
                        <div
                            className={[
                                // -mx-4 tilsvarer gutters i Aksel Page.Block på mobil,
                                // slik at panelet går helt ut til kanten.
                                'sticky bottom-0 z-40 -mx-4 mt-4',
                                'bg-ax-bg-default ax-md:bg-transparent',
                                'pb-[env(safe-area-inset-bottom,1rem)] ax-md:pb-0',
                                'ax-md:bottom-auto ax-md:top-24 ax-md:mx-0 ax-md:mt-0 ax-md:ml-4 ax-md:max-w-82 ax-md:self-start',
                                'ax-md:col-start-2 ax-md:row-start-1 ax-md:row-span-3',
                            ].join(' ')}
                        >
                            <RedigerKalenderIndex
                                valgtePerioder={valgtePerioder}
                                setValgtePerioder={setRedigeringAktivOgValgtePerioder}
                                setEndredePerioder={setEndredePerioderMedScroll}
                                scrollToKvoteOppsummering={scrollToKvoteOppsummering}
                                labels={
                                    <UttaksplanLegend
                                        perioderForKalendervisning={perioderForKalendervisning}
                                        readOnly
                                        selectLegend={setValgtLegend}
                                        skjulTekstSomDefault
                                        barnehagestartdato={barnehagestartdato}
                                    />
                                }
                            />
                        </div>
                    )}
                    {kanLeggeTilFlereMånederPåSlutten && !erRedigeringInaktiv && (
                        <Button
                            onClick={() => {
                                const nyttAntall = antallMånederLagtTilPåSluttenAvKalender + 3;
                                if (nyttAntall >= maksAntallEkstraMånederPåSlutten) {
                                    setMånedSomSkalFåFokus({
                                        month: dayjs(sisteDatoIKalender).add(1, 'month').toISOString(),
                                    });
                                }
                                setAntallMånederLagtTilPåSluttenAvKalender(nyttAntall);
                            }}
                            type="button"
                            variant="secondary"
                            size="small"
                            className="ax-md:col-start-1 mt-4 w-full"
                        >
                            <FormattedMessage id="UttaksplanKalender.VisSenereMåneder" />
                        </Button>
                    )}
                    {!kanLeggeTilFlereMånederPåSlutten && !erRedigeringInaktiv && (
                        <InlineMessage className="ax-md:col-start-1 mt-2" status="info" role="status">
                            <FormattedMessage id="UttaksplanKalender.Maks3År" />
                        </InlineMessage>
                    )}
                </div>
            </VStack>

            <KalenderPdf
                perioderForKalendervisning={perioderForKalendervisning}
                førsteDatoIKalender={førsteDatoIKalender}
                sisteDatoIKalender={sisteDatoIKalender}
                barnehagestartdato={barnehagestartdato}
            />
        </VStack>
    );
};

const sortPeriods = (a: CalendarPeriod, b: CalendarPeriod) => dayjs(a.fom).diff(dayjs(b.fom));

const lagStatusForValgteDager = (
    valgtePerioder: CalendarPeriod[],
    isRangeSelection: boolean,
    sisteEndringVarDagvalg: boolean,
    intl: IntlShape,
) => {
    const perioder = slåSammenTilstøtendePerioder(valgtePerioder);
    const antallDager = finnAntallDager(perioder);

    if (antallDager === 0) {
        return sisteEndringVarDagvalg ? intl.formatMessage({ id: 'UttaksplanKalender.Status.IngenDagerValgt' }) : '';
    }
    if (antallDager === 1) {
        const dato = formaterDatoUtenDag(perioder[0]!.fom);
        return isRangeSelection
            ? intl.formatMessage({ id: 'UttaksplanKalender.Status.EnDagValgtPeriode' }, { dato })
            : intl.formatMessage({ id: 'UttaksplanKalender.Status.EnDagValgtEnkeltdager' }, { dato });
    }

    const varighet = getVarighetString(antallDager, intl);

    if (perioder.length === 1) {
        return intl.formatMessage(
            { id: 'UttaksplanKalender.Status.PeriodeValgt' },
            { varighet, fom: formaterDatoUtenDag(perioder[0]!.fom), tom: formaterDatoUtenDag(perioder[0]!.tom) },
        );
    }
    return intl.formatMessage({ id: 'UttaksplanKalender.Status.DagerValgt' }, { varighet });
};

// Høgda på den faste app-headeren i px. Same offset som i UttaksplanSteg.tsx og
// PlanenDeresSteg.tsx, og blir brukt for å unngå å rekne eit element som synleg
// når det eigentleg ligg skjult bak headeren.
const HEADER_HØGDE = 80;

/** Sjekkar om ein del av elementet er synleg i viewporten (under headeren). */
const erElementSynlegIViewport = (el: Element): boolean => {
    const rect = el.getBoundingClientRect();
    return rect.bottom > HEADER_HØGDE && rect.top < window.innerHeight;
};

/**
 * Scrollar elementet inn i viewporten om naudsynt, og resolvar når scrollen er ferdig.
 * Brukar `scrollend`-eventen med ein 1s fallback-timeout for nettlesarar/scroll-containerar
 * der eventet ikkje fyrer.
 */
const ventPåScrollFerdig = (element: Element | null, signal: AbortSignal): Promise<void> => {
    if (!element || erElementSynlegIViewport(element)) {
        return Promise.resolve();
    }

    element.scrollIntoView?.({ behavior: 'smooth', block: 'center' });

    return new Promise((resolve) => {
        const scrollTarget = document.scrollingElement ?? document.documentElement;
        const timeoutId = setTimeout(ferdig, 1000);

        function ferdig() {
            clearTimeout(timeoutId);
            scrollTarget.removeEventListener('scrollend', ferdig);
            signal.removeEventListener('abort', ferdig);
            resolve();
        }

        scrollTarget.addEventListener('scrollend', ferdig, { once: true });
        signal.addEventListener('abort', ferdig, { once: true });
    });
};
