import dayjs from 'dayjs';
import isSameOrAfter from 'dayjs/plugin/isSameOrAfter';
import isSameOrBefore from 'dayjs/plugin/isSameOrBefore';
import { ReactNode, useEffect } from 'react';
import { useFormContext } from 'react-hook-form';
import { FormattedMessage, IntlShape, useIntl } from 'react-intl';

import { Alert, BodyShort, InlineMessage, Radio, VStack } from '@navikt/ds-react';

import { RhfNumericField, RhfRadioGroup, RhfSelect } from '@navikt/fp-form-hooks';
import type {
    AktivitetType_fpoversikt,
    BrukerRolleSak_fpoversikt,
    Gradering_fpoversikt,
    KontoTypeUttak,
    MorsAktivitet,
    NavnPåForeldre,
    UttakDto,
    UttakOverføringÅrsak_fpoversikt,
    UttakPeriodeDto,
} from '@navikt/fp-types';
import { getFloatFromString, getNavnGenitivEierform } from '@navikt/fp-utils';
import { isRequired, notEmpty } from '@navikt/fp-validation';

import { useUttaksplanData } from '../context/UttaksplanDataContext';
import { getForelderVisningsnavnForFarOgFar, getStønadskvoteNavnSimple } from '../liste/utils/uttaksplanListeUtils';
import { useBlokkerendeAlert, useSkjemaKontekstuelleAlerts } from '../regler/alert/skjemaAlerts';
import { kanOverføringKombineresMedGradering, useFeltSynlighet } from '../regler/synlighet/feltSynlighet';
import { useForelderValgSynlighet } from '../regler/synlighet/forelderValg';
import { ForelderValg } from '../regler/synlighet/types';
import { erSamtidigUttakMedSøker, getAktivitetskravOptions, getAktivitetskravTekst } from '../utils/periodeUtils';
import { prosentValideringGradering, valideringSamtidigUttak } from './uttaksplanValidatorer';

dayjs.extend(isSameOrBefore);
dayjs.extend(isSameOrAfter);

const SELVSTENDIG_NÆRINGSDRIVENDE = 'SELVSTENDIG_NÆRINGSDRIVENDE' satisfies AktivitetType_fpoversikt;
const FRILANS = 'FRILANS' satisfies AktivitetType_fpoversikt;

/**
 * Innhold i radioknappen for MOR/FAR_MEDMOR i «Hvem skal ha foreldrepenger»-gruppen.
 * Når begge foreldrene er fedre (erFarOgFar) er det ingen mor/far/medmor å referere til,
 * så vi viser forelderens faktiske navn i stedet.
 */
const getForelderRadioLabel = (
    forelder: 'MOR' | 'FAR_MEDMOR',
    erFarOgFar: boolean | undefined,
    erMedmorDelAvSøknaden: boolean | undefined,
    navnPåForeldre: NavnPåForeldre,
): ReactNode => {
    if (erFarOgFar) {
        return getForelderVisningsnavnForFarOgFar(forelder, navnPåForeldre);
    }
    if (forelder === 'MOR') {
        return <FormattedMessage id="LeggTilEllerEndrePeriodeForm.Mor" />;
    }
    if (erMedmorDelAvSøknaden) {
        return <FormattedMessage id="LeggTilEllerEndrePeriodeForm.Medmor" />;
    }
    return <FormattedMessage id="LeggTilEllerEndrePeriodeForm.Far" />;
};

const getKvoteTypeLabel = (
    intl: IntlShape,
    forelder: 'MOR' | 'FAR_MEDMOR',
    erFarOgFar: boolean | undefined,
    navnPåForeldre: NavnPåForeldre,
    erMedmorDelAvSøknaden: boolean | undefined,
): string => {
    if (erFarOgFar) {
        return intl.formatMessage(
            { id: 'LeggTilEllerEndrePeriodeForm.KvoteType.ForeldreNavn' },
            { navn: getForelderVisningsnavnForFarOgFar(forelder, navnPåForeldre) },
        );
    }
    if (forelder === 'MOR') {
        return intl.formatMessage({ id: 'LeggTilEllerEndrePeriodeForm.KvoteTypeMor' });
    }
    return intl.formatMessage(
        { id: 'LeggTilEllerEndrePeriodeForm.KvoteTypeFarMedmor' },
        { erMedmor: erMedmorDelAvSøknaden },
    );
};

const getKvoteTypePåkrevdMelding = (
    intl: IntlShape,
    forelder: 'MOR' | 'FAR_MEDMOR',
    erFarOgFar: boolean | undefined,
    navnPåForeldre: NavnPåForeldre,
    erMedmorDelAvSøknaden: boolean | undefined,
): string => {
    if (erFarOgFar) {
        return intl.formatMessage(
            { id: 'LeggTilEllerEndrePeriodeForm.KvoteType.ForeldreNavn.Påkrevd' },
            { navn: getForelderVisningsnavnForFarOgFar(forelder, navnPåForeldre) },
        );
    }
    if (forelder === 'MOR') {
        return intl.formatMessage({ id: 'LeggTilEllerEndrePeriodeForm.KvoteTypeMor.Påkrevd' });
    }
    return intl.formatMessage(
        { id: 'LeggTilEllerEndrePeriodeForm.KvoteTypeFarMedmor.Påkrevd' },
        { erMedmor: erMedmorDelAvSøknaden },
    );
};

const getSkalKombinereLabel = (
    intl: IntlShape,
    forelder: 'MOR' | 'FAR_MEDMOR',
    erFarOgFar: boolean | undefined,
    navnPåForeldre: NavnPåForeldre,
    erMedmorDelAvSøknaden: boolean | undefined,
): string => {
    if (erFarOgFar) {
        return intl.formatMessage(
            { id: 'LeggTilEllerEndrePeriodeForm.SkalKombinere.ForeldreNavn' },
            { navn: getForelderVisningsnavnForFarOgFar(forelder, navnPåForeldre) },
        );
    }
    if (forelder === 'MOR') {
        return intl.formatMessage({ id: 'LeggTilEllerEndrePeriodeForm.SkalKombinere.Mor' });
    }
    return intl.formatMessage(
        { id: 'LeggTilEllerEndrePeriodeForm.SkalKombinere.FarMedmor' },
        { erMedmor: erMedmorDelAvSøknaden },
    );
};

const getSkalKombinerePåkrevdMelding = (
    intl: IntlShape,
    forelder: 'MOR' | 'FAR_MEDMOR',
    erFarOgFar: boolean | undefined,
    navnPåForeldre: NavnPåForeldre,
    erMedmorDelAvSøknaden: boolean | undefined,
): string => {
    if (erFarOgFar) {
        return intl.formatMessage(
            { id: 'LeggTilEllerEndrePeriodeForm.SkalKombinere.ForeldreNavn.Påkrevd' },
            { navn: getForelderVisningsnavnForFarOgFar(forelder, navnPåForeldre) },
        );
    }
    if (forelder === 'MOR') {
        return intl.formatMessage({ id: 'LeggTilEllerEndrePeriodeForm.SkalKombinere.Mor.Påkrevd' });
    }
    return intl.formatMessage(
        { id: 'LeggTilEllerEndrePeriodeForm.SkalKombinere.FarMedmor.Påkrevd' },
        { erMedmor: erMedmorDelAvSøknaden },
    );
};

/**
 * Navnet på forelderen hvis kvote overtas (den «andre» forelderen enn den som overtar).
 * Når MOR (Far 2) overtar, er det FAR_MEDMOR (Far 1) sin kvote (fedrekvote) som overtas –
 * så andreForelder er FAR_MEDMOR, og omvendt når FAR_MEDMOR overtar mors kvote (mødrekvote).
 */
const getAndreForelderNavnForFarOgFar = (forelder: 'MOR' | 'FAR_MEDMOR', navnPåForeldre: NavnPåForeldre): string =>
    getForelderVisningsnavnForFarOgFar(forelder === 'MOR' ? 'FAR_MEDMOR' : 'MOR', navnPåForeldre);

const getOverføringInfo1 = (
    intl: IntlShape,
    forelder: 'MOR' | 'FAR_MEDMOR',
    erFarOgFar: boolean | undefined,
    navnPåForeldre: NavnPåForeldre,
    erMedmorDelAvSøknaden: boolean | undefined,
): ReactNode => {
    if (erFarOgFar) {
        const navn = getAndreForelderNavnForFarOgFar(forelder, navnPåForeldre);
        return intl.formatMessage(
            { id: 'LeggTilEllerEndrePeriodeForm.Overføring.Info1.ForeldreNavn' },
            { navn, navnGenitiv: getNavnGenitivEierform(navn, intl.locale) },
        );
    }
    if (forelder === 'MOR') {
        return intl.formatMessage(
            { id: 'LeggTilEllerEndrePeriodeForm.Overføring.Info1.Mor' },
            { erMedmor: erMedmorDelAvSøknaden },
        );
    }
    return intl.formatMessage({ id: 'LeggTilEllerEndrePeriodeForm.Overføring.Info1.FarMedmor' });
};

const getOverføringsårsakLabel = (
    intl: IntlShape,
    forelder: 'MOR' | 'FAR_MEDMOR',
    erFarOgFar: boolean | undefined,
    navnPåForeldre: NavnPåForeldre,
    erMedmorDelAvSøknaden: boolean | undefined,
): ReactNode => {
    if (erFarOgFar) {
        const navn = getAndreForelderNavnForFarOgFar(forelder, navnPåForeldre);
        return intl.formatMessage(
            { id: 'LeggTilEllerEndrePeriodeForm.Overføringsårsak.ForeldreNavn' },
            { navnGenitiv: getNavnGenitivEierform(navn, intl.locale) },
        );
    }
    if (forelder === 'MOR') {
        return intl.formatMessage(
            { id: 'LeggTilEllerEndrePeriodeForm.Overføringsårsak.Mor' },
            { erMedmor: erMedmorDelAvSøknaden },
        );
    }
    return intl.formatMessage({ id: 'LeggTilEllerEndrePeriodeForm.Overføringsårsak.FarMedmor' });
};

const getOverføringsårsakInnlagt = (
    intl: IntlShape,
    forelder: 'MOR' | 'FAR_MEDMOR',
    erFarOgFar: boolean | undefined,
    navnPåForeldre: NavnPåForeldre,
    erMedmorDelAvSøknaden: boolean | undefined,
): ReactNode => {
    if (erFarOgFar) {
        return intl.formatMessage(
            { id: 'LeggTilEllerEndrePeriodeForm.Overføringsårsak.Innlagt.ForeldreNavn' },
            { navn: getAndreForelderNavnForFarOgFar(forelder, navnPåForeldre) },
        );
    }
    if (forelder === 'MOR') {
        return intl.formatMessage(
            { id: 'LeggTilEllerEndrePeriodeForm.Overføringsårsak.Innlagt.Mor' },
            { erMedmor: erMedmorDelAvSøknaden },
        );
    }
    return intl.formatMessage({ id: 'LeggTilEllerEndrePeriodeForm.Overføringsårsak.Innlagt.FarMedmor' });
};

const getOverføringsårsakForSyk = (
    intl: IntlShape,
    forelder: 'MOR' | 'FAR_MEDMOR',
    erFarOgFar: boolean | undefined,
    navnPåForeldre: NavnPåForeldre,
    erMedmorDelAvSøknaden: boolean | undefined,
): ReactNode => {
    if (erFarOgFar) {
        return intl.formatMessage(
            { id: 'LeggTilEllerEndrePeriodeForm.Overføringsårsak.ForSyk.ForeldreNavn' },
            { navn: getAndreForelderNavnForFarOgFar(forelder, navnPåForeldre) },
        );
    }
    if (forelder === 'MOR') {
        return intl.formatMessage(
            { id: 'LeggTilEllerEndrePeriodeForm.Overføringsårsak.ForSyk.Mor' },
            { erMedmor: erMedmorDelAvSøknaden },
        );
    }
    return intl.formatMessage({ id: 'LeggTilEllerEndrePeriodeForm.Overføringsårsak.ForSyk.FarMedmor' });
};

const getOverføringsårsakIkkeRett = (
    intl: IntlShape,
    forelder: 'MOR' | 'FAR_MEDMOR',
    erFarOgFar: boolean | undefined,
    navnPåForeldre: NavnPåForeldre,
    erMedmorDelAvSøknaden: boolean | undefined,
): ReactNode => {
    if (erFarOgFar) {
        return intl.formatMessage(
            { id: 'LeggTilEllerEndrePeriodeForm.Overføringsårsak.IkkeRett.ForeldreNavn' },
            { navn: getAndreForelderNavnForFarOgFar(forelder, navnPåForeldre) },
        );
    }
    if (forelder === 'MOR') {
        return intl.formatMessage(
            { id: 'LeggTilEllerEndrePeriodeForm.Overføringsårsak.IkkeRett.Mor' },
            { erMedmor: erMedmorDelAvSøknaden },
        );
    }
    return intl.formatMessage({ id: 'LeggTilEllerEndrePeriodeForm.Overføringsårsak.IkkeRett.FarMedmor' });
};

export type LeggTilEllerEndrePeriodeFormFormValues = {
    forelder?: BrukerRolleSak_fpoversikt | 'BEGGE';
    kontoTypeMor?: KontoTypeUttak;
    kontoTypeFarMedmor?: KontoTypeUttak;
    samtidigUttaksprosentMor?: string;
    samtidigUttaksprosentFarMedmor?: string;
    skalDuKombinereArbeidOgUttakMor?: boolean;
    skalDuKombinereArbeidOgUttakFarMedmor?: boolean;
    stillingsprosentMor?: string;
    stillingsprosentFarMedmor?: string;
    morsAktivitet?: MorsAktivitet;
    overføringsårsak?: UttakOverføringÅrsak_fpoversikt;
    hvorSkalDuJobbe?: string;
    ønskerFlerbarnsdager?: boolean;
};

export const finnUnikeArbeidsgivere = <T extends { arbeidsgiverId: string }>(arbeidsforhold: T[] | undefined): T[] =>
    (arbeidsforhold ?? []).filter(
        (a, index, alle) => alle.findIndex((b) => b.arbeidsgiverId === a.arbeidsgiverId) === index,
    );

interface Props {
    valgtePerioder: Array<{ fom: string; tom: string }>;
    resetFormValuesVedEndringAvForelder: (forelder: ForelderValg) => void;
}

export const LeggTilEllerEndrePeriodeFellesForm = ({ valgtePerioder, resetFormValuesVedEndringAvForelder }: Props) => {
    const intl = useIntl();

    const {
        foreldreInfo: { rettighetType, erMedmorDelAvSøknaden, søker, erFarOgFar, navnPåForeldre },
        aktiveArbeidsforhold,
    } = useUttaksplanData();

    const formMethods = useFormContext<LeggTilEllerEndrePeriodeFormFormValues>();
    // Gradering velges per arbeidsgiver, så flere arbeidsforhold hos samme arbeidsgiver skal gi ett valg.
    const unikeArbeidsgivere = finnUnikeArbeidsgivere(aktiveArbeidsforhold);

    const {
        forelder,
        kontoTypeMor,
        kontoTypeFarMedmor,
        skalDuKombinereArbeidOgUttakMor,
        samtidigUttaksprosentMor,
        samtidigUttaksprosentFarMedmor,
        stillingsprosentMor,
        stillingsprosentFarMedmor,
        skalDuKombinereArbeidOgUttakFarMedmor,
        ønskerFlerbarnsdager,
        morsAktivitet,
        overføringsårsak,
    } = formMethods.watch();

    const feltSynlighet = useFeltSynlighet(valgtePerioder, {
        forelder,
        kontoTypeMor,
        kontoTypeFarMedmor,
        ønskerFlerbarnsdager,
        samtidigUttaksprosentMor,
        stillingsprosentMor,
        overføringsårsak,
    });

    const forelderValgSynlighet = useForelderValgSynlighet(valgtePerioder, {
        forelder,
        ønskerFlerbarnsdager,
    });

    const skjemaKontekstuelleAlerts = useSkjemaKontekstuelleAlerts(valgtePerioder, morsAktivitet);

    const erBareFarHarRett = søker === 'FAR_MEDMOR' && rettighetType === 'BARE_SØKER_RETT';

    // Når bare én forelder kan ha foreldrepenger for den valgte perioden, skjuler
    // vi forelder-spørsmålet (se VIS_FORELDER_VALG) og setter verdien bak panseret.
    // Da slipper brukeren å svare på et spørsmål med kun ett gyldig alternativ.
    const { visForelderValg, enesteMuligeForelder } = forelderValgSynlighet;

    useEffect(() => {
        if (forelder === undefined && enesteMuligeForelder !== undefined) {
            formMethods.setValue('forelder', enesteMuligeForelder, { shouldDirty: false });
        }
    }, [forelder, enesteMuligeForelder, formMethods]);

    // Aktivitetskravet kan slutte å gjelde uten at kontotypen endres, f.eks. når tidsperioden flyttes
    // til før fødsel. Da er feltet skjult, men svaret ligger igjen i form-state og lagres på perioden.
    const visAktivitetskravFelt = feltSynlighet.visAktivitetskravFelt;
    useEffect(() => {
        if (!visAktivitetskravFelt && formMethods.getValues('morsAktivitet') !== undefined) {
            formMethods.setValue('morsAktivitet', undefined, { shouldDirty: true });
        }
    }, [visAktivitetskravFelt, formMethods]);

    const blokkerendeAlert = useBlokkerendeAlert({
        valgtePerioder,
        erMorGyldigForelder: forelderValgSynlighet.erMorGyldigForelder,
        erFarMedmorGyldigForelder: forelderValgSynlighet.erFarMedmorGyldigForelder,
    });

    if (blokkerendeAlert) {
        return <Alert variant={blokkerendeAlert.variant}>{blokkerendeAlert.melding}</Alert>;
    }

    const resetStillingsprosentMor = () => {
        if ((forelder === 'MOR' || forelder === 'BEGGE') && skalDuKombinereArbeidOgUttakMor === false) {
            formMethods.resetField('stillingsprosentMor', undefined);
        }
    };

    const resetStillingsprosentFarMedmor = () => {
        if (forelder !== 'MOR' && skalDuKombinereArbeidOgUttakFarMedmor === false) {
            formMethods.resetField('stillingsprosentFarMedmor', undefined);
        }
    };

    const resetAktivitetskrav = () => {
        if (forelder !== 'MOR' && ønskerFlerbarnsdager) {
            formMethods.resetField('morsAktivitet', undefined);
        }
    };

    const nullstillGraderingFelterForMor = () => {
        formMethods.resetField('skalDuKombinereArbeidOgUttakMor', { defaultValue: undefined });
        formMethods.resetField('stillingsprosentMor', { defaultValue: undefined });
        if (søker === 'MOR') {
            formMethods.resetField('hvorSkalDuJobbe', { defaultValue: undefined });
        }
    };

    const nullstillGraderingFelterForFarMedmor = () => {
        formMethods.resetField('skalDuKombinereArbeidOgUttakFarMedmor', { defaultValue: undefined });
        formMethods.resetField('stillingsprosentFarMedmor', { defaultValue: undefined });
        if (søker === 'FAR_MEDMOR') {
            formMethods.resetField('hvorSkalDuJobbe', { defaultValue: undefined });
        }
    };

    const resetGraderingFelterForMor = (nyKontoType: KontoTypeUttak | undefined) => {
        if (nyKontoType === 'FEDREKVOTE') {
            nullstillGraderingFelterForMor();
        }
    };

    const resetGraderingFelterForFarMedmor = (nyKontoType: KontoTypeUttak | undefined) => {
        if (nyKontoType === 'MØDREKVOTE') {
            nullstillGraderingFelterForFarMedmor();
        }

        // Nullstill aktivitetskravsvaret (morsAktivitet) når kontotypen endres. Uten dette
        // henger et svar gitt for en tidligere kontotype (typisk fellesperiode eller
        // foreldrepenger der bare far har rett) igjen i form-state og blir lagret på den nye
        // kontotypen — f.eks. fedrekvote, som normalt ikke skal ha aktivitetskrav. Feltet
        // vises og kreves på nytt dersom den nye kontotypen faktisk har aktivitetskrav (f.eks.
        // fedrekvote i de første seks ukene etter fødsel).
        formMethods.resetField('morsAktivitet', { defaultValue: undefined });
    };

    // Gradering ved overføring er bare tillatt når den andre forelderen er syk eller innlagt.
    const resetGraderingFelterVedEndretOverføringsårsakMor = (nyÅrsak: UttakOverføringÅrsak_fpoversikt | undefined) => {
        if (!kanOverføringKombineresMedGradering(nyÅrsak)) {
            nullstillGraderingFelterForMor();
        }
    };

    const resetGraderingFelterVedEndretOverføringsårsakFarMedmor = (
        nyÅrsak: UttakOverføringÅrsak_fpoversikt | undefined,
    ) => {
        if (!kanOverføringKombineresMedGradering(nyÅrsak)) {
            nullstillGraderingFelterForFarMedmor();
        }
    };

    return (
        <>
            {visForelderValg && (
                <RhfRadioGroup
                    name="forelder"
                    control={formMethods.control}
                    validate={[isRequired(intl.formatMessage({ id: 'LeggTilEllerEndrePeriodeForm.Forelder.Påkrevd' }))]}
                    label={intl.formatMessage({ id: 'LeggTilEllerEndrePeriodeForm.Forelder.HvemGjelder' })}
                    onChange={resetFormValuesVedEndringAvForelder}
                >
                    {
                        [
                            forelderValgSynlighet.visMorRadio && (
                                <Radio key="mor" value="MOR">
                                    {getForelderRadioLabel('MOR', erFarOgFar, erMedmorDelAvSøknaden, navnPåForeldre)}
                                </Radio>
                            ),
                            forelderValgSynlighet.visFarMedmorRadio && (
                                <Radio key="far" value="FAR_MEDMOR">
                                    {getForelderRadioLabel(
                                        'FAR_MEDMOR',
                                        erFarOgFar,
                                        erMedmorDelAvSøknaden,
                                        navnPåForeldre,
                                    )}
                                </Radio>
                            ),
                            forelderValgSynlighet.visBeggeRadio && (
                                <Radio key="begge" value="BEGGE">
                                    <FormattedMessage id="LeggTilEllerEndrePeriodeForm.Begge" />
                                </Radio>
                            ),
                        ].filter(Boolean) as React.ReactElement[]
                    }
                </RhfRadioGroup>
            )}

            {feltSynlighet.visFlerbarnsdager && (
                <RhfRadioGroup
                    name="ønskerFlerbarnsdager"
                    control={formMethods.control}
                    validate={[
                        isRequired(
                            intl.formatMessage({ id: 'LeggTilEllerEndrePeriodeForm.ØnskerFlerbarnsdager.Påkrevd' }),
                        ),
                    ]}
                    label={intl.formatMessage({ id: 'LeggTilEllerEndrePeriodeForm.ØnskerFlerbarnsdager' })}
                    onChange={resetAktivitetskrav}
                >
                    <Radio value={true}>
                        <FormattedMessage id="LeggTilEllerEndrePeriodeForm.Ja" />
                    </Radio>
                    <Radio value={false}>
                        <FormattedMessage id="LeggTilEllerEndrePeriodeForm.Nei" />
                    </Radio>
                </RhfRadioGroup>
            )}

            {forelder !== undefined && (visForelderValg || feltSynlighet.visFlerbarnsdager) && (
                <hr className="text-ax-border-neutral-subtle" />
            )}

            {forelderValgSynlighet.visKontoMorRadiogruppe && (
                <RhfRadioGroup
                    name="kontoTypeMor"
                    control={formMethods.control}
                    validate={[
                        isRequired(
                            getKvoteTypePåkrevdMelding(intl, 'MOR', erFarOgFar, navnPåForeldre, erMedmorDelAvSøknaden),
                        ),
                    ]}
                    label={getKvoteTypeLabel(intl, 'MOR', erFarOgFar, navnPåForeldre, erMedmorDelAvSøknaden)}
                    onChange={resetGraderingFelterForMor}
                >
                    {forelderValgSynlighet.gyldigeStønadskontoerForMor.map((konto) => {
                        return (
                            <Radio
                                key={konto}
                                value={konto}
                                disabled={!!kontoTypeMor && forelderValgSynlighet.erMorLåst}
                            >
                                {getStønadskvoteNavnSimple(
                                    intl,
                                    konto,
                                    erMedmorDelAvSøknaden,
                                    undefined,
                                    erFarOgFar ? navnPåForeldre : undefined,
                                )}
                            </Radio>
                        );
                    })}
                </RhfRadioGroup>
            )}
            {forelderValgSynlighet.visKontoFarMedmorRadiogruppe && (
                <RhfRadioGroup
                    name="kontoTypeFarMedmor"
                    control={formMethods.control}
                    validate={[
                        isRequired(
                            getKvoteTypePåkrevdMelding(
                                intl,
                                'FAR_MEDMOR',
                                erFarOgFar,
                                navnPåForeldre,
                                erMedmorDelAvSøknaden,
                            ),
                        ),
                    ]}
                    label={getKvoteTypeLabel(intl, 'FAR_MEDMOR', erFarOgFar, navnPåForeldre, erMedmorDelAvSøknaden)}
                    onChange={resetGraderingFelterForFarMedmor}
                >
                    {forelderValgSynlighet.gyldigeStønadskontoerForFarMedmor.map((konto) => {
                        return (
                            <Radio
                                key={konto}
                                value={konto}
                                disabled={!!kontoTypeFarMedmor && forelderValgSynlighet.erFarMedmorLåst}
                            >
                                {getStønadskvoteNavnSimple(
                                    intl,
                                    konto,
                                    erMedmorDelAvSøknaden,
                                    erBareFarHarRett,
                                    erFarOgFar ? navnPåForeldre : undefined,
                                )}
                            </Radio>
                        );
                    })}
                </RhfRadioGroup>
            )}

            {feltSynlighet.visInfoFedrekvoteRundtFødsel && (
                <InlineMessage status="info">
                    <BodyShort>
                        <FormattedMessage id="LeggTilEllerEndrePeriodeForm.Infotekst.FedrekvoteRundtFødsel" />
                    </BodyShort>
                </InlineMessage>
            )}

            {feltSynlighet.visMorOverføring && (
                <VStack gap="space-16">
                    <hr className="text-ax-border-neutral-subtle" />
                    <InlineMessage status="info">
                        <VStack gap="space-8">
                            <BodyShort>
                                {getOverføringInfo1(intl, 'MOR', erFarOgFar, navnPåForeldre, erMedmorDelAvSøknaden)}
                            </BodyShort>
                            <BodyShort>
                                <FormattedMessage
                                    id="LeggTilEllerEndrePeriodeForm.Overføring.Info2.Mor"
                                    values={{ erMedmor: erMedmorDelAvSøknaden }}
                                />
                            </BodyShort>
                        </VStack>
                    </InlineMessage>
                    <RhfRadioGroup
                        name="overføringsårsak"
                        control={formMethods.control}
                        validate={[
                            isRequired(
                                intl.formatMessage({
                                    id: 'LeggTilEllerEndrePeriodeForm.Overføringsårsak.Påkrevd',
                                }),
                            ),
                        ]}
                        label={getOverføringsårsakLabel(intl, 'MOR', erFarOgFar, navnPåForeldre, erMedmorDelAvSøknaden)}
                        onChange={resetGraderingFelterVedEndretOverføringsårsakMor}
                    >
                        <Radio value="INSTITUSJONSOPPHOLD_ANNEN_FORELDER">
                            {getOverføringsårsakInnlagt(intl, 'MOR', erFarOgFar, navnPåForeldre, erMedmorDelAvSøknaden)}
                        </Radio>
                        <Radio value="SYKDOM_ANNEN_FORELDER">
                            {getOverføringsårsakForSyk(intl, 'MOR', erFarOgFar, navnPåForeldre, erMedmorDelAvSøknaden)}
                        </Radio>
                        <Radio value="ALENEOMSORG">
                            <FormattedMessage
                                id="LeggTilEllerEndrePeriodeForm.Overføringsårsak.Aleneomsorg.Mor"
                                values={{ erMedmor: erMedmorDelAvSøknaden }}
                            />
                        </Radio>
                        <Radio value="IKKE_RETT_ANNEN_FORELDER">
                            {getOverføringsårsakIkkeRett(
                                intl,
                                'MOR',
                                erFarOgFar,
                                navnPåForeldre,
                                erMedmorDelAvSøknaden,
                            )}
                        </Radio>
                    </RhfRadioGroup>
                </VStack>
            )}

            {feltSynlighet.visFarMedmorOverføring && (
                <VStack gap="space-16">
                    <hr className="text-ax-border-neutral-subtle" />
                    <InlineMessage status="info">
                        <VStack gap="space-8">
                            <VStack gap="space-8">
                                <BodyShort>
                                    {getOverføringInfo1(
                                        intl,
                                        'FAR_MEDMOR',
                                        erFarOgFar,
                                        navnPåForeldre,
                                        erMedmorDelAvSøknaden,
                                    )}
                                </BodyShort>
                                <BodyShort>
                                    <FormattedMessage id="LeggTilEllerEndrePeriodeForm.Overføring.Info2.FarMedmor" />
                                </BodyShort>
                            </VStack>
                        </VStack>
                    </InlineMessage>
                    <RhfRadioGroup
                        name="overføringsårsak"
                        control={formMethods.control}
                        validate={[
                            isRequired(
                                intl.formatMessage({
                                    id: 'LeggTilEllerEndrePeriodeForm.Overføringsårsak.Påkrevd',
                                }),
                            ),
                        ]}
                        label={getOverføringsårsakLabel(
                            intl,
                            'FAR_MEDMOR',
                            erFarOgFar,
                            navnPåForeldre,
                            erMedmorDelAvSøknaden,
                        )}
                        onChange={resetGraderingFelterVedEndretOverføringsårsakFarMedmor}
                    >
                        <Radio value="INSTITUSJONSOPPHOLD_ANNEN_FORELDER">
                            {getOverføringsårsakInnlagt(
                                intl,
                                'FAR_MEDMOR',
                                erFarOgFar,
                                navnPåForeldre,
                                erMedmorDelAvSøknaden,
                            )}
                        </Radio>
                        <Radio value="SYKDOM_ANNEN_FORELDER">
                            {getOverføringsårsakForSyk(
                                intl,
                                'FAR_MEDMOR',
                                erFarOgFar,
                                navnPåForeldre,
                                erMedmorDelAvSøknaden,
                            )}
                        </Radio>
                        <Radio value="ALENEOMSORG">
                            <FormattedMessage
                                id="LeggTilEllerEndrePeriodeForm.Overføringsårsak.Aleneomsorg.FarMedmor"
                                values={{ erMedmor: erMedmorDelAvSøknaden }}
                            />
                        </Radio>
                        <Radio value="IKKE_RETT_ANNEN_FORELDER">
                            {getOverføringsårsakIkkeRett(
                                intl,
                                'FAR_MEDMOR',
                                erFarOgFar,
                                navnPåForeldre,
                                erMedmorDelAvSøknaden,
                            )}
                        </Radio>
                    </RhfRadioGroup>
                </VStack>
            )}

            {feltSynlighet.visAktivitetskravFelt && (
                <>
                    <hr className="text-ax-border-neutral-subtle" />
                    <RhfSelect
                        name="morsAktivitet"
                        label={intl.formatMessage({ id: 'AktivitetskravSpørsmål.Label' })}
                        control={formMethods.control}
                        validate={[isRequired(intl.formatMessage({ id: 'AktivitetskravSpørsmål.Påkrevd' }))]}
                        description={intl.formatMessage(
                            { id: 'AktivitetskravSpørsmål.Description' },
                            { erFarEllerMedmor: søker === 'FAR_MEDMOR', erMedmor: erMedmorDelAvSøknaden },
                        )}
                    >
                        {getAktivitetskravOptions(
                            feltSynlighet.visMorsAktivitetskravVedSamtidigUttak,
                            feltSynlighet.erValgtPeriodeInnenforFørsteSeksUkerEtterFødsel,
                        ).map((value) => {
                            return (
                                <option key={value} value={value}>
                                    {getAktivitetskravTekst(value, intl)}
                                </option>
                            );
                        })}
                    </RhfSelect>
                    {skjemaKontekstuelleAlerts.aktivitetskravDokumentasjon && (
                        <Alert variant={skjemaKontekstuelleAlerts.aktivitetskravDokumentasjon.variant}>
                            {skjemaKontekstuelleAlerts.aktivitetskravDokumentasjon.melding}
                        </Alert>
                    )}
                </>
            )}
            {forelder === 'BEGGE' && (
                <>
                    <hr className="text-ax-border-neutral-subtle" />
                    <RhfNumericField
                        control={formMethods.control}
                        className="max-w-xs"
                        label={<FormattedMessage id="LeggTilEllerEndrePeriodeForm.SamtidigUttaksprosentMor" />}
                        name="samtidigUttaksprosentMor"
                        validate={[valideringSamtidigUttak(intl, stillingsprosentMor)]}
                        maxLength={5}
                        inputMode="decimal"
                    />
                    <RhfNumericField
                        control={formMethods.control}
                        className="max-w-xs"
                        label={
                            <FormattedMessage
                                id="LeggTilEllerEndrePeriodeForm.SamtidigUttaksprosentFarMedmor"
                                values={{ erMedmor: erMedmorDelAvSøknaden }}
                            />
                        }
                        name="samtidigUttaksprosentFarMedmor"
                        validate={[valideringSamtidigUttak(intl, stillingsprosentFarMedmor)]}
                        maxLength={5}
                        inputMode="decimal"
                    />
                </>
            )}
            {feltSynlighet.visKombinereArbeidOgUttakMor && (
                <>
                    <hr className="text-ax-border-neutral-subtle" />
                    <VStack gap="space-16">
                        <RhfRadioGroup
                            name="skalDuKombinereArbeidOgUttakMor"
                            control={formMethods.control}
                            label={getSkalKombinereLabel(
                                intl,
                                'MOR',
                                erFarOgFar,
                                navnPåForeldre,
                                erMedmorDelAvSøknaden,
                            )}
                            validate={[
                                isRequired(
                                    getSkalKombinerePåkrevdMelding(
                                        intl,
                                        'MOR',
                                        erFarOgFar,
                                        navnPåForeldre,
                                        erMedmorDelAvSøknaden,
                                    ),
                                ),
                            ]}
                            onChange={resetStillingsprosentMor}
                        >
                            <Radio value={true}>
                                <FormattedMessage id="LeggTilEllerEndrePeriodeForm.Ja" />
                            </Radio>
                            <Radio value={false}>
                                <FormattedMessage id="LeggTilEllerEndrePeriodeForm.Nei" />
                            </Radio>
                        </RhfRadioGroup>
                        {skalDuKombinereArbeidOgUttakMor && (
                            <>
                                {skjemaKontekstuelleAlerts.graderingDagerReduseres && (
                                    <Alert variant={skjemaKontekstuelleAlerts.graderingDagerReduseres.variant}>
                                        {skjemaKontekstuelleAlerts.graderingDagerReduseres.melding}
                                    </Alert>
                                )}
                                <RhfNumericField
                                    name="stillingsprosentMor"
                                    control={formMethods.control}
                                    className="max-w-xs"
                                    label={intl.formatMessage({
                                        id: 'LeggTilEllerEndrePeriodeForm.Stillingsprosent.Mor',
                                    })}
                                    validate={[prosentValideringGradering(intl, samtidigUttaksprosentMor)]}
                                    maxLength={5}
                                    inputMode="decimal"
                                />
                                {aktiveArbeidsforhold !== undefined && søker === 'MOR' && (
                                    <RhfRadioGroup
                                        name="hvorSkalDuJobbe"
                                        control={formMethods.control}
                                        label={intl.formatMessage({
                                            id: 'LeggTilEllerEndrePeriodeForm.HvorSkalDuJobbe',
                                        })}
                                        validate={[
                                            isRequired(
                                                intl.formatMessage({
                                                    id: 'LeggTilEllerEndrePeriodeForm.HvorSkalDuJobbe.Påkrevd',
                                                }),
                                            ),
                                        ]}
                                    >
                                        <>
                                            {unikeArbeidsgivere.map((a) => (
                                                <Radio key={a.arbeidsgiverId} value={a.arbeidsgiverId}>
                                                    {a.arbeidsgiverNavn}
                                                </Radio>
                                            ))}
                                        </>
                                        <Radio value={SELVSTENDIG_NÆRINGSDRIVENDE}>
                                            <FormattedMessage id="LeggTilEllerEndrePeriodeForm.Selvstendig" />
                                        </Radio>
                                        <Radio value={FRILANS}>
                                            <FormattedMessage id="LeggTilEllerEndrePeriodeForm.Frilans" />
                                        </Radio>
                                    </RhfRadioGroup>
                                )}
                            </>
                        )}
                    </VStack>
                </>
            )}
            {feltSynlighet.visKombinereArbeidOgUttakFarMedmor && (
                <>
                    <hr className="text-ax-border-neutral-subtle" />
                    <VStack gap="space-16">
                        <RhfRadioGroup
                            name="skalDuKombinereArbeidOgUttakFarMedmor"
                            control={formMethods.control}
                            label={getSkalKombinereLabel(
                                intl,
                                'FAR_MEDMOR',
                                erFarOgFar,
                                navnPåForeldre,
                                erMedmorDelAvSøknaden,
                            )}
                            validate={[
                                isRequired(
                                    getSkalKombinerePåkrevdMelding(
                                        intl,
                                        'FAR_MEDMOR',
                                        erFarOgFar,
                                        navnPåForeldre,
                                        erMedmorDelAvSøknaden,
                                    ),
                                ),
                            ]}
                            onChange={resetStillingsprosentFarMedmor}
                        >
                            <Radio value={true}>
                                <FormattedMessage id="LeggTilEllerEndrePeriodeForm.Ja" />
                            </Radio>
                            <Radio value={false}>
                                <FormattedMessage id="LeggTilEllerEndrePeriodeForm.Nei" />
                            </Radio>
                        </RhfRadioGroup>
                        {skalDuKombinereArbeidOgUttakFarMedmor && (
                            <>
                                <RhfNumericField
                                    name="stillingsprosentFarMedmor"
                                    control={formMethods.control}
                                    className="max-w-xs"
                                    label={intl.formatMessage(
                                        {
                                            id: 'LeggTilEllerEndrePeriodeForm.Stillingsprosent.FarMedmor',
                                        },
                                        { erMedmor: erMedmorDelAvSøknaden },
                                    )}
                                    validate={[prosentValideringGradering(intl, samtidigUttaksprosentFarMedmor)]}
                                    maxLength={5}
                                    inputMode="decimal"
                                />

                                {aktiveArbeidsforhold !== undefined && søker === 'FAR_MEDMOR' && (
                                    <RhfRadioGroup
                                        name="hvorSkalDuJobbe"
                                        control={formMethods.control}
                                        label={intl.formatMessage({
                                            id: 'LeggTilEllerEndrePeriodeForm.HvorSkalDuJobbe',
                                        })}
                                        validate={[
                                            isRequired(
                                                intl.formatMessage({
                                                    id: 'LeggTilEllerEndrePeriodeForm.HvorSkalDuJobbe.Påkrevd',
                                                }),
                                            ),
                                        ]}
                                    >
                                        <>
                                            {unikeArbeidsgivere.map((a) => (
                                                <Radio key={a.arbeidsgiverId} value={a.arbeidsgiverId}>
                                                    {a.arbeidsgiverNavn}
                                                </Radio>
                                            ))}
                                        </>
                                        <Radio value={SELVSTENDIG_NÆRINGSDRIVENDE}>
                                            <FormattedMessage id="LeggTilEllerEndrePeriodeForm.Selvstendig" />
                                        </Radio>
                                        <Radio value={FRILANS}>
                                            <FormattedMessage id="LeggTilEllerEndrePeriodeForm.Frilans" />
                                        </Radio>
                                    </RhfRadioGroup>
                                )}
                            </>
                        )}
                    </VStack>
                </>
            )}
        </>
    );
};

/**
 * Byggjer éin sammanslått {@link UttakPeriodeDto} frå skjemaverdiane – ikkje éin rad per
 * forelder slik det var i den gamle flate modellen. Kva part («søker»/«annenPart») kvar
 * forelder sine felt hamnar på, er styrt av kven som er innlogga søkjar (parameteren `søker`):
 * MOR-felta hamnar på `.søker` når søkjar er mor, elles på `.annenPart`, og tilsvarande motsett
 * for FAR_MEDMOR-felta.
 */
export const mapFraFormValuesTilPeriodeDto = (
    values: LeggTilEllerEndrePeriodeFormFormValues,
    periode: { fom: string; tom: string },
    søker: BrukerRolleSak_fpoversikt,
    kanVelgeArbeidsgiver: boolean,
): UttakPeriodeDto[] => {
    if (!values.forelder) {
        return [];
    }

    let mor: UttakDto | undefined;
    let farMedmor: UttakDto | undefined;

    if (values.forelder === 'MOR' || values.forelder === 'BEGGE') {
        mor = mapMorsUttakFraFormValues(values, søker, kanVelgeArbeidsgiver);
    }
    if (values.forelder === 'FAR_MEDMOR' || values.forelder === 'BEGGE') {
        farMedmor = mapFarMedmorsUttakFraFormValues(values, søker, kanVelgeArbeidsgiver);
    }

    return [
        {
            fom: periode.fom,
            tom: periode.tom,
            søker: søker === 'MOR' ? mor : farMedmor,
            annenPart: søker === 'MOR' ? farMedmor : mor,
        },
    ];
};

const mapMorsUttakFraFormValues = (
    values: LeggTilEllerEndrePeriodeFormFormValues,
    søker: BrukerRolleSak_fpoversikt,
    kanVelgeArbeidsgiver: boolean,
): UttakDto => {
    const erOverføringMor = values.kontoTypeMor === 'FEDREKVOTE';
    const kanGraderes = !erOverføringMor || kanOverføringKombineresMedGradering(values.overføringsårsak);
    return {
        forelder: 'MOR',
        kontoType: values.kontoTypeMor === 'AKTIVITETSFRI_KVOTE' ? 'FORELDREPENGER' : values.kontoTypeMor,
        morsAktivitet: values.morsAktivitet || undefined,
        gradering:
            kanGraderes && values.skalDuKombinereArbeidOgUttakMor
                ? getGradering(
                      søker === 'MOR',
                      values.stillingsprosentMor,
                      values.hvorSkalDuJobbe,
                      kanVelgeArbeidsgiver,
                  )
                : undefined,
        samtidigUttak: values.forelder === 'BEGGE' ? getFloatFromString(values.samtidigUttaksprosentMor) : undefined,
        overføringÅrsak: erOverføringMor ? values.overføringsårsak : undefined,
        flerbarnsdager: values.ønskerFlerbarnsdager ?? false,
    };
};

const mapFarMedmorsUttakFraFormValues = (
    values: LeggTilEllerEndrePeriodeFormFormValues,
    søker: BrukerRolleSak_fpoversikt,
    kanVelgeArbeidsgiver: boolean,
): UttakDto => {
    const erOverføringFarMedmor = values.kontoTypeFarMedmor === 'MØDREKVOTE';
    const kanGraderes = !erOverføringFarMedmor || kanOverføringKombineresMedGradering(values.overføringsårsak);
    return {
        forelder: 'FAR_MEDMOR',
        kontoType: values.kontoTypeFarMedmor === 'AKTIVITETSFRI_KVOTE' ? 'FORELDREPENGER' : values.kontoTypeFarMedmor,
        morsAktivitet:
            values.kontoTypeFarMedmor === 'AKTIVITETSFRI_KVOTE' ? 'IKKE_OPPGITT' : values.morsAktivitet || undefined,
        gradering:
            kanGraderes && values.skalDuKombinereArbeidOgUttakFarMedmor
                ? getGradering(
                      søker === 'FAR_MEDMOR',
                      values.stillingsprosentFarMedmor,
                      values.hvorSkalDuJobbe,
                      kanVelgeArbeidsgiver,
                  )
                : undefined,
        samtidigUttak:
            values.forelder === 'BEGGE' ? getFloatFromString(values.samtidigUttaksprosentFarMedmor) : undefined,
        overføringÅrsak: erOverføringFarMedmor ? values.overføringsårsak : undefined,
        flerbarnsdager: values.ønskerFlerbarnsdager ?? false,
    };
};

export const beholdLåstAnnenPartsSamtidigeUttak = (
    nyePerioder: UttakPeriodeDto[],
    uttaksplanperioder: UttakPeriodeDto[],
    erPeriodeneTilAnnenPartLåst: boolean,
): UttakPeriodeDto[] => {
    if (!erPeriodeneTilAnnenPartLåst) {
        return nyePerioder;
    }

    return nyePerioder.map((nyPeriode) => {
        const dekkende = finnPerioderSomDekker(uttaksplanperioder, nyPeriode);
        const annenPart = dekkende.length === 1 ? dekkende[0]?.annenPart : undefined;
        if (!annenPart?.samtidigUttak || !nyPeriode.søker?.samtidigUttak) {
            return nyPeriode;
        }
        return { ...nyPeriode, annenPart };
    });
};

const finnPerioderSomDekker = (uttaksplanperioder: UttakPeriodeDto[], valgtPeriode: { fom: string; tom: string }) =>
    uttaksplanperioder.filter(
        (periode) =>
            dayjs(valgtPeriode.fom).isSameOrAfter(dayjs(periode.fom), 'day') &&
            dayjs(valgtPeriode.tom).isSameOrBefore(dayjs(periode.tom), 'day'),
    );

export const lagDefaultValuesForValgtePerioder = (
    uttaksplanperioder: UttakPeriodeDto[],
    valgtePerioder: Array<{ fom: string; tom: string }>,
    søker: BrukerRolleSak_fpoversikt,
    erPeriodeneTilAnnenPartLåst: boolean,
): LeggTilEllerEndrePeriodeFormFormValues | undefined => {
    const førsteValgte = notEmpty(valgtePerioder[0]);
    const defaultValues = lagDefaultValuesLeggTilEllerEndrePeriodeFellesForm(
        uttaksplanperioder,
        førsteValgte,
        søker,
        erPeriodeneTilAnnenPartLåst,
    );

    // Skjemaverdiene lagres på alle valgte intervaller. Er annen parts del låst, må alle intervallene
    // ligge i samme periode, ellers blir annen parts uttak i de andre intervallene overskrevet.
    if (erPeriodeneTilAnnenPartLåst && defaultValues?.forelder === 'BEGGE') {
        const førstePeriode = finnPerioderSomDekker(uttaksplanperioder, førsteValgte)[0];
        const alleISammePeriode = valgtePerioder.every((vp) => {
            const dekkende = finnPerioderSomDekker(uttaksplanperioder, vp);
            return dekkende.length === 1 && dekkende[0] === førstePeriode;
        });
        return alleISammePeriode ? defaultValues : undefined;
    }

    return defaultValues;
};

export const lagDefaultValuesLeggTilEllerEndrePeriodeFellesForm = (
    uttaksplanperioder: UttakPeriodeDto[],
    valgtPeriode: { fom: string; tom: string },
    søker: BrukerRolleSak_fpoversikt,
    erPeriodeneTilAnnenPartLåst: boolean,
): LeggTilEllerEndrePeriodeFormFormValues | undefined => {
    const eksisterendePerioder = finnPerioderSomDekker(uttaksplanperioder, valgtPeriode);

    // Skjemaet handterer kun éin sammanslått periode om gongen (éin PeriodeDto, ev. med
    // uttak for både søkjar og annan part ved samtidig uttak) – fleire tidsintervall samtidig
    // (t.d. periode som overlappar med to naboperiodar) er ikkje eit understøtta case her.
    if (eksisterendePerioder.length !== 1) {
        return undefined;
    }

    const periode = notEmpty(eksisterendePerioder[0]);

    if (erPeriodeneTilAnnenPartLåst && !!periode.annenPart) {
        if (!periode.annenPart.samtidigUttak) {
            return undefined;
        }
        const defaultValues = lagDefaultValuesLeggTilEllerEndrePeriodeFellesForm(
            uttaksplanperioder,
            valgtPeriode,
            søker,
            false,
        );
        return defaultValues ? { ...defaultValues, forelder: 'BEGGE' } : undefined;
    }

    const hovedUttak = periode.søker ?? periode.annenPart;
    if (periode.annenPartEøs || !hovedUttak) {
        return undefined;
    }
    const andreUttak = periode.søker ? periode.annenPart : undefined;

    const morsUttak = hovedUttak.forelder === 'MOR' ? hovedUttak : andreUttak;
    const farMedmorUttak = hovedUttak.forelder === 'FAR_MEDMOR' ? hovedUttak : andreUttak;

    if (morsUttak?.utsettelseÅrsak === 'FERIE' || farMedmorUttak?.utsettelseÅrsak === 'FERIE') {
        return undefined;
    }

    if (morsUttak && farMedmorUttak) {
        if (!erSamtidigUttakMedSøker(periode)) {
            return undefined;
        }

        const søkersUttak = søker === 'MOR' ? morsUttak : farMedmorUttak;

        return {
            forelder: 'BEGGE',
            kontoTypeMor:
                morsUttak.kontoType === 'FORELDREPENGER' && morsUttak.morsAktivitet === 'IKKE_OPPGITT'
                    ? 'AKTIVITETSFRI_KVOTE'
                    : morsUttak.kontoType,
            kontoTypeFarMedmor:
                farMedmorUttak.kontoType === 'FORELDREPENGER' && farMedmorUttak.morsAktivitet === 'IKKE_OPPGITT'
                    ? 'AKTIVITETSFRI_KVOTE'
                    : farMedmorUttak.kontoType,
            samtidigUttaksprosentMor: morsUttak.samtidigUttak?.toString(),
            samtidigUttaksprosentFarMedmor: farMedmorUttak.samtidigUttak?.toString(),
            skalDuKombinereArbeidOgUttakMor: !!morsUttak.gradering,
            skalDuKombinereArbeidOgUttakFarMedmor: !!farMedmorUttak.gradering,
            stillingsprosentMor: morsUttak.gradering?.arbeidstidprosent.toString(),
            stillingsprosentFarMedmor: farMedmorUttak.gradering?.arbeidstidprosent.toString(),
            morsAktivitet: farMedmorUttak.morsAktivitet ?? morsUttak.morsAktivitet,
            hvorSkalDuJobbe:
                søkersUttak.gradering?.aktivitet?.arbeidsgiver?.id ?? søkersUttak.gradering?.aktivitet?.type,
            ønskerFlerbarnsdager: morsUttak.flerbarnsdager || farMedmorUttak.flerbarnsdager,
        };
    }

    const eneUttak = hovedUttak;

    if (eneUttak.forelder === 'FAR_MEDMOR') {
        return {
            forelder: 'FAR_MEDMOR',
            kontoTypeFarMedmor:
                eneUttak.kontoType === 'FORELDREPENGER' && eneUttak.morsAktivitet === 'IKKE_OPPGITT'
                    ? 'AKTIVITETSFRI_KVOTE'
                    : eneUttak.kontoType,
            skalDuKombinereArbeidOgUttakFarMedmor: !!eneUttak.gradering,
            samtidigUttaksprosentFarMedmor: eneUttak.samtidigUttak?.toString(),
            stillingsprosentFarMedmor: eneUttak.gradering?.arbeidstidprosent.toString(),
            hvorSkalDuJobbe: eneUttak.gradering?.aktivitet?.arbeidsgiver?.id ?? eneUttak.gradering?.aktivitet?.type,
            morsAktivitet: eneUttak.morsAktivitet,
            overføringsårsak: eneUttak.overføringÅrsak,
            ønskerFlerbarnsdager: eneUttak.flerbarnsdager,
        };
    }

    return {
        forelder: 'MOR',
        kontoTypeMor: eneUttak.kontoType,
        samtidigUttaksprosentMor: eneUttak.samtidigUttak?.toString(),
        skalDuKombinereArbeidOgUttakMor: !!eneUttak.gradering,
        stillingsprosentMor: eneUttak.gradering?.arbeidstidprosent.toString(),
        hvorSkalDuJobbe: eneUttak.gradering?.aktivitet?.arbeidsgiver?.id ?? eneUttak.gradering?.aktivitet?.type,
        overføringsårsak: eneUttak.overføringÅrsak,
        ønskerFlerbarnsdager: eneUttak.flerbarnsdager,
    };
};

const getGradering = (
    erSøker: boolean,
    stillingsprosent: string | undefined,
    hvorSkalDuJobbe: string | undefined,
    kanVelgeArbeidsgiver: boolean,
): Gradering_fpoversikt => {
    // Aktivitet blir berre sett når søkjar har valt han i søknaden. I planleggaren (kanVelgeArbeidsgiver === false)
    // og for annen part kan ein ikkje oppgi aktivitet, så då får graderinga ingen aktivitet.
    if (erSøker && kanVelgeArbeidsgiver && hvorSkalDuJobbe !== undefined) {
        return {
            aktivitet: {
                type: finnAktivitetType(hvorSkalDuJobbe),
                arbeidsgiver:
                    hvorSkalDuJobbe && hvorSkalDuJobbe !== SELVSTENDIG_NÆRINGSDRIVENDE && hvorSkalDuJobbe !== FRILANS
                        ? {
                              id: hvorSkalDuJobbe,
                          }
                        : undefined,
            },
            arbeidstidprosent: getFloatFromString(stillingsprosent) ?? 100,
        } satisfies Gradering_fpoversikt;
    }

    return {
        arbeidstidprosent: getFloatFromString(stillingsprosent) ?? 100,
    } satisfies Gradering_fpoversikt;
};

const finnAktivitetType = (hvorSkalDuJobbe?: string): AktivitetType_fpoversikt => {
    return hvorSkalDuJobbe === 'FRILANS' || hvorSkalDuJobbe === 'SELVSTENDIG_NÆRINGSDRIVENDE'
        ? hvorSkalDuJobbe
        : 'ORDINÆRT_ARBEID';
};
