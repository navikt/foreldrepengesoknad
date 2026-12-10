import { Action, FpDataContext } from 'appData/FpDataContext';
import { SøknadRoutes } from 'appData/routes';
import { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { action } from 'storybook/actions';

import {
    BehandlingTilstand_fpoversikt,
    FpBarnDto_fpoversikt,
    FpPersonopplysningerDto_fpoversikt,
    FpSak_fpoversikt,
} from '@navikt/fp-types';
import { withQueryClient } from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { Forside } from './Forside';

const promiseAction = () => () => {
    action('button-click')();
    return Promise.resolve();
};

const defaultPerson = {
    fnr: '1',
    navn: {
        fornavn: 'TALENTFULL',
        etternavn: 'MYGG',
    },
    kjønn: 'K',
    fødselsdato: '1978-04-19',
    erGift: false,
    barn: [],
    arbeidsforhold: [],
    frilansoppdrag: [],
    selvstendigNæring: [],
} satisfies FpPersonopplysningerDto_fpoversikt;

interface SakInfo {
    kanSøkeOmEndring: boolean;
    gjelderAdopsjon: boolean;
    antallBarn: number;
    sakErAvsluttet: boolean;
    åpenbehandlingTilstand?: BehandlingTilstand_fpoversikt;
    fødselsdato?: string;
    termindato?: string;
    omsorgsovertakelse?: string;
}

const getSakMedTvillinger = (barnFnr: string[]): FpSak_fpoversikt => {
    const barna = barnFnr.map((fnrBarn) => {
        return { fnr: fnrBarn };
    });
    return { ...sakMedTvillinger, barn: barna };
};

const getSak = (sakinfo: SakInfo): FpSak_fpoversikt => {
    return {
        dekningsgrad: 'HUNDRE',
        familiehendelse: {
            fødselsdato: sakinfo.fødselsdato,
            omsorgsovertakelse: sakinfo.omsorgsovertakelse,
            antallBarn: sakinfo.antallBarn,
            termindato: sakinfo.termindato,
        },
        forelder: 'MOR',
        gjeldendeVedtak: { perioder: [] },
        harAnnenForelderTilsvarendeRettEØS: false,
        gjelderAdopsjon: sakinfo.gjelderAdopsjon,
        kanSøkeOmEndring: sakinfo.kanSøkeOmEndring,
        morUføretrygd: false,
        rettighetType: 'BEGGE_RETT',
        sakAvsluttet: sakinfo.sakErAvsluttet,
        sakTilhørerMor: true,
        saksnummer: '123456',
        ønskerJustertUttakVedFødsel: false,
        oppdatertTidspunkt: '2022-05-06',
        åpenBehandling:
            sakinfo.åpenbehandlingTilstand === undefined
                ? undefined
                : {
                      tilstand: sakinfo.åpenbehandlingTilstand,
                      søknadsperioder: [],
                  },
        annenPart: {
            fnr: '123456789',
        },
    };
};

const getSøkerinfoMedBarn = (barna: FpBarnDto_fpoversikt[]): FpPersonopplysningerDto_fpoversikt => {
    return { ...defaultPerson, barn: barna };
};

const dato = '2022-12-06';
const datoAdopsjon = '2022-12-08';

const levendeBarn = {
    fnr: '1',
    navn: {
        fornavn: 'Oriental',
        etternavn: 'Bokhylle',
    },
    fødselsdato: dato,
    kjønn: 'K',
} satisfies FpBarnDto_fpoversikt;

const dødtBarn = {
    ...levendeBarn,
    dødsdato: '2022-12-07',
} satisfies FpBarnDto_fpoversikt;

const levendeTvilling = {
    fnr: '2',
    navn: {
        fornavn: 'Vakker',
        etternavn: 'Bokhylle',
    },
    fødselsdato: dato,
    kjønn: 'K',
} satisfies FpBarnDto_fpoversikt;

const dødTvilling = { ...levendeTvilling, dødsdato: '2022-12-07' };

const dødfødtBarn = {
    fødselsdato: dato,
    dødsdato: dato,
    kjønn: 'K',
    fnr: '2',
    navn: {
        fornavn: 'Vakker',
        etternavn: 'Bokhylle',
    },
} satisfies FpBarnDto_fpoversikt;

const sakErIkkeAvsluttet = false;

const ettBarn = {
    fnr: '3',
    navn: {
        fornavn: 'Evig',
        mellomnavn: 'Lykkelig',
        etternavn: 'Vår',
    },
    fødselsdato: dato,
    kjønn: 'M',
} satisfies FpBarnDto_fpoversikt;

const annetBarnSammeDato = { ...ettBarn, navn: { ...ettBarn.navn, mellomnavn: undefined, fornavn: 'Grønn' }, fnr: '4' };
const tredjeBarnSammeDato = {
    ...ettBarn,
    navn: { ...ettBarn.navn, mellomnavn: undefined, fornavn: 'Sommerlig' },
    fnr: '5',
};

const sakOpprettetFødsel = getSak({
    kanSøkeOmEndring: true,
    gjelderAdopsjon: false,
    antallBarn: 1,
    sakErAvsluttet: sakErIkkeAvsluttet,
    fødselsdato: dato,
});

const sakUnderBehandlingTermin = getSak({
    kanSøkeOmEndring: false,
    gjelderAdopsjon: false,
    antallBarn: 1,
    sakErAvsluttet: sakErIkkeAvsluttet,
    termindato: '2024-06-28',
    åpenbehandlingTilstand: 'UNDER_BEHANDLING',
});
const erEndringssøknadUnderBehandlingAdopsjon = getSak({
    kanSøkeOmEndring: true,
    gjelderAdopsjon: true,
    antallBarn: 1,
    sakErAvsluttet: false,
    omsorgsovertakelse: datoAdopsjon,
    fødselsdato: dato,
    åpenbehandlingTilstand: 'UNDER_BEHANDLING',
});
const sakAvsluttet = getSak({
    kanSøkeOmEndring: false,
    gjelderAdopsjon: false,
    antallBarn: 1,
    sakErAvsluttet: true,
    fødselsdato: dato,
});

const sakUtenBarnFødsel = getSak({
    kanSøkeOmEndring: true,
    gjelderAdopsjon: false,
    antallBarn: 1,
    sakErAvsluttet: false,
    fødselsdato: dato,
});

const sakEttBarnAdopsjon = getSak({
    kanSøkeOmEndring: true,
    gjelderAdopsjon: true,
    antallBarn: 1,
    sakErAvsluttet: false,
    omsorgsovertakelse: dato,
    fødselsdato: dato,
});

const sakMedTvillinger = getSak({
    kanSøkeOmEndring: false,
    gjelderAdopsjon: false,
    antallBarn: 2,
    sakErAvsluttet: false,
    fødselsdato: dato,
    åpenbehandlingTilstand: 'UNDER_BEHANDLING',
});

const sakMedTrillinger = getSak({
    kanSøkeOmEndring: true,
    gjelderAdopsjon: false,
    antallBarn: 3,
    sakErAvsluttet: false,
    fødselsdato: dato,
});

type StoryArgs = {
    onDispatch?: (action: Action) => void;
} & ComponentProps<typeof Forside>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'pages/Forside',
    component: Forside,
    decorators: [withQueryClient],
    render: ({ onDispatch, ...rest }) => {
        return (
            <MemoryRouter initialEntries={[SøknadRoutes.VELKOMMEN]}>
                <FpDataContext onDispatch={onDispatch}>
                    <Forside {...rest} />
                </FpDataContext>
            </MemoryRouter>
        );
    },
});

export const Default = meta.story({
    args: {
        harGodkjentVilkår: false,
        saker: [],
        søkerInfo: defaultPerson,
        oppdaterSøknadsmetadata: action('button-click'),
        mellomlagreSøknadOgNaviger: promiseAction(),
    },
});

export const HarAlleredeLestOgForstått = meta.story({
    args: {
        ...Default.input.args,
        harGodkjentVilkår: true,
    },
});

export const HarOpprettetFPSakFødselMedBarnetIPDL = meta.story({
    args: {
        ...Default.input.args,
        saker: [sakOpprettetFødsel],
        søkerInfo: getSøkerinfoMedBarn([ettBarn]),
    },
});

export const HarFPSakUnderBehandlingTermin = meta.story({
    args: {
        ...Default.input.args,
        saker: [sakUnderBehandlingTermin],
    },
});

export const HarEndringssøknadUnderBehandlingAdopsjonBarnIPDL = meta.story({
    args: {
        ...Default.input.args,
        saker: [erEndringssøknadUnderBehandlingAdopsjon],
        søkerInfo: getSøkerinfoMedBarn([ettBarn]),
    },
});

export const HarAvsluttetFPSak = meta.story({
    args: {
        ...Default.input.args,
        saker: [sakAvsluttet],
        søkerInfo: getSøkerinfoMedBarn([ettBarn]),
    },
});

export const HarFlereSaker = meta.story({
    args: {
        ...Default.input.args,
        saker: [sakOpprettetFødsel, { ...sakUnderBehandlingTermin, saksnummer: '555555' }],
        søkerInfo: getSøkerinfoMedBarn([ettBarn]),
    },
});

export const HarSakFødselUtenBarnIPDL = meta.story({
    args: {
        ...Default.input.args,
        saker: [sakUtenBarnFødsel],
    },
});

export const HarSakAdopsjonUtenBarnIPDL = meta.story({
    args: {
        ...Default.input.args,
        saker: [sakEttBarnAdopsjon],
    },
});

export const HarSakAdopsjonMedBarnIPDL = meta.story({
    args: {
        ...Default.input.args,
        saker: [sakEttBarnAdopsjon],
        søkerInfo: getSøkerinfoMedBarn([ettBarn]),
    },
});

export const HarSakFødselTvillinger = meta.story({
    args: {
        ...Default.input.args,
        saker: [sakMedTvillinger],
        søkerInfo: getSøkerinfoMedBarn([ettBarn, annetBarnSammeDato]),
    },
});

export const HarSakFødselTrillinger = meta.story({
    args: {
        ...Default.input.args,
        saker: [sakMedTrillinger],
        søkerInfo: getSøkerinfoMedBarn([ettBarn, annetBarnSammeDato, tredjeBarnSammeDato]),
    },
});

export const HarIngenSakerOgEttBarn = meta.story({
    args: {
        ...Default.input.args,
        saker: [],
        søkerInfo: getSøkerinfoMedBarn([levendeBarn]),
    },
});

export const HarIngenSakerOgTvillinger = meta.story({
    args: {
        ...Default.input.args,
        saker: [],
        søkerInfo: getSøkerinfoMedBarn([levendeBarn, levendeTvilling]),
    },
});

export const HarIngenSakerOgEttDødtBarn = meta.story({
    args: {
        ...Default.input.args,
        saker: [],
        søkerInfo: getSøkerinfoMedBarn([dødtBarn]),
    },
});

export const HarIngenSakerOgToDødeTvillinger = meta.story({
    args: {
        ...Default.input.args,
        saker: [],
        søkerInfo: getSøkerinfoMedBarn([dødtBarn, dødTvilling]),
    },
});

export const HarIngenSakerOgEtDødfødtBarn = meta.story({
    args: {
        ...Default.input.args,
        saker: [],
        søkerInfo: getSøkerinfoMedBarn([dødfødtBarn]),
    },
});

export const HarIngenSakerOgToDødfødteBarn = meta.story({
    args: {
        ...Default.input.args,
        saker: [],
        søkerInfo: getSøkerinfoMedBarn([dødfødtBarn, dødfødtBarn]),
    },
});

export const HarIngenSakerMedEnLevendeOgEnDødfødtTvilling = meta.story({
    args: {
        ...Default.input.args,
        saker: [],
        søkerInfo: getSøkerinfoMedBarn([levendeBarn, dødfødtBarn]),
    },
});

export const HarIngenSakerMedEnLevendeOgEnDødTvilling = meta.story({
    args: {
        ...Default.input.args,
        saker: [],
        søkerInfo: getSøkerinfoMedBarn([levendeBarn, dødTvilling]),
    },
});

export const HarSakMedEnLevendeOgEnDødfødtTvilling = meta.story({
    args: {
        ...Default.input.args,
        saker: [sakMedTvillinger],
        søkerInfo: getSøkerinfoMedBarn([levendeBarn, dødfødtBarn]),
    },
});

export const HarSakMedEtDødtBarn = meta.story({
    args: {
        ...Default.input.args,
        saker: [sakOpprettetFødsel],
        søkerInfo: getSøkerinfoMedBarn([dødtBarn]),
    },
});

export const HarSakAdopsjonMedEtDødtBarn = meta.story({
    args: {
        ...Default.input.args,
        saker: [sakEttBarnAdopsjon],
        søkerInfo: getSøkerinfoMedBarn([dødtBarn]),
    },
});

export const HarSakMedOppgittBarnTvillingerAlleLever = meta.story({
    args: {
        ...Default.input.args,
        saker: [getSakMedTvillinger(['1', '2'])],
        søkerInfo: getSøkerinfoMedBarn([levendeBarn, levendeTvilling]),
    },
});

export const HarSakMedOppgittBarnMedEnLevendeOgEnDødfødtTvilling = meta.story({
    args: {
        ...Default.input.args,
        saker: [getSakMedTvillinger(['1'])],
        søkerInfo: getSøkerinfoMedBarn([levendeBarn, dødfødtBarn]),
    },
});

export const HarSakMedTrillingerEnErDød = meta.story({
    args: {
        ...Default.input.args,
        saker: [sakMedTrillinger],
        søkerInfo: getSøkerinfoMedBarn([ettBarn, annetBarnSammeDato, dødfødtBarn]),
    },
});

export const HarSakPåTerminSomSkalKoblesMedFødtPDLBarnFødtInnenTerminMinus17uker = meta.story({
    args: {
        ...Default.input.args,
        saker: [sakUnderBehandlingTermin],
        søkerInfo: getSøkerinfoMedBarn([
            {
                fnr: '1',
                navn: {
                    fornavn: 'Hanne',
                    etternavn: 'Brokkoli',
                },
                fødselsdato: '2024-03-01',
                kjønn: 'K',
            },
        ]),
    },
});

export const HarSakPåTerminSomSkalKoblesMedFødtPDLBarnFødtInnenTerminPlus6uker = meta.story({
    args: {
        ...Default.input.args,
        saker: [sakUnderBehandlingTermin],
        søkerInfo: getSøkerinfoMedBarn([
            {
                fnr: '1',
                navn: {
                    fornavn: 'Hanne',
                    etternavn: 'Brokkoli',
                },
                fødselsdato: '2024-08-09',
                kjønn: 'K',
            },
        ]),
    },
});

export const HarSakPåTerminSomIkkeSkalKoblesMedPDLBarnFødtForTidlig = meta.story({
    args: {
        ...Default.input.args,
        saker: [sakUnderBehandlingTermin],
        søkerInfo: getSøkerinfoMedBarn([
            {
                fnr: '1',
                navn: {
                    fornavn: 'Hanne',
                    etternavn: 'Brokkoli',
                },
                fødselsdato: '2024-02-29',
                kjønn: 'K',
            },
        ]),
    },
});

export const HarSakPåTerminSomIkkeSkalKoblesMedMedPDLBarnFødtForSent = meta.story({
    args: {
        ...Default.input.args,
        saker: [sakUnderBehandlingTermin],
        søkerInfo: getSøkerinfoMedBarn([
            {
                fnr: '1',
                navn: {
                    fornavn: 'Hanne',
                    etternavn: 'Brokkoli',
                },
                fødselsdato: '2024-08-10',
                kjønn: 'K',
            },
        ]),
    },
});
