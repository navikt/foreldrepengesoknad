import { BulletListIcon, CalendarIcon } from '@navikt/aksel-icons';
import { useQuery } from '@tanstack/react-query';
import { useStønadsKontoerOptions } from 'api/queries';
import { ContextDataType, useContextGetData, useContextSaveData } from 'appData/FpDataContext';
import { useFpNavigator } from 'appData/useFpNavigator';
import { useStepConfig } from 'appData/useStepConfig';
import { useValgtSak } from 'appData/useValgtSak';
import { ReactNode, useCallback, useRef, useState } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { isAnnenForelderOppgitt } from 'types/AnnenForelder';
import { getAktiveArbeidsforhold } from 'utils/arbeidsforholdUtils';
import { getTermindato } from 'utils/barnUtils';
import { isFarEllerMedmor } from 'utils/isFarEllerMedmor';
import { getErFarOgFar, getErSøkerFarEllerMedmor, getKjønnFromFnr, getNavnPåForeldre } from 'utils/personUtils';

import { Alert, BodyLong, Tabs } from '@navikt/ds-react';

import { Events, loggUmamiEvent } from '@navikt/fp-observability';
import {
    FpPersonopplysningerDto_fpoversikt,
    FpSak_fpoversikt,
    RettighetType_fpoversikt,
    UttakPeriodeDto,
} from '@navikt/fp-types';
import { SkjemaRotLayout, Step } from '@navikt/fp-ui';
import { barnehagestartDato, getFamiliehendelsedato } from '@navikt/fp-utils';
import {
    FjernAltIUttaksplanModal,
    HistoriskEndringModal,
    HvaErMulig,
    KvoteOppsummering,
    TilbakestillPlanModal,
    UforutsetteEndringer,
    UttaksplanDataProvider,
    UttaksplanKalender,
    UttaksplanListe,
    UttaksplanRedigeringProvider,
} from '@navikt/fp-uttaksplan';
import { notEmpty } from '@navikt/fp-validation';

import { UttaksplanForm } from './UttaksplanForm';
import { useTidligereUttaksplan } from './hooks/useTidligereUttaksplan';
import { useUttaksplanForslag } from './hooks/useUttaksplanForslag';
import { erSammePeriodeInkludertDatoer } from './submitValidering';

interface Props {
    søkerInfo: FpPersonopplysningerDto_fpoversikt;
    mellomlagreSøknadOgNaviger: () => Promise<void>;
    avbrytSøknad: () => void;
    foreldrepengerSaker?: FpSak_fpoversikt[];
    erEndringssøknad: boolean;
}

export const UttaksplanSteg = ({
    søkerInfo,
    mellomlagreSøknadOgNaviger,
    avbrytSøknad,
    foreldrepengerSaker,
    erEndringssøknad,
}: Props) => {
    const intl = useIntl();

    const søkersituasjon = notEmpty(useContextGetData(ContextDataType.SØKERSITUASJON));
    const barn = notEmpty(useContextGetData(ContextDataType.OM_BARNET));
    const annenForelder = notEmpty(useContextGetData(ContextDataType.ANNEN_FORELDER));
    const dekningsgrad = notEmpty(useContextGetData(ContextDataType.PERIODE_MED_FORELDREPENGER));
    const uttaksplan = useContextGetData(ContextDataType.UTTAKSPLAN);
    const eksisterendeSaksnummer = useContextGetData(ContextDataType.VALGT_EKSISTERENDE_SAKSNR);
    const opprinneligUttaksplan = useContextGetData(ContextDataType.OPPRINNELIG_UTTAKSPLAN);
    const kommerFraPlanlegger = !!useContextGetData(ContextDataType.KOMMER_FRA_PLANLEGGER);
    const oppdaterUttaksplan = useContextSaveData(ContextDataType.UTTAKSPLAN);

    // Når søknaden er overført fra planleggeren ligg den overførte planen i uttaksplan-context, men
    // den kan ikkje reknast ut på nytt her (planleggeren sender ikkje med fordeling). Me tar difor vare
    // på den opprinnelege planen slik at "Tilbakestill plan" kan hente han opp igjen etter "Fjern alt".
    const [opprinneligPlanleggerplan] = useState(() => (kommerFraPlanlegger ? uttaksplan : undefined));

    const eksisterendeSak = foreldrepengerSaker?.find((sak) => sak.saksnummer === eksisterendeSaksnummer);
    const { erNySøknadPåEksisterendeSak } = useValgtSak(eksisterendeSak);

    const [feilmelding, setFeilmelding] = useState<ReactNode | undefined>();

    const aktivVisningRef = useRef<Visning>('kalender');

    const oppdaterUttaksplanOgFjernFeilmelding = useCallback(
        (perioder: UttakPeriodeDto[] | undefined) => {
            setFeilmelding(undefined);
            loggEndringIVisning(aktivVisningRef.current);
            const gjenbruktPlan =
                !erEndringssøknad &&
                erNySøknadPåEksisterendeSak &&
                opprinneligUttaksplan?.saksnummer === eksisterendeSaksnummer
                    ? opprinneligUttaksplan?.perioder
                    : undefined;
            // Redigeringens «tilbakestill» bruker undefined, men skal ikke forkaste grunnlaget for gjenbruk.
            oppdaterUttaksplan(perioder ?? gjenbruktPlan);
        },
        [
            oppdaterUttaksplan,
            erEndringssøknad,
            erNySøknadPåEksisterendeSak,
            opprinneligUttaksplan,
            eksisterendeSaksnummer,
        ],
    );

    const harRegistrertNæring = søkerInfo.selvstendigNæring.length > 0;
    const stepConfig = useStepConfig({
        arbeidsforhold: søkerInfo.arbeidsforhold,
        harRegistrertNæring,
        erEndringssøknad,
        eksisterendeSak,
    });
    const navigator = useFpNavigator({
        arbeidsforhold: søkerInfo.arbeidsforhold,
        harRegistrertNæring,
        mellomlagreOgNaviger: mellomlagreSøknadOgNaviger,
        erEndringssøknad,
        eksisterendeSak,
    });

    const oppgittAnnenForelder = isAnnenForelderOppgitt(annenForelder) ? annenForelder : undefined;
    const erAleneOmOmsorg = oppgittAnnenForelder ? oppgittAnnenForelder.erAleneOmOmsorg : true;

    const erDeltUttak = isAnnenForelderOppgitt(annenForelder)
        ? !!annenForelder.harRettPåForeldrepengerINorge || !!annenForelder.harRettPåForeldrepengerIEØS
        : false;

    const erSøkerFarEllerMedmor = getErSøkerFarEllerMedmor(søkersituasjon.rolle);
    const erFarOgFar = getErFarOgFar(søkersituasjon.rolle, annenForelder);

    const kvoteOppsummeringRef = useRef<HTMLDivElement>(null);
    const scrollToKvoteOppsummering = () => {
        if (!kvoteOppsummeringRef.current) {
            return;
        }

        // Håndter spesielt for å unngå at element en scroller til blir liggende under headeren
        const elementTop = kvoteOppsummeringRef.current.getBoundingClientRect().top + window.scrollY;
        window.scrollTo({
            top: elementTop - 80,
            behavior: 'smooth',
        });
    };

    const kontoerOptions = useStønadsKontoerOptions();
    const tilgjengeligeStønadskvoterQuery = useQuery({
        ...kontoerOptions,
        select: (kontoer) => {
            return kontoer[dekningsgrad];
        },
    });

    const tidligereUttaksplan = useTidligereUttaksplan({ erEndringssøknad, eksisterendeSak });
    const tidligereUttaksperioder = tidligereUttaksplan.perioder;

    const valgteStønadskvoter = tilgjengeligeStønadskvoterQuery.data;

    const nyttUttaksplanForslag = useUttaksplanForslag(
        valgteStønadskvoter,
        tidligereUttaksperioder,
        tidligereUttaksplan.isLoading,
        erEndringssøknad,
    );

    if (!valgteStønadskvoter || tidligereUttaksplan.isLoading) {
        return null;
    }

    const defaultUttaksperioder = opprinneligPlanleggerplan ?? tidligereUttaksperioder ?? nyttUttaksplanForslag;

    const finnesIUttaksplan = (defaultPeriode: UttakPeriodeDto) =>
        uttaksplan?.some((periode) => erSammePeriodeInkludertDatoer(defaultPeriode, periode)) ?? false;
    const erPlanenEndret =
        uttaksplan !== undefined &&
        (uttaksplan.length !== defaultUttaksperioder.length || !defaultUttaksperioder.every(finnesIUttaksplan));

    const aktiveArbeidsforhold = getAktiveArbeidsforhold(
        søkerInfo.arbeidsforhold,
        søkersituasjon.situasjon === 'adopsjon',
        erSøkerFarEllerMedmor,
        getFamiliehendelsedato(barn),
        getTermindato(barn),
    );

    return (
        <SkjemaRotLayout pageTitle={intl.formatMessage({ id: 'søknad.pageheading' })}>
            <Step steps={stepConfig} onStepChange={navigator.goToStep}>
                {erDeltUttak && (
                    <Alert variant="info">
                        <BodyLong>
                            <FormattedMessage id="uttaksplan.AnnenPartPerioderInfomelding" />
                        </BodyLong>
                    </Alert>
                )}
                {tidligereUttaksplan.kreverManuellTilpasning && (
                    <Alert variant="info">
                        <FormattedMessage id="uttaksplan.fødselspermisjon.konflikt" />
                    </Alert>
                )}
                <UttaksplanDataProvider
                    barn={barn}
                    foreldreInfo={{
                        søker: isFarEllerMedmor(søkersituasjon.rolle) ? 'FAR_MEDMOR' : 'MOR',
                        navnPåForeldre: getNavnPåForeldre(søkerInfo, annenForelder, erSøkerFarEllerMedmor, intl),
                        rettighetType: utledRettighet(erAleneOmOmsorg, erDeltUttak),
                        erMedmorDelAvSøknaden:
                            søkersituasjon.rolle === 'medmor' ||
                            (søkersituasjon.rolle === 'mor' && getKjønnFromFnr(annenForelder) === 'K'),
                        erIkkeSøkerSpesifisert: false,
                        erFarOgFar,
                    }}
                    valgtStønadskvote={valgteStønadskvoter}
                    harAktivitetskravIPeriodeUtenUttak={false}
                    perioder={uttaksplan || defaultUttaksperioder}
                    erPeriodeneTilAnnenPartLåst={!tidligereUttaksplan.erAnnenPartRedigerbar}
                    aktiveArbeidsforhold={aktiveArbeidsforhold}
                    erEndringssøknad={erEndringssøknad}
                >
                    <HvaErMulig erFarOgFar={erFarOgFar} loggExpansionCardOpen={loggExpansionCardOpen} />

                    <UforutsetteEndringer erFarOgFar={erFarOgFar} loggExpansionCardOpen={loggExpansionCardOpen} />

                    <div ref={kvoteOppsummeringRef}>
                        <KvoteOppsummering erInnsyn={false} visStatusIkoner />
                    </div>

                    {feilmelding && <Alert variant="error">{feilmelding}</Alert>}

                    <UttaksplanRedigeringProvider
                        oppdaterUttaksplan={oppdaterUttaksplanOgFjernFeilmelding}
                        harEndretPlan={erPlanenEndret}
                    >
                        <FjernAltIUttaksplanModal />
                        <TilbakestillPlanModal />
                        <HistoriskEndringModal />

                        <Tabs
                            defaultValue="kalender"
                            onChange={(value) => {
                                aktivVisningRef.current = value as Visning;
                                loggUmamiEvent({
                                    origin: 'foreldrepengesoknad',
                                    eventName: Events.FANE_BYTTET,
                                    eventData: {
                                        tilFane: value,
                                    },
                                });
                            }}
                        >
                            <Tabs.List>
                                <Tabs.Tab
                                    value="kalender"
                                    label={<FormattedMessage id="UttaksplanSteg.kalender" />}
                                    icon={<CalendarIcon aria-hidden />}
                                />
                                <Tabs.Tab
                                    value="liste"
                                    label={<FormattedMessage id="UttaksplanSteg.liste" />}
                                    icon={<BulletListIcon aria-hidden />}
                                />
                            </Tabs.List>
                            <Tabs.Panel value="kalender" className="pt-5">
                                <UttaksplanKalender
                                    readOnly={false}
                                    barnehagestartdato={barnehagestartDato(barn)}
                                    scrollToKvoteOppsummering={scrollToKvoteOppsummering}
                                />
                            </Tabs.Panel>
                            <Tabs.Panel value="liste" className="pt-5">
                                <UttaksplanListe isReadOnly={false} />
                            </Tabs.Panel>
                        </Tabs>
                    </UttaksplanRedigeringProvider>
                    <UttaksplanForm
                        søkerInfo={søkerInfo}
                        mellomlagreSøknadOgNaviger={mellomlagreSøknadOgNaviger}
                        avbrytSøknad={avbrytSøknad}
                        setFeilmelding={setFeilmelding}
                        scrollToKvoteOppsummering={scrollToKvoteOppsummering}
                        defaultUttaksperioder={defaultUttaksperioder}
                        eksisterendeSak={eksisterendeSak}
                        opprinneligPlan={eksisterendeSaksnummer ? tidligereUttaksperioder : undefined}
                        erEndringssøknad={erEndringssøknad}
                    />
                </UttaksplanDataProvider>
            </Step>
        </SkjemaRotLayout>
    );
};

const utledRettighet = (erAleneOmOmsorg: boolean, erDeltUttak: boolean): RettighetType_fpoversikt => {
    if (erAleneOmOmsorg) {
        return 'ALENEOMSORG';
    }
    if (erDeltUttak) {
        return 'BEGGE_RETT';
    }
    return 'BARE_SØKER_RETT';
};

type Visning = 'kalender' | 'liste';

const loggEndringIVisning = (visning: Visning) => {
    loggUmamiEvent({
        origin: 'foreldrepengesoknad',
        eventName: 'uttaksplan endret',
        eventData: { visning },
    });
};

const loggExpansionCardOpen = (tittel: string) => (open: boolean) => {
    if (open) {
        loggUmamiEvent({
            origin: 'foreldrepengesoknad',
            eventName: Events.UTVIDBART_KORT_APNET,
            eventData: { tittel, komponentId: tittel },
        });
    }
};
