import { useState } from 'react';
import { action } from 'storybook/actions';

import { EksternArbeidsforholdDto_fpoversikt, SelvstendigNæringDto_fpoversikt } from '@navikt/fp-types';

import preview from '../.storybook/preview';
import { ArbeidsforholdOgInntektPanel } from './ArbeidsforholdOgInntektPanel';
import { type AndreInntektskilder } from './types/AndreInntektskilder';

const DEFAULT_ARBEIDSFORHOLD = [
    {
        arbeidsgiverId: '975326209',
        arbeidsgiverIdType: 'orgnr',
        arbeidsgiverNavn: 'Sykehuset i Vestfold',
        fom: '2019-06-01T00:00:00.000Z',
        stillingsprosent: 85.09,
    },
    {
        arbeidsgiverId: '990322244',
        arbeidsgiverIdType: 'orgnr',
        arbeidsgiverNavn: 'Omsorgspartner Vestfold AS',
        fom: '2017-04-05T00:00:00.000Z',
        stillingsprosent: 100,
    },
    {
        arbeidsgiverId: '995090910',
        arbeidsgiverIdType: 'orgnr',
        arbeidsgiverNavn: 'Re Kommune',
        fom: '2018-06-01T00:00:00.000Z',
        stillingsprosent: 0,
    },
] satisfies EksternArbeidsforholdDto_fpoversikt[];

const DEFAULT_FRILANSOPPDRAG = [
    {
        arbeidsgiverId: '999999999',
        arbeidsgiverIdType: 'orgnr',
        arbeidsgiverNavn: 'Frilans Oppdrag AS',
        fom: '2024-01-15T00:00:00.000Z',
        stillingsprosent: 0,
    },
] satisfies EksternArbeidsforholdDto_fpoversikt[];

const DEFAULT_SELVSTENDIG_NÆRING = [
    {
        organisasjonsnummer: '998877665',
        navn: 'Kari Konsulent',
        næringstype: 'ANNEN',
    },
] satisfies SelvstendigNæringDto_fpoversikt[];

const DEFAULT_ANDRE_INNTEKTSKILDER = [
    {
        type: 'JOBB_I_UTLANDET',
        land: 'DK',
        arbeidsgiverNavn: 'Københavns Kommune',
        pågående: false,
        fom: '2024-01-01T00:00:00.000Z',
        tom: '2024-03-31T00:00:00.000Z',
    },
] satisfies AndreInntektskilder[];

const meta = preview.meta({
    component: ArbeidsforholdOgInntektPanel,
    render: (args) => {
        const [andreInntektskilder, setAndreInntektskilder] = useState(args.andreInntektskilder);
        const [egenNæring, setEgenNæring] = useState(args.egenNæring);

        return (
            <ArbeidsforholdOgInntektPanel
                {...args}
                andreInntektskilder={andreInntektskilder}
                egenNæring={egenNæring}
                saveAndreInntektskilder={(values) => {
                    setAndreInntektskilder(values);
                    args.saveAndreInntektskilder(values);
                }}
                saveEgenNæring={(value) => {
                    setEgenNæring(value);
                    args.saveEgenNæring?.(value);
                }}
            />
        );
    },
});

export const ForSvangerskapspenger = meta.story({
    args: {
        aktiveArbeidsforhold: DEFAULT_ARBEIDSFORHOLD,
        frilansoppdrag: [],
        registrerteNæringer: [],
        andreInntektskilder: [],
        saveOnNext: action('button-click'),
        saveAndreInntektskilder: action('button-click'),
        onAvsluttOgSlett: action('button-click'),
        goToPreviousStep: action('button-click'),
        onStepChange: action('button-click'),
        stepConfig: [
            {
                id: 'BARNET_PATH',
                label: 'Barnet',
                isSelected: false,
            },
            {
                id: 'ARBEIDSFORHOLD_OG_INNTEKT',
                label: 'Arbeidsforhold og inntekt',
                isSelected: true,
            },
        ],
        appOrigin: 'svangerskapspengesoknad',
    },
});

export const ForForeldrepenger = meta.story({
    args: {
        ...ForSvangerskapspenger.input.args,
        appOrigin: 'foreldrepengesoknad',
    },
});

export const HarIngenArbeidsforhold = meta.story({
    args: {
        ...ForSvangerskapspenger.input.args,
        appOrigin: 'foreldrepengesoknad',
        aktiveArbeidsforhold: [],
    },
});

export const ForForeldrepengerMedFrilansoppdrag = meta.story({
    args: {
        ...ForForeldrepenger.input.args,
        frilansoppdrag: DEFAULT_FRILANSOPPDRAG,
    },
});

export const ForForeldrepengerMedSelvstendigNæring = meta.story({
    args: {
        ...ForForeldrepenger.input.args,
        registrerteNæringer: DEFAULT_SELVSTENDIG_NÆRING,
    },
});

export const ForForeldrepengerMedAndreInntekter = meta.story({
    args: {
        ...ForForeldrepenger.input.args,
        andreInntektskilder: DEFAULT_ANDRE_INNTEKTSKILDER,
    },
});
