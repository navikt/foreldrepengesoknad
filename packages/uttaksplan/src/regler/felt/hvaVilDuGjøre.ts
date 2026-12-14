import { IntlShape } from 'react-intl';

import { BrukerRolleSak_fpoversikt, Familiesituasjon, RettighetType_fpoversikt } from '@navikt/fp-types';

import { UttaksperiodeValidatorer } from '../../utils/UttaksperiodeValidatorer';
import { Feltregel, Periode } from '../types';

/**
 * Lager validator-funksjoner for «Hva vil du gjøre»-feltet. Returnerer en array som kan
 * spres rett inn i React Hook Form sin `validate`-prop, slik at hver regel viser sin egen
 * feilmelding.
 */
export const lagHvaVilDuGjøreValidatorer = (intl: IntlShape, kontekst: StaticKontekst) =>
    lagHvaVilDuGjøreRegler(intl, kontekst.familiesituasjon).map((regel) => lagFeltvalidator(regel, kontekst));

type HvaVilDuGjøre =
    'LEGG_TIL_FERIE' | 'LEGG_TIL_UTSETTELSE' | 'LEGG_TIL_PAUSE' | 'LEGG_TIL_OPPHOLD' | 'LEGG_TIL_PERIODE';

type HvaVilDuGjøreInput = {
    nyHvaVilDuGjøre: HvaVilDuGjøre | undefined;
    fomValue: string | undefined;
    tomValue: string | undefined;
    perioder: Periode[];
    familiehendelsedato: string;
    familiesituasjon: Familiesituasjon;
    søker: BrukerRolleSak_fpoversikt;
    rettighetType: RettighetType_fpoversikt;
};

const valgtPeriode = ({ fomValue, tomValue }: HvaVilDuGjøreInput): Periode[] =>
    fomValue && tomValue ? [{ fom: fomValue, tom: tomValue }] : [];

export const lagHvaVilDuGjøreRegler = (
    intl: IntlShape,
    familiesituasjon: Familiesituasjon,
): ReadonlyArray<Feltregel<HvaVilDuGjøreInput>> => [
    {
        id: 'hvaVilDuGjøre.utsettelseMåLiggeInnenforSeksUkerEtterFødsel',
        beskrivelse:
            'Når brukeren velger «Legg til utsettelse» må den valgte perioden ligge innenfor de første seks ' +
            'ukene etter familiehendelsesdato — utsettelse av mødrekvote er bare aktuelt i denne perioden.',
        erBrutt: (input) =>
            input.nyHvaVilDuGjøre === 'LEGG_TIL_UTSETTELSE' &&
            !UttaksperiodeValidatorer.erNoenPerioderInnenforIntervalletFamDatoOgSeksUkerEtterFamDato(
                valgtPeriode(input),
                input.familiehendelsedato,
            ),
        feilmelding: intl.formatMessage({ id: 'uttaksplan.valgPanel.utsettelse' }),
    },
    {
        id: 'hvaVilDuGjøre.pauseKanIkkeLeggesFørAktivitetskravetStarter',
        beskrivelse:
            'Når brukeren velger «Legg til pause» kan ikke noen av periodene ligge før aktivitetskravet starter. ' +
            'Ved fødsel/termin er det de første seks ukene etter familiehendelsesdato (mors forbeholdte periode). ' +
            'Ved adopsjon starter aktivitetskravet på omsorgsovertakelsesdatoen, så pause er tillatt fra og med ' +
            'denne datoen.',
        erBrutt: (input) =>
            input.nyHvaVilDuGjøre === 'LEGG_TIL_PAUSE' &&
            UttaksperiodeValidatorer.erNoenPerioderFørAktivitetskravetStarter(
                input.perioder,
                input.familiehendelsedato,
                input.familiesituasjon,
            ),
        feilmelding:
            familiesituasjon === 'adopsjon'
                ? intl.formatMessage({ id: 'uttaksplan.valgPanel.pause.adopsjon' })
                : intl.formatMessage({ id: 'uttaksplan.valgPanel.pause' }),
    },
    {
        id: 'hvaVilDuGjøre.ferieEllerOppholdKanIkkeLeggesFørFamiliehendelsesdato',
        beskrivelse:
            'Ferie eller periode uten foreldrepenger kan ikke legges til før familiehendelsesdato (fødsel/termin/' +
            'omsorgsovertakelse) — det finnes ingen stønadsrettighet å ta ferie/opphold fra før dette tidspunktet.',
        erBrutt: (input) =>
            (input.nyHvaVilDuGjøre === 'LEGG_TIL_FERIE' || input.nyHvaVilDuGjøre === 'LEGG_TIL_OPPHOLD') &&
            UttaksperiodeValidatorer.erNoenPerioderFørFamiliehendelsesdato(
                valgtPeriode(input),
                input.familiehendelsedato,
            ),
        feilmelding: intl.formatMessage(
            { id: 'uttaksplan.valgPanel.ferieFørFamiliehendelsesdato' },
            { familiesituasjon },
        ),
    },
    {
        id: 'hvaVilDuGjøre.ferieEllerOppholdKanIkkeLeggesIFørsteSeksUkerEtterFødselForMor',
        beskrivelse:
            'For mor (ikke ved adopsjon) kan «Legg til ferie» eller «Legg til opphold» ikke plasseres innenfor ' +
            'de første seks ukene etter familiehendelsesdato — der er mødrekvoten forbeholdt mor, og «Legg til ' +
            'utsettelse» (barn/bruker innlagt eller bruker sykdom/skade) er det eneste gyldige alternativet.',
        erBrutt: (input) =>
            (input.nyHvaVilDuGjøre === 'LEGG_TIL_FERIE' || input.nyHvaVilDuGjøre === 'LEGG_TIL_OPPHOLD') &&
            input.søker === 'MOR' &&
            input.familiesituasjon !== 'adopsjon' &&
            UttaksperiodeValidatorer.erNoenPerioderInnenforIntervalletFamDatoOgSeksUkerEtterFamDato(
                valgtPeriode(input),
                input.familiehendelsedato,
            ),
        feilmelding: intl.formatMessage({ id: 'uttaksplan.valgPanel.ferieMor' }),
    },
    {
        id: 'hvaVilDuGjøre.ferieEllerOppholdMåLiggeFørAktivitetskravetStarterForFarMedmorBareSøkerRett',
        beskrivelse:
            'For far/medmor med bare-søker-rett må «Legg til ferie» eller «Legg til opphold» plasseres før ' +
            'aktivitetskravet starter — i de første seks ukene etter fødsel/termin. Etter dette er pause det ' +
            'riktige valget. Ved adopsjon starter aktivitetskravet på omsorgsovertakelsesdatoen, så der er ' +
            'ferie/opphold aldri aktuelt for denne brukergruppen.',
        erBrutt: (input) =>
            (input.nyHvaVilDuGjøre === 'LEGG_TIL_FERIE' || input.nyHvaVilDuGjøre === 'LEGG_TIL_OPPHOLD') &&
            input.søker === 'FAR_MEDMOR' &&
            input.rettighetType === 'BARE_SØKER_RETT' &&
            !!input.fomValue &&
            !!input.tomValue &&
            !UttaksperiodeValidatorer.erNoenPerioderFørAktivitetskravetStarter(
                valgtPeriode(input),
                input.familiehendelsedato,
                input.familiesituasjon,
            ),
        feilmelding:
            familiesituasjon === 'adopsjon'
                ? intl.formatMessage({ id: 'uttaksplan.valgPanel.ferie.adopsjon' })
                : intl.formatMessage({ id: 'uttaksplan.valgPanel.ferie' }),
    },
];

type StaticKontekst = Omit<HvaVilDuGjøreInput, 'nyHvaVilDuGjøre'>;

const lagFeltvalidator =
    (regel: Feltregel<HvaVilDuGjøreInput>, kontekst: StaticKontekst) =>
    (nyHvaVilDuGjøre?: HvaVilDuGjøre): string | null => {
        if (regel.erBrutt({ ...kontekst, nyHvaVilDuGjøre })) {
            return regel.feilmelding;
        }
        return null;
    };
