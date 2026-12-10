import { API_URLS } from 'api/queries';
import { Action, ContextDataType, FpDataContext } from 'appData/FpDataContext';
import { SøknadRoutes } from 'appData/routes';
import dayjs from 'dayjs';
import { HttpResponse, http } from 'msw';
import { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';
import { AnnenForelder } from 'types/AnnenForelder';

import { BarnType, ISO_DATE_FORMAT } from '@navikt/fp-constants';
import {
    Barn,
    Dekningsgrad,
    EksternArbeidsforholdDto_fpoversikt,
    FellesUttaksplanDto,
    FpPersonopplysningerDto_fpoversikt,
    KontoBeregningDto,
    SøkersituasjonFp,
} from '@navikt/fp-types';
import { withQueryClient } from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { FordelingSteg } from './FordelingSteg';

const uttaksplanFar = {
    annenPartRedigerbar: false,
    antallBarn: 1,
    dekningsgrad: 'HUNDRE',
    perioder: [
        {
            fom: '2024-02-07',
            tom: '2024-02-19',
            annenPart: {
                forelder: 'FAR_MEDMOR',
                kontoType: 'MØDREKVOTE',
                overføringÅrsak: 'INSTITUSJONSOPPHOLD_ANNEN_FORELDER',
                resultat: {
                    innvilget: true,
                    trekkerMinsterett: false,
                    trekkerDager: true,
                    årsak: 'ANNET',
                },
                flerbarnsdager: false,
            },
        },
        {
            fom: '2024-06-11',
            tom: '2024-06-30',
            annenPart: {
                forelder: 'FAR_MEDMOR',
                kontoType: 'FELLESPERIODE',
                resultat: {
                    innvilget: true,
                    trekkerMinsterett: false,
                    trekkerDager: true,
                    årsak: 'ANNET',
                },
                flerbarnsdager: false,
            },
        },
    ],
} satisfies FellesUttaksplanDto;

const uttaksplanMor = {
    annenPartRedigerbar: false,
    antallBarn: 1,
    dekningsgrad: 'HUNDRE',
    perioder: [
        {
            fom: '2024-07-07',
            tom: '2024-07-24',
            annenPart: {
                forelder: 'MOR',
                kontoType: 'FEDREKVOTE',
                overføringÅrsak: 'INSTITUSJONSOPPHOLD_ANNEN_FORELDER',
                resultat: {
                    innvilget: true,
                    trekkerMinsterett: false,
                    trekkerDager: true,
                    årsak: 'ANNET',
                },
                flerbarnsdager: false,
            },
        },
        {
            fom: '2024-08-11',
            tom: '2024-08-12',
            annenPart: {
                forelder: 'MOR',
                kontoType: 'FELLESPERIODE',
                resultat: {
                    innvilget: true,
                    trekkerMinsterett: false,
                    trekkerDager: true,
                    årsak: 'ANNET',
                },
                flerbarnsdager: false,
            },
        },
    ],
} satisfies FellesUttaksplanDto;

const søkerInfoKvinne = {
    fnr: '1',
    navn: {
        fornavn: 'Hanne',
        etternavn: 'Mygg',
    },
    kjønn: 'K',
    fødselsdato: '1978-04-19',
    erGift: false,
    barn: [],
    arbeidsforhold: [],
    frilansoppdrag: [],
    selvstendigNæring: [],
} satisfies FpPersonopplysningerDto_fpoversikt;

const søkerInfoMann = {
    fnr: '19047815715',
    navn: {
        fornavn: 'Hans',
        etternavn: 'Mygg',
    },
    kjønn: 'M',
    fødselsdato: '1972-06-07',
    erGift: false,
    barn: [],
    arbeidsforhold: [],
    frilansoppdrag: [],
    selvstendigNæring: [],
} satisfies FpPersonopplysningerDto_fpoversikt;

const promiseAction = () => () => {
    action('button-click')();
    return Promise.resolve();
};

type StoryArgs = {
    mellomlagreSøknadOgNaviger?: () => Promise<void>;
    avbrytSøknad: () => void;
    gåTilNesteSide?: (action: Action) => void;
    søkersituasjon: SøkersituasjonFp;
    annenForelder: AnnenForelder;
    barnet: Barn;
    erAleneOmOmsorg?: boolean;
    person: FpPersonopplysningerDto_fpoversikt;
    dekningsgrad: Dekningsgrad;
    arbeidsforhold: EksternArbeidsforholdDto_fpoversikt[];
} & ComponentProps<typeof FordelingSteg>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'steps/FordelingSteg',
    component: FordelingSteg,
    decorators: [withQueryClient],
    render: ({ gåTilNesteSide, søkersituasjon, annenForelder, barnet, dekningsgrad, ...rest }) => {
        return (
            <MemoryRouter initialEntries={[SøknadRoutes.FORDELING]}>
                <FpDataContext
                    onDispatch={gåTilNesteSide}
                    initialState={{
                        [ContextDataType.SØKERSITUASJON]: søkersituasjon,
                        [ContextDataType.OM_BARNET]: barnet,
                        [ContextDataType.ARBEIDSFORHOLD_OG_INNTEKT]: {
                            harJobbetSomFrilans: false,
                            harJobbetSomSelvstendigNæringsdrivende: false,
                        },
                        [ContextDataType.ANNEN_FORELDER]: annenForelder,
                        [ContextDataType.PERIODE_MED_FORELDREPENGER]: dekningsgrad,
                    }}
                >
                    <FordelingSteg {...rest} />
                </FpDataContext>
            </MemoryRouter>
        );
    },
});

//ALENEOMSORG

const DEFAULT_STØNADSKONTO = {
    kontoer: [],
    minsteretter: {
        farRundtFødsel: 0,
        toTette: 0,
    },
} satisfies KontoBeregningDto;

export const MorAleneomsorgDekning80EttBarnFør1Okt2021 = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': {
                        kontoer: [
                            {
                                konto: 'FORELDREPENGER',
                                dager: 280,
                            },
                            {
                                konto: 'FORELDREPENGER_FØR_FØDSEL',
                                dager: 15,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 0,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                    '100': DEFAULT_STØNADSKONTO,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoKvinne,
        erAleneOmOmsorg: true,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'mor',
        },
        barnet: {
            type: BarnType.FØDT,
            fødselsdatoer: ['2021-09-21'],
            antallBarn: 1,
            termindato: '2021-09-24',
        },
        annenForelder: {
            fnr: '1',
            fornavn: 'Hans',
            etternavn: 'Utvikler',
            kanIkkeOppgis: false,
            erAleneOmOmsorg: true,
            datoForAleneomsorg: '2021-09-21',
        },
        dekningsgrad: '80',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const MorAleneomsorgEttBarnPrematurFødsel = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'FORELDREPENGER',
                                dager: 294,
                            },
                            {
                                konto: 'FORELDREPENGER_FØR_FØDSEL',
                                dager: 15,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 10,
                            toTette: 0,
                        },
                        tillegg: {
                            prematur: 64,
                            flerbarn: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoKvinne,
        erAleneOmOmsorg: true,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'mor',
        },
        barnet: {
            type: BarnType.FØDT,
            fødselsdatoer: ['2023-09-21'],
            antallBarn: 1,
            termindato: '2023-12-20',
        },
        annenForelder: {
            fnr: '1',
            fornavn: 'Hans',
            etternavn: 'Utvikler',
            erAleneOmOmsorg: true,
            datoForAleneomsorg: '2023-09-21',
            kanIkkeOppgis: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const MorAleneomsorgAdopsjonTrillinger = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'FORELDREPENGER',
                                dager: 460,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 0,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoKvinne,
        erAleneOmOmsorg: true,
        søkersituasjon: {
            situasjon: 'adopsjon',
            rolle: 'mor',
        },
        barnet: {
            type: BarnType.ADOPTERT_STEBARN,
            fødselsdatoer: ['2024-02-21'],
            antallBarn: 3,
            adopsjonsdato: '2024-02-21',
        },
        annenForelder: {
            kanIkkeOppgis: true,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const FarMedmorAleneomsorgFødtTvillinger = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'FORELDREPENGER',
                                dager: 385,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 10,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoMann,
        erAleneOmOmsorg: true,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        barnet: {
            type: BarnType.FØDT,
            fødselsdatoer: ['2023-09-21'],
            antallBarn: 2,
            termindato: '2023-09-21',
        },
        annenForelder: {
            fnr: '1',
            fornavn: 'Hanne',
            etternavn: 'Utvikler',
            erAleneOmOmsorg: true,
            datoForAleneomsorg: '2023-09-23',
            kanIkkeOppgis: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const FarMedmorAleneomsorgFødtFireBarnFør1Okt2021 = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'FORELDREPENGER',
                                dager: 460,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 0,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoMann,
        erAleneOmOmsorg: true,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        barnet: {
            type: BarnType.FØDT,
            fødselsdatoer: ['2021-09-21'],
            antallBarn: 4,
            termindato: '2021-09-21',
        },
        annenForelder: {
            fnr: '1',
            fornavn: 'Hanne',
            etternavn: 'Utvikler',
            erAleneOmOmsorg: true,
            datoForAleneomsorg: '2021-09-21',
            kanIkkeOppgis: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const FarMedmorAleneomsorgFødtTreBarnFørWLB = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'FORELDREPENGER',
                                dager: 460,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 0,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoMann,
        erAleneOmOmsorg: true,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        barnet: {
            type: BarnType.FØDT,
            fødselsdatoer: ['2022-07-21'],
            antallBarn: 3,
            termindato: '2022-07-21',
        },
        annenForelder: {
            fnr: '1',
            fornavn: 'Hanne',
            etternavn: 'Utvikler',
            erAleneOmOmsorg: true,
            datoForAleneomsorg: '2022-09-21',
            kanIkkeOppgis: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const FarMedmorAleneomsorgEttBarnTerminEtterWLB = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'FORELDREPENGER',
                                dager: 230,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 10,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoMann,
        erAleneOmOmsorg: true,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        barnet: {
            type: BarnType.UFØDT,
            antallBarn: 3,
            termindato: '2024-07-21',
        },
        annenForelder: {
            fnr: '1',
            erAleneOmOmsorg: true,
            fornavn: 'Hanne',
            etternavn: 'Utvikler',
            datoForAleneomsorg: '2024-09-21',
            kanIkkeOppgis: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const FarMedmorAleneomsorgPrematurtFødtBarn = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'FORELDREPENGER',
                                dager: 273,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 0,
                            toTette: 0,
                        },
                        tillegg: {
                            prematur: 64,
                            flerbarn: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoMann,
        erAleneOmOmsorg: true,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        barnet: {
            type: BarnType.FØDT,
            antallBarn: 1,
            fødselsdatoer: ['2024-01-21'],
            termindato: '2024-04-21',
        },
        annenForelder: {
            fnr: '1',
            fornavn: 'Hanne',
            etternavn: 'Utvikler',
            erAleneOmOmsorg: true,
            datoForAleneomsorg: '2024-01-21',
            kanIkkeOppgis: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const FarMedmorAleneomsorgAdopsjonFireBarn = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'FORELDREPENGER',
                                dager: 460,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 0,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoMann,
        erAleneOmOmsorg: true,
        søkersituasjon: {
            situasjon: 'adopsjon',
            rolle: 'far',
        },
        barnet: {
            type: BarnType.ADOPTERT_ANNET_BARN,
            fødselsdatoer: ['2021-08-21'],
            antallBarn: 4,
            adopsjonsdato: '2021-08-23',
        },
        annenForelder: {
            fnr: '1',
            fornavn: 'Hanne',
            etternavn: 'Utvikler',
            erAleneOmOmsorg: true,
            datoForAleneomsorg: '2024-01-21',
            kanIkkeOppgis: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

//DELT UTTAK
export const MorDeltUttakEttBarnPrematurFødsel = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'MØDREKVOTE',
                                dager: 75,
                            },
                            {
                                konto: 'FEDREKVOTE',
                                dager: 75,
                            },
                            {
                                konto: 'FELLESPERIODE',
                                dager: 100,
                            },
                            {
                                konto: 'FORELDREPENGER_FØR_FØDSEL',
                                dager: 15,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 10,
                            toTette: 0,
                        },
                        tillegg: {
                            prematur: 65,
                            flerbarn: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoKvinne,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'mor',
        },
        barnet: {
            type: BarnType.FØDT,
            fødselsdatoer: ['2023-09-21'],
            antallBarn: 1,
            termindato: '2023-12-21',
        },
        annenForelder: {
            erAleneOmOmsorg: false,
            fornavn: 'Hans',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: true,
            kanIkkeOppgis: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const MorDeltUttakEttBarnetter1Juli2024Med80ProsentDekning = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': {
                        kontoer: [
                            {
                                konto: 'MØDREKVOTE',
                                dager: 95,
                            },
                            {
                                konto: 'FEDREKVOTE',
                                dager: 95,
                            },
                            {
                                konto: 'FELLESPERIODE',
                                dager: 101,
                            },
                            {
                                konto: 'FORELDREPENGER_FØR_FØDSEL',
                                dager: 15,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 10,
                            toTette: 0,
                        },
                        tillegg: {
                            prematur: 0,
                            flerbarn: 0,
                        },
                    } satisfies KontoBeregningDto,
                    '100': DEFAULT_STØNADSKONTO,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoKvinne,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'mor',
        },
        barnet: {
            type: BarnType.UFØDT,
            antallBarn: 1,
            termindato: '2024-08-21',
        },
        annenForelder: {
            fornavn: 'Petter',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: true,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
        dekningsgrad: '80',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const MorDeltUttakEttBarnTermin = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'MØDREKVOTE',
                                dager: 75,
                            },
                            {
                                konto: 'FEDREKVOTE',
                                dager: 75,
                            },
                            {
                                konto: 'FELLESPERIODE',
                                dager: 80,
                            },
                            {
                                konto: 'FORELDREPENGER_FØR_FØDSEL',
                                dager: 15,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 10,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoKvinne,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'mor',
        },
        barnet: {
            type: BarnType.UFØDT,
            antallBarn: 1,
            termindato: '2024-06-21',
        },
        annenForelder: {
            fornavn: 'Hans',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: true,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const MorDeltUttakTvillingerFødt = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'MØDREKVOTE',
                                dager: 75,
                            },
                            {
                                konto: 'FEDREKVOTE',
                                dager: 75,
                            },
                            {
                                konto: 'FELLESPERIODE',
                                dager: 165,
                            },
                            {
                                konto: 'FORELDREPENGER_FØR_FØDSEL',
                                dager: 15,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 10,
                            toTette: 0,
                        },
                        tillegg: {
                            prematur: 0,
                            flerbarn: 85,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoKvinne,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'mor',
        },
        barnet: {
            type: BarnType.FØDT,
            antallBarn: 2,
            fødselsdatoer: ['2024-02-21'],
            termindato: '2024-02-21',
        },
        annenForelder: {
            fornavn: 'Hans',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: true,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const MorDeltUttakFarSøkteMorsKvoteOgFellesperiode = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => HttpResponse.json(uttaksplanFar)),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'MØDREKVOTE',
                                dager: 75,
                            },
                            {
                                konto: 'FEDREKVOTE',
                                dager: 75,
                            },
                            {
                                konto: 'FELLESPERIODE',
                                dager: 80,
                            },
                            {
                                konto: 'FORELDREPENGER_FØR_FØDSEL',
                                dager: 15,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 10,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoKvinne,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'mor',
        },
        barnet: {
            type: BarnType.UFØDT,
            antallBarn: 1,
            termindato: '2024-07-21',
        },
        annenForelder: {
            fornavn: 'Hans',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: true,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const FarMedmorSøkerDeltUttakEttBarnFødtFør1Okt2021 = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'MØDREKVOTE',
                                dager: 75,
                            },
                            {
                                konto: 'FEDREKVOTE',
                                dager: 75,
                            },
                            {
                                konto: 'FELLESPERIODE',
                                dager: 80,
                            },
                            {
                                konto: 'FORELDREPENGER_FØR_FØDSEL',
                                dager: 15,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 0,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoMann,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        barnet: {
            type: BarnType.FØDT,
            antallBarn: 1,
            fødselsdatoer: ['2021-07-21'],
            termindato: '2021-07-21',
        },
        annenForelder: {
            fornavn: 'Hanne',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: true,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const FarMedmorSøkerDeltUttakTrillingerFødtFørWLB = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'MØDREKVOTE',
                                dager: 75,
                            },
                            {
                                konto: 'FEDREKVOTE',
                                dager: 75,
                            },
                            {
                                konto: 'FELLESPERIODE',
                                dager: 370,
                            },
                            {
                                konto: 'FORELDREPENGER_FØR_FØDSEL',
                                dager: 15,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 0,
                            toTette: 0,
                        },
                        tillegg: {
                            prematur: 0,
                            flerbarn: 230,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoMann,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        barnet: {
            type: BarnType.FØDT,
            antallBarn: 3,
            fødselsdatoer: ['2022-07-21'],
            termindato: '2022-07-21',
        },
        annenForelder: {
            fornavn: 'Hanne',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: true,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const FarMedmorSøkerDeltUttakFireBarnTerminEtterWLB = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'MØDREKVOTE',
                                dager: 75,
                            },
                            {
                                konto: 'FEDREKVOTE',
                                dager: 75,
                            },
                            {
                                konto: 'FELLESPERIODE',
                                dager: 370,
                            },
                            {
                                konto: 'FORELDREPENGER_FØR_FØDSEL',
                                dager: 15,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 10,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoMann,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        barnet: {
            type: BarnType.UFØDT,
            antallBarn: 4,
            termindato: dayjs().subtract(2, 'months').format(ISO_DATE_FORMAT),
        },
        annenForelder: {
            fornavn: 'Hanne',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: true,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const FarMedmorSøkerDeltUttakEttBarnFødtPrematurt = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'MØDREKVOTE',
                                dager: 75,
                            },
                            {
                                konto: 'FEDREKVOTE',
                                dager: 75,
                            },
                            {
                                konto: 'FELLESPERIODE',
                                dager: 100,
                            },
                            {
                                konto: 'FORELDREPENGER_FØR_FØDSEL',
                                dager: 15,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 10,
                            toTette: 0,
                        },
                        tillegg: {
                            flerbarn: 0,
                            prematur: 64,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoMann,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        barnet: {
            type: BarnType.FØDT,
            antallBarn: 1,
            fødselsdatoer: ['2024-02-21'],
            termindato: '2024-05-21',
        },
        annenForelder: {
            fornavn: 'Hanne',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: true,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const FarSøkerDerMorHarTattUtFedrekvoteOgFellesperiode = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => HttpResponse.json(uttaksplanMor)),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'MØDREKVOTE',
                                dager: 75,
                            },
                            {
                                konto: 'FEDREKVOTE',
                                dager: 75,
                            },
                            {
                                konto: 'FELLESPERIODE',
                                dager: 80,
                            },
                            {
                                konto: 'FORELDREPENGER_FØR_FØDSEL',
                                dager: 15,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 10,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoMann,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        barnet: {
            type: BarnType.FØDT,
            antallBarn: 1,
            fødselsdatoer: ['2024-02-21'],
            termindato: '2024-02-21',
        },
        annenForelder: {
            fornavn: 'Hanne',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: true,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const FarSøkerAdopsjonToBarn = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'MØDREKVOTE',
                                dager: 95,
                            },
                            {
                                konto: 'FEDREKVOTE',
                                dager: 95,
                            },
                            {
                                konto: 'FELLESPERIODE',
                                dager: 90,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 0,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoMann,
        søkersituasjon: {
            situasjon: 'adopsjon',
            rolle: 'far',
        },
        barnet: {
            type: BarnType.ADOPTERT_STEBARN,
            antallBarn: 2,
            fødselsdatoer: ['2024-02-21'],
            adopsjonsdato: '2024-02-21',
        },
        annenForelder: {
            fornavn: 'Hanne',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: true,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const MorSøkerAdopsjonTreBarnFraUtlandetFør1Okt2021Dekningsgrad80 = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': {
                        kontoer: [
                            {
                                konto: 'MØDREKVOTE',
                                dager: 95,
                            },
                            {
                                konto: 'FEDREKVOTE',
                                dager: 95,
                            },
                            {
                                konto: 'FELLESPERIODE',
                                dager: 370,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 0,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                    '100': DEFAULT_STØNADSKONTO,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoMann,
        søkersituasjon: {
            situasjon: 'adopsjon',
            rolle: 'mor',
        },
        barnet: {
            type: BarnType.ADOPTERT_ANNET_BARN,
            antallBarn: 3,
            fødselsdatoer: ['2021-02-21'],
            adopsjonsdato: '2021-02-21',
            ankomstdato: '2021-05-21',
        },
        annenForelder: {
            fornavn: 'Hans',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: true,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
        dekningsgrad: '80',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

//DELT UTTAK EØS

export const MorSøkerFarHarRettIEØSTerminDekningsgrad80 = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': {
                        kontoer: [
                            {
                                konto: 'MØDREKVOTE',
                                dager: 95,
                            },
                            {
                                konto: 'FEDREKVOTE',
                                dager: 95,
                            },
                            {
                                konto: 'FELLESPERIODE',
                                dager: 90,
                            },
                            {
                                konto: 'FORELDREPENGER_FØR_FØDSEL',
                                dager: 15,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 10,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                    '100': DEFAULT_STØNADSKONTO,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoKvinne,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'mor',
        },
        barnet: {
            type: BarnType.UFØDT,
            antallBarn: 1,
            termindato: '2024-07-21',
        },
        annenForelder: {
            fornavn: 'Hans',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: false,
            harOppholdtSegIEØS: true,
            harRettPåForeldrepengerIEØS: true,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
        dekningsgrad: '80',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const FarMedmorSøkerMorHarRettIEØSAdopsjon = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'MØDREKVOTE',
                                dager: 95,
                            },
                            {
                                konto: 'FEDREKVOTE',
                                dager: 95,
                            },
                            {
                                konto: 'FELLESPERIODE',
                                dager: 90,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 0,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoMann,
        søkersituasjon: {
            situasjon: 'adopsjon',
            rolle: 'far',
        },
        barnet: {
            type: BarnType.ADOPTERT_STEBARN,
            antallBarn: 1,
            adopsjonsdato: '2024-02-21',
            fødselsdatoer: ['2024-02-21'],
        },
        annenForelder: {
            fornavn: 'Hanne',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: false,
            harOppholdtSegIEØS: true,
            harRettPåForeldrepengerIEØS: true,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

//KUN EN HAR RETT

export const BareMorHarRettTermin = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'FORELDREPENGER',
                                dager: 230,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 15,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoKvinne,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'mor',
        },
        barnet: {
            type: BarnType.UFØDT,
            antallBarn: 1,
            termindato: '2024-07-21',
        },
        annenForelder: {
            fornavn: 'Hans',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: false,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const BareMorHarRettAdopsjon = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'FORELDREPENGER',
                                dager: 230,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 0,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoKvinne,
        søkersituasjon: {
            situasjon: 'adopsjon',
            rolle: 'mor',
        },
        barnet: {
            type: BarnType.ADOPTERT_ANNET_BARN,
            antallBarn: 1,
            adopsjonsdato: '2022-08-21',
            fødselsdatoer: ['2022-01-01'],
        },
        annenForelder: {
            fornavn: 'Hans',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: false,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const BareFarHarRettOgMorErUførTermin4Barn = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'FORELDREPENGER',
                                dager: 155,
                            },
                            {
                                konto: 'AKTIVITETSFRI_KVOTE',
                                dager: 375,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 10,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoMann,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        barnet: {
            type: BarnType.UFØDT,
            antallBarn: 4,
            termindato: dayjs().subtract(2, 'months').format(ISO_DATE_FORMAT),
        },
        annenForelder: {
            fornavn: 'Hanne',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: false,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
            erMorUfør: true,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const BareFarHarRettOgMorErIkkeUførFødtBarn = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'FORELDREPENGER',
                                dager: 210,
                            },
                            {
                                konto: 'AKTIVITETSFRI_KVOTE',
                                dager: 40,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 10,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoMann,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        barnet: {
            type: BarnType.FØDT,
            antallBarn: 1,
            fødselsdatoer: ['2024-01-21'],
            termindato: '2024-01-21',
        },
        annenForelder: {
            fornavn: 'Hanne',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: false,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
            erMorUfør: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const BareFarHarRettTvillingerFødtFør1Okt2021 = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'FORELDREPENGER',
                                dager: 285,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 0,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoMann,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        barnet: {
            type: BarnType.FØDT,
            antallBarn: 2,
            fødselsdatoer: ['2021-07-21'],
            termindato: '2021-07-21',
        },
        annenForelder: {
            fornavn: 'Hanne',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: false,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
            erMorUfør: true,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});

export const BareFarHarRettAdopsjonMorErUfør = meta.story({
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })),
            http.post(API_URLS.konto, () =>
                HttpResponse.json({
                    '80': DEFAULT_STØNADSKONTO,
                    '100': {
                        kontoer: [
                            {
                                konto: 'FORELDREPENGER',
                                dager: 125,
                            },
                            {
                                konto: 'AKTIVITETSFRI_KVOTE',
                                dager: 75,
                            },
                        ],
                        minsteretter: {
                            farRundtFødsel: 10,
                            toTette: 0,
                        },
                    } satisfies KontoBeregningDto,
                }),
            ),
        );
    },

    args: {
        person: søkerInfoMann,
        søkersituasjon: {
            situasjon: 'adopsjon',
            rolle: 'far',
        },
        barnet: {
            type: BarnType.ADOPTERT_STEBARN,
            antallBarn: 1,
            fødselsdatoer: ['2024-02-21'],
            adopsjonsdato: '2024-02-21',
        },
        annenForelder: {
            fornavn: 'Hanne',
            etternavn: 'Utvikler',
            fnr: '1212121313',
            harRettPåForeldrepengerINorge: false,
            erMorUfør: true,
            kanIkkeOppgis: false,
            erAleneOmOmsorg: false,
        },
        dekningsgrad: '100',
        arbeidsforhold: [],
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: action('button-click'),
    },
});
