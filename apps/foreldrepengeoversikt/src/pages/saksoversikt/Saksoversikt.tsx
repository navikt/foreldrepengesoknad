import { FilesIcon, FolderFileIcon, PencilIcon, WalletIcon } from '@navikt/aksel-icons';
import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import { Suspense, lazy } from 'react';
import { FormattedMessage, useIntl } from 'react-intl';
import { useParams } from 'react-router';

import { Alert, BodyShort, HGrid, HStack, Skeleton, VStack } from '@navikt/ds-react';

import { DEFAULT_SATSER } from '@navikt/fp-constants';
import { SkyraSurvey } from '@navikt/fp-observability';
import { OversiktPersonopplysningerDto_fpoversikt, Satser, TidslinjeHendelseDto_fpoversikt } from '@navikt/fp-types';
import { useSidetittel } from '@navikt/fp-ui';
import { formatCurrencyWithKr, getLenker } from '@navikt/fp-utils';

import {
    hentDokumenterOptions,
    hentManglendeVedleggOptions,
    hentTidslinjehendelserOptions,
} from '../../api/queries.ts';
import { BekreftelseSendtSøknad } from '../../components/bekreftelse-sendt-søknad/BekreftelseSendtSøknad';
import { ContentSection } from '../../components/content-section/ContentSection';
import { DinSakHeader, getSaksoversiktHeading } from '../../components/header/Header';
import { HentFeiletVarsel } from '../../components/hent-feilet-varsel/HentFeiletVarsel';
import { LenkePanel } from '../../components/lenke-panel/LenkePanel';
import { Svangerskapspenger } from '../../components/svangerskapspenger/Svangerskapspenger';
import { useGetSelectedSak } from '../../hooks/useSelectedSak';
import { useUttaksplan } from '../../hooks/useUttaksplan';
import { PageRouteLayout } from '../../routes/ForeldrepengeoversiktRoutes';
import { OversiktRoutes } from '../../routes/routes';
import { Oppgaver } from '../../sections/oppgaver/Oppgaver';
import { Tidslinje } from '../../sections/tidslinje/Tidslinje.tsx';
import { TidslinjeSkeleton } from '../../sections/tidslinje/TidslinjeSkeleton.tsx';
import { getNavnPåForeldre } from '../../utils/personUtils';
import { getBarnGrupperingFraSak, getNavnAnnenForelder } from '../../utils/sakerUtils';
import {
    finnesDetFremtidigeTidslinjehendelser,
    getAlleTidslinjehendelser,
    getRelevantNyTidslinjehendelse,
} from '../../utils/tidslinjeUtils.ts';
import { BeregningLenkePanel } from '../beregning-page/BeregningLenkePanel.tsx';
import { InntektsmeldingLenkePanel } from '../inntektsmelding-page/InntektsmeldingLenkePanel';

dayjs.extend(isSameOrBefore);

// DinPlan drar med seg de tunge UI-komponentene i @navikt/fp-uttaksplan (kalender, liste,
// kvoteoppsummering). Den lastes derfor lazy, siden den kun vises for FORELDREPENGER-saker,
// slik at brukere med SVANGERSKAPSPENGER- eller ENGANGSSTØNAD-saker ikke trenger disse bytene.
const DinPlan = lazy(() =>
    // eslint-disable-next-line unicorn/prefer-await
    import('../../sections/din-plan/DinPlan.tsx').then((module) => ({ default: module.DinPlan })),
);

interface Props {
    søkerinfo: OversiktPersonopplysningerDto_fpoversikt;
}

const finnSøknadstidspunkt = (tidslinjehendelser: TidslinjeHendelseDto_fpoversikt[]) => {
    const nySøknadHendelse = [...tidslinjehendelser]
        .toSorted((t1, t2) => (dayjs(t1.opprettet).isBefore(t2.opprettet, 'day') ? 1 : -1))
        .find((th) => th.tidslinjeHendelseType === 'FØRSTEGANGSSØKNAD_NY');
    return nySøknadHendelse
        ? nySøknadHendelse.opprettet
        : tidslinjehendelser.find((th) => th.tidslinjeHendelseType === 'FØRSTEGANGSSØKNAD')?.opprettet;
};

const finnEngangstønadForSøknadstidspunkt = (satser: Satser, søknadstidspunkt: string | undefined) => {
    const { engangstønad } = satser;
    if (!søknadstidspunkt) {
        return engangstønad[0]!.verdi;
    }

    return engangstønad.find((es) => dayjs(es.fom).isSameOrBefore(søknadstidspunkt))?.verdi;
};

export const Saksoversikt = ({ søkerinfo }: Props) => {
    const gjeldendeSak = useGetSelectedSak();

    return (
        <PageRouteLayout header={<DinSakHeader sak={gjeldendeSak} />}>
            <SaksoversiktInner søkerinfo={søkerinfo} />
        </PageRouteLayout>
    );
};

const SaksoversiktInner = ({ søkerinfo }: Props) => {
    const intl = useIntl();
    const params = useParams<{ saksnummer: string }>();

    // Gjør denne dataen klar i cachen slik at bruker slipper loader senere.
    useQuery(hentDokumenterOptions(params.saksnummer!));

    const gjeldendeSak = useGetSelectedSak();

    useSidetittel(getSaksoversiktHeading(gjeldendeSak?.ytelse, intl));

    const tidslinjeHendelserQuery = useQuery(hentTidslinjehendelserOptions(params.saksnummer!));
    const manglendeVedleggQuery = useQuery(hentManglendeVedleggOptions(params.saksnummer!));

    const søknadstidspunkt = finnSøknadstidspunkt(tidslinjeHendelserQuery.data ?? []);

    const ENGANGSTØNAD = finnEngangstønadForSøknadstidspunkt(DEFAULT_SATSER, søknadstidspunkt);

    const uttaksplanQuery = useUttaksplan(gjeldendeSak);

    const relevantNyTidslinjehendelse = getRelevantNyTidslinjehendelse(tidslinjeHendelserQuery.data ?? []);

    const visBekreftelsePåSendtSøknad =
        relevantNyTidslinjehendelse !== undefined && gjeldendeSak?.åpenBehandling !== undefined;

    const visNyligFpSurvey =
        gjeldendeSak?.ytelse === 'FORELDREPENGER' &&
        (søknadstidspunkt ? dayjs().diff(dayjs(søknadstidspunkt), 'minute') < 5 : false);

    if (!gjeldendeSak) {
        return (
            <Alert variant="warning">
                <FormattedMessage id="saksoversikt.finner.ikkeNoen" values={{ saksnummer: params.saksnummer }} />
            </Alert>
        );
    }

    const harMinstEttArbeidsforhold = søkerinfo.harArbeidsforhold;
    const antallBarn = gjeldendeSak.familiehendelse.antallBarn || 1;

    // "Dette skjer i saken" er misvisende når tidslinjen kun består av hendelser tilbake i tid, f.eks. for
    // saker med dødt barn der vi ikke viser den fremtidige "barnet fyller 3 år"-hendelsen. Vi kan aldri vite
    // om en avsluttet sak er endelig avsluttet (søker kan gjenåpne den), så vi baserer valget av tittel på om
    // tidslinjen faktisk inneholder fremtidige hendelser, ikke på sakAvsluttet-status alene.
    const barnFraSak = getBarnGrupperingFraSak(gjeldendeSak, søkerinfo.barn ?? []);
    const alleTidslinjeHendelser = getAlleTidslinjehendelser({
        tidslinjeHendelserBackend: tidslinjeHendelserQuery.data ?? [],
        sak: gjeldendeSak,
        barnFraSak,
        fellesUttaksplan: uttaksplanQuery.data ?? undefined,
        intl,
    });
    const tidslinjeHeading = finnesDetFremtidigeTidslinjehendelser(alleTidslinjeHendelser)
        ? intl.formatMessage({ id: 'saksoversikt.tidslinje' })
        : intl.formatMessage({ id: 'saksoversikt.tidslinje.harSkjedd' });

    return (
        <VStack gap="space-16">
            {visBekreftelsePåSendtSøknad && (
                <BekreftelseSendtSøknad
                    relevantNyTidslinjehendelse={relevantNyTidslinjehendelse}
                    kontonummer={søkerinfo.kontonummer}
                    ytelse={gjeldendeSak.ytelse}
                    harMinstEttArbeidsforhold={harMinstEttArbeidsforhold}
                    manglendeVedlegg={manglendeVedleggQuery.data ?? []}
                    saksnummer={params.saksnummer}
                />
            )}
            {visNyligFpSurvey && <SkyraSurvey slug="arbeids-og-velferdsetaten-nav/foreldrepengesoknad-inline" />}
            <Oppgaver saksnummer={gjeldendeSak.saksnummer} />
            <VStack gap="space-4">
                <ContentSection
                    heading={tidslinjeHeading}
                    showSkeleton={tidslinjeHendelserQuery.isPending || manglendeVedleggQuery.isPending}
                    skeleton={<TidslinjeSkeleton ytelse={gjeldendeSak.ytelse} />}
                    className="mb-2"
                >
                    <VStack gap="space-16">
                        {tidslinjeHendelserQuery.isError && (
                            <HentFeiletVarsel
                                tittel={<FormattedMessage id="saksoversikt.tidslinje.feil" />}
                                onPrøvIgjen={() => void tidslinjeHendelserQuery.refetch()}
                                prøverIgjen={tidslinjeHendelserQuery.isFetching}
                            />
                        )}
                        {manglendeVedleggQuery.isError && (
                            <HentFeiletVarsel
                                tittel={<FormattedMessage id="saksoversikt.manglendeVedlegg.feil" />}
                                onPrøvIgjen={() => void manglendeVedleggQuery.refetch()}
                                prøverIgjen={manglendeVedleggQuery.isFetching}
                            />
                        )}
                        {tidslinjeHendelserQuery.isSuccess && (
                            <Tidslinje
                                sak={gjeldendeSak}
                                tidslinjeHendelser={tidslinjeHendelserQuery.data}
                                manglendeVedlegg={manglendeVedleggQuery.data ?? []}
                                søkersBarn={søkerinfo.barn ?? []}
                                fellesUttaksplan={uttaksplanQuery.data ?? undefined}
                            />
                        )}
                    </VStack>
                </ContentSection>
                <HGrid gap="space-16" columns={{ sm: 1, md: 2 }} className="mb-12">
                    <LenkePanel
                        tittel={intl.formatMessage({ id: 'saksoversikt.dokumenter' })}
                        to={OversiktRoutes.DOKUMENTER}
                        Ikon={FolderFileIcon}
                    />
                    <LenkePanel
                        tittel={intl.formatMessage({ id: 'saksoversikt.ettersendDokumenter' })}
                        to={OversiktRoutes.ETTERSEND}
                        Ikon={FilesIcon}
                    />
                    {gjeldendeSak.ytelse === 'FORELDREPENGER' && (
                        <LenkePanel
                            tittel={intl.formatMessage({ id: 'saksoversikt.endrePlanenDin' })}
                            to={getLenker().foreldrepengesoknad}
                            Ikon={PencilIcon}
                        />
                    )}
                    <InntektsmeldingLenkePanel />
                    <BeregningLenkePanel />
                </HGrid>

                {gjeldendeSak.ytelse === 'FORELDREPENGER' && (
                    <div>
                        <ContentSection
                            heading={
                                gjeldendeSak.gjeldendeVedtak === undefined
                                    ? intl.formatMessage({ id: 'saksoversikt.dinPlan.søktOm' })
                                    : intl.formatMessage({ id: 'saksoversikt.dinPlan.vedtatt' })
                            }
                            // Fordi uttaksplanQuery kan være et disabled query må man bruke isLoading heller enn isPending:
                            // https://tanstack.com/query/latest/docs/framework/react/guides/disabling-queries/#isloading-previously-isinitialloading
                            showSkeleton={uttaksplanQuery.isLoading}
                            skeletonProps={{ height: '210px', variant: 'rounded' }}
                        >
                            {uttaksplanQuery.isError ? (
                                <Alert variant="error">
                                    <FormattedMessage id="felles.feil.prøvSenere" />
                                </Alert>
                            ) : (
                                <Suspense fallback={<Skeleton height="210px" variant="rounded" />}>
                                    <DinPlan
                                        sak={gjeldendeSak}
                                        navnPåForeldre={getNavnPåForeldre(
                                            gjeldendeSak,
                                            søkerinfo.navn.fornavn,
                                            getNavnAnnenForelder(søkerinfo, gjeldendeSak, intl),
                                        )}
                                    />
                                </Suspense>
                            )}
                        </ContentSection>
                    </div>
                )}
                {gjeldendeSak.ytelse === 'SVANGERSKAPSPENGER' && <Svangerskapspenger svpSak={gjeldendeSak} />}
                {gjeldendeSak.ytelse === 'ENGANGSSTØNAD' && !gjeldendeSak.sakAvsluttet && (
                    <VStack gap="space-8">
                        <ContentSection
                            heading={intl.formatMessage({ id: 'saksoversikt.dinPlan.søktOm' })}
                            showSkeleton={ENGANGSTØNAD === undefined}
                            skeletonProps={{ height: '90px', variant: 'rounded' }}
                        >
                            <HStack gap="space-32" align="center">
                                <WalletIcon
                                    className="text-ax-text-info-decoration bg-ax-success-200 rounded-full p-1"
                                    width={40}
                                    height={40}
                                    aria-hidden
                                />

                                <VStack gap="space-8">
                                    {ENGANGSTØNAD && (
                                        <BodyShort size="large" weight="semibold">
                                            <FormattedMessage
                                                id="saksoversikt.engangsstonad"
                                                values={{
                                                    sum: formatCurrencyWithKr(ENGANGSTØNAD * antallBarn),
                                                    antallBarn,
                                                }}
                                            />
                                        </BodyShort>
                                    )}
                                    {søkerinfo.kontonummer && (
                                        <BodyShort>
                                            <FormattedMessage
                                                id="saksoversikt.utbetales"
                                                values={{ kontonr: søkerinfo.kontonummer }}
                                            />
                                        </BodyShort>
                                    )}
                                </VStack>
                            </HStack>
                        </ContentSection>
                        <LenkePanel
                            tittel={intl.formatMessage({ id: 'saksoversikt.endre.kontonr' })}
                            to={getLenker().brukerprofil}
                        />
                    </VStack>
                )}
            </VStack>
        </VStack>
    );
};
