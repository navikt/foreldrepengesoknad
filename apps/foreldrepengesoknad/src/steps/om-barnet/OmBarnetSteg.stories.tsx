import { API_URLS } from 'api/queries';
import { Action, AdopsjonFraPlanlegger, ContextDataType, FpDataContext } from 'appData/FpDataContext';
import { SøknadRoutes } from 'appData/routes';
import { HttpResponse, http } from 'msw';
import { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';
import { annenPartVedtak } from 'storybookData/annenPartVedtak';
import { AnnenForelder } from 'types/AnnenForelder';
import { VedleggDataType } from 'types/VedleggDataType';

import { BarnType } from '@navikt/fp-constants';
import { Barn, FpPersonopplysningerDto_fpoversikt, SøkersituasjonFp } from '@navikt/fp-types';
import { withQueryClient } from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { OmBarnetSteg } from './OmBarnetSteg';

const promiseAction = () => () => {
    action('button-click')();
    return Promise.resolve();
};

const defaultSøkerinfo = {
    fnr: '1',
    navn: {
        fornavn: 'TALENTFULL',
        etternavn: 'MYGG',
    },
    kjønn: 'K',
    fødselsdato: '1978-04-19',
    erGift: false,
    barn: [
        {
            fnr: '21091981146',
            fødselsdato: '2021-03-15',
            annenPart: {
                fnr: '12038517080',
                fødselsdato: '1985-03-12',
                navn: { fornavn: 'LEALAUS', etternavn: 'BÆREPOSE' },
            },
            navn: {
                fornavn: 'KLØKTIG',
                etternavn: 'MIDTPUNKT',
            },
            kjønn: 'M',
        },
        {
            fnr: '31091981146',
            fødselsdato: '2022-08-02',
            annenPart: {
                fnr: '12038517080',
                fødselsdato: '1985-03-12',
                navn: { fornavn: 'LEALAUS', etternavn: 'BÆREPOSE' },
            },
            navn: {
                fornavn: 'SNILT',
                etternavn: 'MIDTPUNKT',
            },
            kjønn: 'M',
        },
        {
            fnr: '31091981147',
            fødselsdato: '2022-08-02',
            annenPart: {
                fnr: '12038517080',
                fødselsdato: '1985-03-12',
                navn: { fornavn: 'LEALAUS', etternavn: 'BÆREPOSE' },
            },
            navn: {
                fornavn: 'LYST',
                etternavn: 'MIDTPUNKT',
            },
            kjønn: 'M',
        },
    ],
    arbeidsforhold: [],
    frilansoppdrag: [],
    selvstendigNæring: [],
} satisfies FpPersonopplysningerDto_fpoversikt;

type StoryArgs = {
    søkersituasjon?: SøkersituasjonFp;
    barn?: Barn;
    gåTilNesteSide?: (action: Action) => void;
    annenForelder?: AnnenForelder;
    adopsjonFraPlanlegger?: AdopsjonFraPlanlegger;
    vedlegg?: VedleggDataType;
} & ComponentProps<typeof OmBarnetSteg>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'steps/OmBarnetSteg',
    component: OmBarnetSteg,
    decorators: [withQueryClient],
    beforeEach({ msw }) {
        msw.use(http.post(API_URLS.uttaksplan, () => new HttpResponse(null, { status: 204 })));
    },
    render: ({
        søkersituasjon = {
            situasjon: 'fødsel',
            rolle: 'mor',
        },
        barn,
        gåTilNesteSide = action('button-click'),
        annenForelder = { kanIkkeOppgis: true },
        adopsjonFraPlanlegger,
        vedlegg,
        ...rest
    }) => {
        return (
            <MemoryRouter initialEntries={[SøknadRoutes.OM_BARNET]}>
                <FpDataContext
                    onDispatch={gåTilNesteSide}
                    initialState={{
                        [ContextDataType.SØKERSITUASJON]: søkersituasjon,
                        [ContextDataType.OM_BARNET]: barn,
                        [ContextDataType.ANNEN_FORELDER]: annenForelder,
                        [ContextDataType.ADOPSJON_FRA_PLANLEGGER]: adopsjonFraPlanlegger,
                        [ContextDataType.VEDLEGG]: vedlegg,
                    }}
                >
                    <OmBarnetSteg {...rest} />
                </FpDataContext>
            </MemoryRouter>
        );
    },
});

export const MorFødsel = meta.story({
    args: {
        søkerInfo: defaultSøkerinfo,
        søknadGjelderNyttBarn: true,
        mellomlagreSøknadOgNaviger: promiseAction(),
        avbrytSøknad: () => action('button-click'),
        barn: undefined,
    },
});

export const FarFødsel = meta.story({
    args: {
        ...MorFødsel.input.args,
        søkerInfo: { ...defaultSøkerinfo, kjønn: 'M' },
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
    },
});

export const MedmorFødsel = meta.story({
    args: {
        ...MorFødsel.input.args,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'medmor',
        },
    },
});

export const ForAdopsjon = meta.story({
    args: {
        ...MorFødsel.input.args,
        søkersituasjon: {
            situasjon: 'adopsjon',
            rolle: 'mor',
        },
    },
});

export const AdopsjonFraPlanleggeren = meta.story({
    args: {
        ...ForAdopsjon.input.args,
        adopsjonFraPlanlegger: {
            adopsjonsdato: '2026-05-05',
            fødselsdatoer: ['2024-01-10'],
            antallBarn: 1,
        },
    },
});

export const RegistrertBarnFødselFar = meta.story({
    args: {
        ...MorFødsel.input.args,
        søknadGjelderNyttBarn: false,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'far',
        },
        barn: {
            antallBarn: 1,
            fnr: ['21091981146'],
            fødselsdatoer: ['2021-03-15'],
            type: BarnType.FØDT,
        },
    },
});

export const RegistrertBarnFødselMor = meta.story({
    args: {
        ...MorFødsel.input.args,
        søknadGjelderNyttBarn: false,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'mor',
        },
        barn: {
            antallBarn: 2,
            fnr: ['31091981146', '31091981147'],
            fødselsdatoer: ['2022-08-02', '2022-08-02'],
            type: BarnType.FØDT,
        },
    },
});

export const RegistrertBarnAdopsjonMor = meta.story({
    args: {
        ...MorFødsel.input.args,
        søknadGjelderNyttBarn: false,
        søkersituasjon: {
            situasjon: 'adopsjon',
            rolle: 'mor',
        },
        barn: {
            antallBarn: 1,
            fnr: ['21091981146'],
            fødselsdatoer: ['2021-03-15'],
            type: BarnType.FØDT,
        },
    },
});

export const RegistrertBarnTrillingerDerEnErDød = meta.story({
    args: {
        ...MorFødsel.input.args,
        søknadGjelderNyttBarn: false,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'mor',
        },
        barn: {
            antallBarn: 3,
            fnr: ['21091981146', '31091981147', '31091981148'],
            fødselsdatoer: ['2023-01-02'],
            type: BarnType.FØDT,
        },
        søkerInfo: {
            fnr: '21430354032',
            navn: {
                fornavn: 'Hes',
                etternavn: 'Mandagsbil',
            },
            kjønn: 'K',
            fødselsdato: '2003-03-21',
            erGift: false,
            barn: [
                {
                    fnr: '21091981146',
                    fødselsdato: '2023-03-01',
                    annenPart: {
                        fnr: '12038517080',
                        fødselsdato: '1985-03-12',
                        navn: { fornavn: 'LEALAUS', etternavn: 'BÆREPOSE' },
                    },
                    navn: {
                        fornavn: 'KLØKTIG',
                        etternavn: 'MIDTPUNKT',
                    },
                    kjønn: 'M',
                },
                {
                    fnr: '31091981147',
                    fødselsdato: '2023-03-02',
                    annenPart: {
                        fnr: '12038517080',
                        fødselsdato: '1985-03-12',
                        navn: { fornavn: 'LEALAUS', etternavn: 'BÆREPOSE' },
                    },
                    navn: {
                        fornavn: 'SNILT',
                        etternavn: 'MIDTPUNKT',
                    },
                    kjønn: 'M',
                },
                {
                    fnr: '31091981148',
                    fødselsdato: '2023-03-01',
                    dødsdato: '2023-03-02',
                    annenPart: {
                        fnr: '12038517080',
                        fødselsdato: '1985-03-12',
                        navn: { fornavn: 'LEALAUS', etternavn: 'BÆREPOSE' },
                    },
                    navn: {
                        fornavn: 'LYST',
                        etternavn: 'MIDTPUNKT',
                    },
                    kjønn: 'M',
                },
            ],
            arbeidsforhold: [
                {
                    arbeidsgiverId: '896929119',
                    arbeidsgiverIdType: 'orgnr',
                    arbeidsgiverNavn: 'SAUEFABRIKK',
                    stillingsprosent: 100,
                    fom: '2017-03-24',
                },
                {
                    arbeidsgiverId: '896929119',
                    arbeidsgiverIdType: 'orgnr',
                    arbeidsgiverNavn: 'SAUEFABRIKK',
                    stillingsprosent: 100,
                    fom: '2017-03-24',
                },
            ],
            frilansoppdrag: [],
            selvstendigNæring: [],
        },
    },
});

export const SøknadPåUregistrertBarnSomErFødt = meta.story({
    args: {
        ...MorFødsel.input.args,
        søknadGjelderNyttBarn: false,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'mor',
        },
        barn: {
            antallBarn: 1,
            fnr: undefined,
            fødselsdatoer: ['2023-01-02'],
            type: BarnType.FØDT,
        },
        søkerInfo: { ...defaultSøkerinfo, barn: [] },
    },
});

export const FarFødselMorHarVedtak = meta.story({
    args: {
        ...MorFødsel.input.args,
        søknadGjelderNyttBarn: false,
        søkersituasjon: {
            situasjon: 'fødsel',
            rolle: 'mor',
        },
        barn: {
            antallBarn: 1,
            fnr: ['19522278338'],
            fødselsdatoer: ['2022-08-17'],
            type: BarnType.FØDT,
        },
        annenForelder: {
            fnr: '27438445248',
            fornavn: 'Eline',
            etternavn: 'Ilder',
            erAleneOmOmsorg: false,
            kanIkkeOppgis: false,
        },
        søkerInfo: {
            ...defaultSøkerinfo,
            barn: [
                {
                    fnr: '19522278338',
                    navn: {
                        fornavn: 'Ole',
                        etternavn: 'Duck',
                    },
                    kjønn: 'M',
                    fødselsdato: '2022-08-17',
                    annenPart: {
                        fnr: '27438445248',
                        navn: {
                            fornavn: 'Eline',
                            etternavn: 'Ilder',
                        },
                        fødselsdato: '1993-06-13',
                    },
                },
            ],
        },
    },

    beforeEach({ msw }) {
        msw.use(http.post(API_URLS.uttaksplan, () => HttpResponse.json(annenPartVedtak)));
    },
});

export const RegistrertBarnMedTermindatoFraTidligereSøknad = meta.story({
    args: FarFødselMorHarVedtak.input.args,
    beforeEach({ msw }) {
        msw.use(
            http.post(API_URLS.uttaksplan, () =>
                HttpResponse.json({
                    ...annenPartVedtak,
                    perioder: [
                        {
                            fom: '2022-12-12',
                            tom: '2023-02-17',
                            søker: { forelder: 'MOR', kontoType: 'MØDREKVOTE', flerbarnsdager: false },
                        },
                    ],
                }),
            ),
        );
    },
});
