import dayjs from 'dayjs';
import { AnnenForelder } from 'types/AnnenForelder';

import { UttakPeriodeDto, VedtattResultat } from '@navikt/fp-types';

import { finnPerioderSomInngårISøknaden, perioderSomKreverVedlegg } from './manglendeVedleggUtils';
import { getErSøkerFarEllerMedmor } from './personUtils';

const annenForelder = {
    fornavn: 'Far',
    etternavn: 'Forelder',
    fnr: '12345678901',
    harRettPåForeldrepengerINorge: true,
    erAleneOmOmsorg: false,
    kanIkkeOppgis: false,
} satisfies AnnenForelder;

const familiehendelsedato = '2024-01-01';

const lagFellesperiodeMedMorsAktivitet = (forelder: 'MOR' | 'FAR_MEDMOR'): UttakPeriodeDto => ({
    fom: '2024-06-01',
    tom: '2024-06-30',
    søker: {
        forelder,
        kontoType: 'FELLESPERIODE',
        morsAktivitet: 'ARBEID',
        samtidigUttak: 50,
        flerbarnsdager: false,
    },
});

const innvilgetResultat: VedtattResultat = {
    innvilget: true,
    trekkerDager: true,
    trekkerMinsterett: false,
    årsak: 'ANNET',
};

const innvilgetFellesperiodeMorSyk: UttakPeriodeDto = {
    fom: '2024-01-01',
    tom: '2024-01-31',
    søker: {
        flerbarnsdager: false,
        forelder: 'FAR_MEDMOR',
        kontoType: 'FELLESPERIODE',
        morsAktivitet: 'TRENGER_HJELP',
        resultat: innvilgetResultat,
    },
};

const nyFellesperiodeMorJobber: UttakPeriodeDto = {
    fom: '2024-02-01',
    tom: '2024-02-28',
    søker: {
        flerbarnsdager: false,
        forelder: 'FAR_MEDMOR',
        kontoType: 'FELLESPERIODE',
        morsAktivitet: 'ARBEID',
    },
};

const morsPeriode: UttakPeriodeDto = {
    fom: '2023-12-01',
    tom: '2023-12-31',
    annenPart: {
        flerbarnsdager: false,
        forelder: 'MOR',
        kontoType: 'MØDREKVOTE',
    },
};

describe('perioderSomKreverVedlegg - dokumentasjon av mors aktivitet', () => {
    it('skal ikke kreve dokumentasjon for mors aktivitet i mors egen søknad ved samtidig uttak av fellesperiode', () => {
        const perioder = perioderSomKreverVedlegg(
            [lagFellesperiodeMedMorsAktivitet('MOR')],
            false,
            annenForelder,
            familiehendelsedato,
        );

        expect(perioder).toHaveLength(0);
    });

    it('skal fortsatt kreve dokumentasjon for mors aktivitet i far/medmor sin søknad', () => {
        const perioder = perioderSomKreverVedlegg(
            [lagFellesperiodeMedMorsAktivitet('FAR_MEDMOR')],
            true,
            annenForelder,
            familiehendelsedato,
        );

        expect(perioder).toHaveLength(1);
    });
});

describe('dokumentasjon for overføring av kvote', () => {
    it.each([
        ['MOR', 'SYKDOM_ANNEN_FORELDER', true],
        ['MOR', 'INSTITUSJONSOPPHOLD_ANNEN_FORELDER', true],
        ['MOR', 'ALENEOMSORG', false],
        ['MOR', 'IKKE_RETT_ANNEN_FORELDER', false],
        ['FAR_MEDMOR', 'SYKDOM_ANNEN_FORELDER', true],
        ['FAR_MEDMOR', 'INSTITUSJONSOPPHOLD_ANNEN_FORELDER', true],
        ['FAR_MEDMOR', 'ALENEOMSORG', true],
        ['FAR_MEDMOR', 'IKKE_RETT_ANNEN_FORELDER', false],
    ] as const)('%s med årsak %s krever dokumentasjon: %s', (forelder, overføringÅrsak, kreverDokumentasjon) => {
        const periode: UttakPeriodeDto = {
            fom: '2024-06-03',
            tom: '2024-06-28',
            søker: {
                forelder,
                kontoType: forelder === 'MOR' ? 'FEDREKVOTE' : 'MØDREKVOTE',
                overføringÅrsak,
                flerbarnsdager: false,
            },
        };

        expect(
            perioderSomKreverVedlegg([periode], forelder === 'FAR_MEDMOR', annenForelder, familiehendelsedato),
        ).toEqual(kreverDokumentasjon ? [periode] : []);
    });
});

describe('dokumentasjon for fedrekvote rundt fødsel', () => {
    it.each(['far', 'medmor'] as const)('%s skal ikke bes om dokumentasjon før termin', (rolle) => {
        const termindato = dayjs().add(1, 'week').format('YYYY-MM-DD');
        const uttaksdato = dayjs(termindato).subtract(1, 'day').format('YYYY-MM-DD');
        const periode: UttakPeriodeDto = {
            fom: uttaksdato,
            tom: uttaksdato,
            søker: {
                forelder: 'FAR_MEDMOR',
                kontoType: 'FEDREKVOTE',
                flerbarnsdager: false,
            },
        };

        const perioder = perioderSomKreverVedlegg(
            [periode],
            getErSøkerFarEllerMedmor(rolle),
            annenForelder,
            termindato,
        );

        expect(perioder).toHaveLength(0);
    });

    it.each(['far', 'medmor'] as const)('%s blir bedt om dokumentasjon når perioden starter på termin', (rolle) => {
        const termindato = dayjs().add(1, 'week').format('YYYY-MM-DD');
        const periode: UttakPeriodeDto = {
            fom: termindato,
            tom: termindato,
            søker: {
                forelder: 'FAR_MEDMOR',
                kontoType: 'FEDREKVOTE',
                flerbarnsdager: false,
            },
        };

        const perioder = perioderSomKreverVedlegg(
            [periode],
            getErSøkerFarEllerMedmor(rolle),
            annenForelder,
            termindato,
        );

        expect(perioder).toHaveLength(1);
    });

    it('ber ikke om dokumentasjon ved samtidig uttak selv om perioden starter på termin', () => {
        const termindato = dayjs().add(1, 'week').format('YYYY-MM-DD');
        const periode: UttakPeriodeDto = {
            fom: termindato,
            tom: termindato,
            søker: {
                forelder: 'FAR_MEDMOR',
                kontoType: 'FEDREKVOTE',
                samtidigUttak: 100,
                flerbarnsdager: false,
            },
        };

        const perioder = perioderSomKreverVedlegg([periode], true, annenForelder, termindato);

        expect(perioder).toHaveLength(0);
    });
});

describe('finnPerioderSomInngårISøknaden', () => {
    it('utelater allerede innvilgede perioder i en endringssøknad mot en eksisterende sak', () => {
        const resultat = finnPerioderSomInngårISøknaden([innvilgetFellesperiodeMorSyk, nyFellesperiodeMorJobber], true);

        expect(resultat).toEqual([nyFellesperiodeMorJobber]);
    });

    it('beholder alle søkerens perioder i en førstegangssøknad uten eksisterende sak', () => {
        const periodeUtenResultat: UttakPeriodeDto = {
            ...nyFellesperiodeMorJobber,
            søker: { ...nyFellesperiodeMorJobber.søker!, morsAktivitet: 'TRENGER_HJELP' },
        };

        const resultat = finnPerioderSomInngårISøknaden([periodeUtenResultat, nyFellesperiodeMorJobber], false);

        expect(resultat).toEqual([periodeUtenResultat, nyFellesperiodeMorJobber]);
    });

    it('filtrerer bort annen parts perioder', () => {
        const resultat = finnPerioderSomInngårISøknaden([morsPeriode, nyFellesperiodeMorJobber], false);

        expect(resultat).toEqual([nyFellesperiodeMorJobber]);
    });
});
