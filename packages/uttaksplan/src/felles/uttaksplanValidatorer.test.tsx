import { renderHook } from '@testing-library/react';
import dayjs from 'dayjs';
import { ComponentProps, ReactNode } from 'react';
import { createIntl, createIntlCache } from 'react-intl';
import { describe, expect, it } from 'vitest';

import { BarnType, ISO_DATE_FORMAT } from '@navikt/fp-constants';
import { UttakDto } from '@navikt/fp-types';
import { IntlProvider } from '@navikt/fp-ui';
import { Uttaksdagen } from '@navikt/fp-utils';

import { UttaksplanDataProvider } from '../context/UttaksplanDataContext';
import messages from '../intl/messages/nb_NO.json';
import { LeggTilEllerEndrePeriodeFormFormValues } from './LeggTilEllerEndrePeriodeFellesForm';
import {
    kanMisteDagerVedEndringTilFerie,
    kanMisteDagerVedFerieIUke7EtterTermin,
    prosentValideringGradering,
    useFormSubmitValidator,
    valideringSamtidigUttak,
} from './uttaksplanValidatorer';

const cache = createIntlCache();
const intlMock = createIntl(
    {
        locale: 'nb',
        defaultLocale: 'nb',
        messages: messages as Record<string, string>,
    },
    cache,
);

describe('prosentValideringGradering', () => {
    it('skal returnere påkrevd-feilmelding når verdi er tom', () => {
        const validator = prosentValideringGradering(intlMock, undefined);
        expect(validator('')).toBe('Du må oppgi stillingsprosenten du skal jobbe');
    });

    it('skal returnere feilmelding når stillingsprosent ikke er et tall', () => {
        const validator = prosentValideringGradering(intlMock, undefined);
        expect(validator('abc')).toBe('Stillingsprosenten må være et tall');
    });

    it('skal returnere feilmelding når stillingsprosent har mer enn to desimaler', () => {
        const validator = prosentValideringGradering(intlMock, undefined);
        expect(validator('12,345')).toBe('Stillingsprosenten kan ha maks to desimaler');
        expect(validator('12.34')).toBeNull();
    });

    it('skal returnere feilmelding når tallet ikke er større enn 0', () => {
        const validator = prosentValideringGradering(intlMock, undefined);
        expect(validator('0')).toBe('Stillingsprosenten må være et tall større enn 0');
    });

    it('skal returnere feilmelding når tallet er større enn 100', () => {
        const validator = prosentValideringGradering(intlMock, undefined);
        expect(validator('100')).toBe('Stillingsprosenten må være et tall mindre enn 100');
    });

    it('skal returnere feilmelding når stillingsprosent + samtidiguttaksprosent > 100', () => {
        const validator = prosentValideringGradering(intlMock, '60');
        expect(validator('50')).toBe('Stillingsprosent og samtidig uttak kan ikke utgjøre mer enn 100 % sammenlagt');
    });

    it('skal returnere null når verdi er gyldig', () => {
        const validator = prosentValideringGradering(intlMock, '20');
        expect(validator('30')).toBeNull();
    });
});

describe('valideringSamtidigUttak', () => {
    it('skal returnere påkrevd-feilmelding når verdi er tom', () => {
        const validator = valideringSamtidigUttak(intlMock, undefined);
        expect(validator('')).toBe('Du må oppgi prosenten med samtidig uttak');
    });

    it('skal returnere feilmelding når stillingsprosent ikke er et tall', () => {
        const validator = valideringSamtidigUttak(intlMock, undefined);
        expect(validator('abc')).toBe('Prosenten må være et tall');
    });

    it('skal returnere feilmelding når samtidig uttaksprosent har mer enn to desimaler', () => {
        const validator = valideringSamtidigUttak(intlMock, undefined);
        expect(validator('0,125')).toBe('Prosenten kan ha maks to desimaler');
        expect(validator('33,33')).toBeNull();
    });

    it('skal returnere feilmelding når tallet ikke er større enn 0', () => {
        const validator = valideringSamtidigUttak(intlMock, undefined);
        expect(validator('0')).toBe('Prosenten må være et tall større enn 0');
    });

    it('skal returnere feilmelding når tallet er større enn 100', () => {
        const validator = valideringSamtidigUttak(intlMock, undefined);
        expect(validator('101')).toBe('Prosenten må være et tall mindre eller lik 100');
    });

    it('skal returnere feilmelding når stillingsprosent + samtidiguttaksprosent > 100', () => {
        const validator = valideringSamtidigUttak(intlMock, '70');
        expect(validator('40')).toBe('Stillingsprosent og samtidig uttak kan ikke utgjøre mer enn 100 % sammenlagt');
    });

    it('skal returnere null når verdi er gyldig', () => {
        const validator = valideringSamtidigUttak(intlMock, '30');
        expect(validator('40')).toBeNull();
    });
});

describe('kanMisteDagerVedEndringTilFerie', () => {
    const familiehendelsedato = dayjs().format(ISO_DATE_FORMAT);

    it('skal returnere true dersom noen perioder er innenfor intervallet 6 uker etter familiehendelsedato', () => {
        const perioder = [
            { fom: familiehendelsedato, tom: dayjs(familiehendelsedato).add(10, 'day').format(ISO_DATE_FORMAT) },
        ];
        expect(kanMisteDagerVedEndringTilFerie(perioder, familiehendelsedato)).toBe(true);
    });

    it('skal returnere true dersom noen perioder er innenfor intervallet 3 uker før familiehendelsedato', () => {
        const perioder = [
            {
                fom: dayjs(familiehendelsedato).subtract(10, 'day').format(ISO_DATE_FORMAT),
                tom: dayjs(familiehendelsedato).subtract(5, 'day').format(ISO_DATE_FORMAT),
            },
        ];
        expect(kanMisteDagerVedEndringTilFerie(perioder, familiehendelsedato)).toBe(true);
    });

    it('skal returnere false dersom ingen perioder overlapper intervallene', () => {
        const perioder = [
            {
                fom: dayjs(familiehendelsedato).subtract(30, 'day').format(ISO_DATE_FORMAT),
                tom: dayjs(familiehendelsedato).subtract(25, 'day').format(ISO_DATE_FORMAT),
            },
        ];
        expect(kanMisteDagerVedEndringTilFerie(perioder, familiehendelsedato)).toBe(false);
    });
});

describe('kanMisteDagerVedFerieIUke7EtterTermin', () => {
    const familiehendelsedato = dayjs().format(ISO_DATE_FORMAT);

    it('skal returnere true dersom familiesituasjon er termin og perioden er i uke 7 etter familiehendelsedato', () => {
        const perioder = [
            {
                fom: Uttaksdagen.denneEllerNeste(familiehendelsedato).getDatoAntallUttaksdagerSenere(32),
                tom: Uttaksdagen.denneEllerNeste(familiehendelsedato).getDatoAntallUttaksdagerSenere(34),
            },
        ];

        expect(kanMisteDagerVedFerieIUke7EtterTermin(perioder, familiehendelsedato, 'termin')).toBe(true);
    });

    it('skal returnere false dersom familiesituasjon er fødsel, selv om perioden er i uke 7 etter familiehendelsedato', () => {
        const perioder = [
            {
                fom: Uttaksdagen.denneEllerNeste(familiehendelsedato).getDatoAntallUttaksdagerSenere(32),
                tom: Uttaksdagen.denneEllerNeste(familiehendelsedato).getDatoAntallUttaksdagerSenere(34),
            },
        ];

        expect(kanMisteDagerVedFerieIUke7EtterTermin(perioder, familiehendelsedato, 'fødsel')).toBe(false);
    });

    it('skal returnere false dersom perioden ligger innenfor de seks første ukene (dekket av annen regel)', () => {
        const perioder = [
            { fom: familiehendelsedato, tom: dayjs(familiehendelsedato).add(10, 'day').format(ISO_DATE_FORMAT) },
        ];

        expect(kanMisteDagerVedFerieIUke7EtterTermin(perioder, familiehendelsedato, 'termin')).toBe(false);
    });

    it('skal returnere false dersom perioden ligger etter uke 7', () => {
        const perioder = [
            {
                fom: Uttaksdagen.denneEllerNeste(familiehendelsedato).getDatoAntallUttaksdagerSenere(40),
                tom: Uttaksdagen.denneEllerNeste(familiehendelsedato).getDatoAntallUttaksdagerSenere(45),
            },
        ];

        expect(kanMisteDagerVedFerieIUke7EtterTermin(perioder, familiehendelsedato, 'termin')).toBe(false);
    });
});

const FAMILIEHENDELSESDATO = '2026-01-20';

const DEFAULT_DATA = {
    foreldreInfo: {
        søker: 'MOR',
        rettighetType: 'BEGGE_RETT',
        erMedmorDelAvSøknaden: false,
        navnPåForeldre: { farMedmor: 'Far Medmor', mor: 'Mor' },
    },
    valgtStønadskvote: {
        kontoer: [
            { konto: 'MØDREKVOTE', dager: 100 },
            { konto: 'FEDREKVOTE', dager: 100 },
            { konto: 'FELLESPERIODE', dager: 100 },
            { konto: 'FORELDREPENGER', dager: 100 },
            { konto: 'FORELDREPENGER_FØR_FØDSEL', dager: 100 },
            { konto: 'AKTIVITETSFRI_KVOTE', dager: 100 },
        ],
        minsteretter: {
            farRundtFødsel: 10,
            toTette: 14,
        },
    },
    barn: {
        type: BarnType.FØDT,
        antallBarn: 1,
        fødselsdatoer: [FAMILIEHENDELSESDATO],
    },
    harAktivitetskravIPeriodeUtenUttak: false,
    perioder: [],
    erPeriodeneTilAnnenPartLåst: false,
    children: [],
    erEndringssøknad: false,
} satisfies ComponentProps<typeof UttaksplanDataProvider>;

const getWrapper =
    (customData?: Partial<ComponentProps<typeof UttaksplanDataProvider>>) =>
    ({ children }: { children: ReactNode }) => (
        <IntlProvider locale="nb" messagesGroupedByLocale={{ nb: messages }}>
            <UttaksplanDataProvider {...DEFAULT_DATA} {...customData}>
                {children}
            </UttaksplanDataProvider>
        </IntlProvider>
    );

describe('useFormSubmitValidator', () => {
    it.each([false, true])(
        'teller også dagene to uker før termin ved sen fødsel, erEndringssøknad=%s',
        (erEndringssøknad) => {
            const { result } = renderHook(() => useFormSubmitValidator(), {
                wrapper: getWrapper({
                    erEndringssøknad,
                    barn: {
                        type: BarnType.FØDT,
                        antallBarn: 1,
                        termindato: '2026-08-03',
                        fødselsdatoer: ['2026-08-10'],
                    },
                    perioder: [
                        {
                            fom: '2026-07-20',
                            tom: '2026-07-24',
                            søker: {
                                forelder: 'FAR_MEDMOR',
                                kontoType: 'FEDREKVOTE',
                                flerbarnsdager: false,
                                samtidigUttak: 100,
                            },
                        },
                    ],
                }),
            });

            expect(
                result.current([{ fom: '2026-08-10', tom: '2026-08-21' }], {
                    forelder: 'BEGGE',
                    kontoTypeMor: 'MØDREKVOTE',
                    kontoTypeFarMedmor: 'FEDREKVOTE',
                    samtidigUttaksprosentMor: '100',
                    samtidigUttaksprosentFarMedmor: '100',
                    skalDuKombinereArbeidOgUttakMor: false,
                    skalDuKombinereArbeidOgUttakFarMedmor: false,
                }),
            ).toBe('Du kan ikke velge mer enn to uker totalt i perioden to uker før og seks uker etter fødsel/termin');
        },
    );

    it.each([
        { flerbarnsdager: true, samtidigUttak: 100 },
        { morsAktivitet: 'INNLAGT' },
        { morsAktivitet: 'TRENGER_HJELP' },
    ] satisfies Array<Partial<UttakDto>>)('tillater to uker samtidig fedrekvote etter unntaksuttak: %o', (unntak) => {
        const { result } = renderHook(() => useFormSubmitValidator(), {
            wrapper: getWrapper({
                barn: {
                    type: BarnType.FØDT,
                    antallBarn: 2,
                    fødselsdatoer: ['2026-08-10', '2026-08-10'],
                },
                perioder: [
                    {
                        fom: '2026-08-10',
                        tom: '2026-08-21',
                        søker: {
                            forelder: 'FAR_MEDMOR',
                            kontoType: 'FEDREKVOTE',
                            flerbarnsdager: false,
                            ...unntak,
                        },
                    },
                ],
            }),
        });

        expect(
            result.current([{ fom: '2026-08-24', tom: '2026-09-04' }], {
                forelder: 'BEGGE',
                kontoTypeMor: 'MØDREKVOTE',
                kontoTypeFarMedmor: 'FEDREKVOTE',
                samtidigUttaksprosentMor: '100',
                samtidigUttaksprosentFarMedmor: '100',
                skalDuKombinereArbeidOgUttakMor: false,
                skalDuKombinereArbeidOgUttakFarMedmor: false,
                ønskerFlerbarnsdager: false,
            }),
        ).toBeNull();
    });

    it('skal returnere feilmelding dersom mor kombinerer arbeid og foreldrepenger de første 6 ukene', () => {
        const { result } = renderHook(() => useFormSubmitValidator(), {
            wrapper: getWrapper(),
        });

        const nyePerioder = [
            {
                fom: FAMILIEHENDELSESDATO,
                tom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(5),
            },
        ];

        const formValues = {
            skalDuKombinereArbeidOgUttakMor: true,
            kontoTypeMor: 'MØDREKVOTE',
            skalDuKombinereArbeidOgUttakFarMedmor: false,
            forelder: 'MOR',
        } satisfies LeggTilEllerEndrePeriodeFormFormValues;

        const valider = result.current;
        const feilmelding = valider(nyePerioder, formValues);

        expect(feilmelding).toBe('Mor kan ikke kombinere foreldrepenger med arbeid de første seks ukene');
    });

    it('skal returnere feilmelding dersom far kombinerer arbeid og mødrekvote de første 6 ukene', () => {
        const { result } = renderHook(() => useFormSubmitValidator(), {
            wrapper: getWrapper({
                foreldreInfo: {
                    søker: 'FAR_MEDMOR',
                    rettighetType: 'BEGGE_RETT',
                    erMedmorDelAvSøknaden: false,
                    navnPåForeldre: { farMedmor: 'Far Medmor', mor: 'Mor' },
                },
            }),
        });

        const nyePerioder = [
            {
                fom: FAMILIEHENDELSESDATO,
                tom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(5),
            },
        ];

        const formValues = {
            kontoTypeFarMedmor: 'MØDREKVOTE',
            skalDuKombinereArbeidOgUttakFarMedmor: true,
            forelder: 'FAR_MEDMOR',
        } satisfies LeggTilEllerEndrePeriodeFormFormValues;

        const valider = result.current;
        const feilmelding = valider(nyePerioder, formValues);

        expect(feilmelding).toBe('Mor kan ikke kombinere foreldrepenger med arbeid de første seks ukene');
    });

    it.each(['SYKDOM_ANNEN_FORELDER', 'INSTITUSJONSOPPHOLD_ANNEN_FORELDER'] as const)(
        'skal ikke returnere feilmelding dersom far kombinerer arbeid og overført mødrekvote de første 6 ukene ved %s',
        (overføringsårsak) => {
            const { result } = renderHook(() => useFormSubmitValidator(), {
                wrapper: getWrapper({
                    foreldreInfo: {
                        søker: 'FAR_MEDMOR',
                        rettighetType: 'BEGGE_RETT',
                        erMedmorDelAvSøknaden: false,
                        navnPåForeldre: { farMedmor: 'Far Medmor', mor: 'Mor' },
                    },
                }),
            });

            const nyePerioder = [
                {
                    fom: FAMILIEHENDELSESDATO,
                    tom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(5),
                },
            ];

            const formValues = {
                kontoTypeFarMedmor: 'MØDREKVOTE',
                skalDuKombinereArbeidOgUttakFarMedmor: true,
                overføringsårsak,
                forelder: 'FAR_MEDMOR',
            } satisfies LeggTilEllerEndrePeriodeFormFormValues;

            const valider = result.current;
            const feilmelding = valider(nyePerioder, formValues);

            expect(feilmelding).toBeNull();
        },
    );

    it('skal ikke returnere feilmelding dersom far/medmor har valgt mer enn 2 uker i intervallet to uker før famDato og seks uker etter', () => {
        const { result } = renderHook(() => useFormSubmitValidator(), {
            wrapper: getWrapper({
                foreldreInfo: {
                    søker: 'FAR_MEDMOR',
                    rettighetType: 'BEGGE_RETT',
                    erMedmorDelAvSøknaden: false,
                    navnPåForeldre: { farMedmor: 'Far Medmor', mor: 'Mor' },
                },
            }),
        });

        const perioder = [
            {
                fom: FAMILIEHENDELSESDATO,
                tom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(15),
            },
        ];

        const formValues = {
            kontoTypeFarMedmor: 'FEDREKVOTE',
            skalDuKombinereArbeidOgUttakFarMedmor: false,
            forelder: 'BEGGE',
        } satisfies LeggTilEllerEndrePeriodeFormFormValues;

        const valider = result.current;
        const feilmelding = valider(perioder, formValues);

        expect(feilmelding).toBe(
            'Du kan ikke velge mer enn to uker totalt i perioden to uker før og seks uker etter fødsel/termin',
        );
    });

    it('skal returnere feilmelding dersom far/medmor allerede har valgt dager og prøver å legge til flere i intervallet rundt famdato', () => {
        const { result } = renderHook(() => useFormSubmitValidator(), {
            wrapper: getWrapper({
                foreldreInfo: {
                    søker: 'FAR_MEDMOR',
                    rettighetType: 'BEGGE_RETT',
                    erMedmorDelAvSøknaden: false,
                    navnPåForeldre: { farMedmor: 'Far Medmor', mor: 'Mor' },
                },
                perioder: [
                    {
                        fom: FAMILIEHENDELSESDATO,
                        tom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(4),
                        søker: {
                            forelder: 'FAR_MEDMOR',
                            flerbarnsdager: false,
                            samtidigUttak: 100,
                        },
                    },
                ],
            }),
        });

        const perioder = [
            {
                fom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(5),
                tom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(15),
            },
        ];

        const formValues = {
            kontoTypeFarMedmor: 'FEDREKVOTE',
            skalDuKombinereArbeidOgUttakFarMedmor: false,
            forelder: 'BEGGE',
        } satisfies LeggTilEllerEndrePeriodeFormFormValues;

        const valider = result.current;
        const feilmelding = valider(perioder, formValues);

        expect(feilmelding).toBe(
            'Du kan ikke velge mer enn to uker totalt i perioden to uker før og seks uker etter fødsel/termin',
        );
    });

    it('skal ikke returnere feilmelding dersom antall dager ikke overstiger 10', () => {
        const { result } = renderHook(() => useFormSubmitValidator(), {
            wrapper: getWrapper({
                foreldreInfo: {
                    søker: 'FAR_MEDMOR',
                    rettighetType: 'BEGGE_RETT',
                    erMedmorDelAvSøknaden: false,
                    navnPåForeldre: { farMedmor: 'Far Medmor', mor: 'Mor' },
                },
                perioder: [
                    {
                        fom: FAMILIEHENDELSESDATO,
                        tom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(4),
                        søker: {
                            forelder: 'FAR_MEDMOR',
                            flerbarnsdager: false,
                        },
                    },
                ],
            }),
        });

        const perioder = [
            {
                fom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(5),
                tom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(9),
            },
        ];

        const formValues = {
            kontoTypeFarMedmor: 'FEDREKVOTE',
            skalDuKombinereArbeidOgUttakFarMedmor: false,
            forelder: 'FAR_MEDMOR',
        } satisfies LeggTilEllerEndrePeriodeFormFormValues;

        const valider = result.current;
        const feilmelding = valider(perioder, formValues);

        expect(feilmelding).toBeNull();
    });

    it('skal ikke returnere feilmelding dersom antall graderte dagar ikke overstiger 10', () => {
        const { result } = renderHook(() => useFormSubmitValidator(), {
            wrapper: getWrapper({
                foreldreInfo: {
                    søker: 'FAR_MEDMOR',
                    rettighetType: 'BEGGE_RETT',
                    erMedmorDelAvSøknaden: false,
                    navnPåForeldre: { farMedmor: 'Far Medmor', mor: 'Mor' },
                },
                perioder: [
                    {
                        fom: FAMILIEHENDELSESDATO,
                        tom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(4),
                        søker: {
                            forelder: 'FAR_MEDMOR',
                            gradering: {
                                aktivitet: {
                                    type: 'ORDINÆRT_ARBEID',
                                    arbeidsgiver: {
                                        id: '123456789',
                                    },
                                    arbeidsgiverNavn: 'Test AS',
                                },
                                arbeidstidprosent: 50,
                            },
                            flerbarnsdager: false,
                        },
                    },
                ],
            }),
        });

        const perioder = [
            {
                fom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(5),
                tom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(20),
            },
        ];

        const formValues = {
            kontoTypeFarMedmor: 'FEDREKVOTE',
            skalDuKombinereArbeidOgUttakFarMedmor: true,
            forelder: 'FAR_MEDMOR',
            stillingsprosentFarMedmor: '50',
        } satisfies LeggTilEllerEndrePeriodeFormFormValues;

        const valider = result.current;
        const feilmelding = valider(perioder, formValues);

        expect(feilmelding).toBeNull();
    });

    it('skal returnere feilmelding dersom antall graderte dagar overstiger 10', () => {
        const { result } = renderHook(() => useFormSubmitValidator(), {
            wrapper: getWrapper({
                foreldreInfo: {
                    søker: 'FAR_MEDMOR',
                    rettighetType: 'BEGGE_RETT',
                    erMedmorDelAvSøknaden: false,
                    navnPåForeldre: { farMedmor: 'Far Medmor', mor: 'Mor' },
                },
                perioder: [
                    {
                        fom: FAMILIEHENDELSESDATO,
                        tom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(4),
                        søker: {
                            forelder: 'FAR_MEDMOR',
                            kontoType: 'FEDREKVOTE',
                            gradering: {
                                aktivitet: {
                                    type: 'ORDINÆRT_ARBEID',
                                    arbeidsgiver: {
                                        id: '123456789',
                                    },
                                    arbeidsgiverNavn: 'Test AS',
                                },
                                arbeidstidprosent: 50,
                            },
                            flerbarnsdager: false,
                            samtidigUttak: 50,
                        },
                    },
                ],
            }),
        });

        const perioder = [
            {
                fom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(5),
                tom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(23),
            },
        ];

        const formValues = {
            skalDuKombinereArbeidOgUttakMor: false,
            kontoTypeFarMedmor: 'FEDREKVOTE',
            skalDuKombinereArbeidOgUttakFarMedmor: true,
            forelder: 'BEGGE',
            samtidigUttaksprosentFarMedmor: '50',
            stillingsprosentFarMedmor: '50',
        } satisfies LeggTilEllerEndrePeriodeFormFormValues;

        const valider = result.current;
        const feilmelding = valider(perioder, formValues);

        expect(feilmelding).toBe(
            'Du kan ikke velge mer enn to uker totalt i perioden to uker før og seks uker etter fødsel/termin',
        );
    });

    it('skal returnere null dersom ingen feilmeldinger oppstår', () => {
        const { result } = renderHook(() => useFormSubmitValidator(), {
            wrapper: getWrapper(),
        });

        const perioder = [
            {
                fom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(10),
                tom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(15),
            },
        ];

        const formValues = {
            skalDuKombinereArbeidOgUttakMor: false,
            kontoTypeFarMedmor: 'FEDREKVOTE',
            skalDuKombinereArbeidOgUttakFarMedmor: false,
            forelder: 'FAR_MEDMOR',
        } satisfies LeggTilEllerEndrePeriodeFormFormValues;

        const valider = result.current;
        const feilmelding = valider(perioder, formValues);

        expect(feilmelding).toBeNull();
    });

    it('skal returnere feilmelding ved 200 % samtidig uttak ved adopsjon med kun ett barn', () => {
        const { result } = renderHook(() => useFormSubmitValidator(), {
            wrapper: getWrapper({
                barn: {
                    type: BarnType.ADOPTERT_STEBARN,
                    antallBarn: 1,
                    adopsjonsdato: FAMILIEHENDELSESDATO,
                    fødselsdatoer: [FAMILIEHENDELSESDATO],
                },
            }),
        });

        const perioder = [
            {
                fom: FAMILIEHENDELSESDATO,
                tom: Uttaksdagen.denne(FAMILIEHENDELSESDATO).getDatoAntallUttaksdagerSenere(10),
            },
        ];

        const formValues = {
            forelder: 'BEGGE',
            kontoTypeMor: 'FELLESPERIODE',
            kontoTypeFarMedmor: 'FELLESPERIODE',
            ønskerFlerbarnsdager: false,
            samtidigUttaksprosentMor: '100',
            samtidigUttaksprosentFarMedmor: '100',
            skalDuKombinereArbeidOgUttakMor: false,
            skalDuKombinereArbeidOgUttakFarMedmor: false,
        } satisfies LeggTilEllerEndrePeriodeFormFormValues;

        const valider = result.current;
        const feilmelding = valider(perioder, formValues);

        expect(feilmelding).toBe('Dere kan ikke ha mer enn 150 % foreldrepenger til sammen');
    });
});
