import { saker } from 'storybookData/saker/saker';

import preview from '../../../.storybook/preview';
import { StatusTag } from './StatusTag';

const meta = preview.meta({
    title: 'StatusTag',
    component: StatusTag,
});

export const AktivSak = meta.story({
    args: {
        sak: {
            ...saker.foreldrepenger[0]!,
            ytelse: 'FORELDREPENGER',
        },
        harMinstEttArbeidsforhold: true,
    },
});

export const AvsluttetSak = meta.story({
    args: {
        sak: {
            ...saker.foreldrepenger[0]!,
            ytelse: 'FORELDREPENGER',
            sakAvsluttet: true,
        },
        harMinstEttArbeidsforhold: true,
    },
});

export const UnderBehandling = meta.story({
    args: {
        sak: {
            ...saker.foreldrepenger[0]!,
            ytelse: 'FORELDREPENGER',
            åpenBehandling: {
                søknadsperioder: [],
                tilstand: 'UNDER_BEHANDLING',
            },
        },
        harMinstEttArbeidsforhold: true,
    },
});

export const VenterPåInntektsmelding = meta.story({
    args: {
        sak: {
            ...saker.foreldrepenger[0]!,
            ytelse: 'FORELDREPENGER',
            åpenBehandling: {
                søknadsperioder: [],
                tilstand: 'VENT_INNTEKTSMELDING',
            },
        },
        harMinstEttArbeidsforhold: true,
    },
});

export const VenterPåBehandling = meta.story({
    args: {
        sak: {
            ...saker.foreldrepenger[0]!,
            ytelse: 'FORELDREPENGER',
            åpenBehandling: {
                søknadsperioder: [],
                tilstand: 'VENT_INNTEKTSMELDING',
            },
        },
        harMinstEttArbeidsforhold: false,
    },
});

export const TidligSøknad = meta.story({
    args: {
        sak: {
            ...saker.foreldrepenger[0]!,
            ytelse: 'FORELDREPENGER',
            åpenBehandling: {
                søknadsperioder: [],
                tilstand: 'VENT_TIDLIG_SØKNAD',
            },
        },
        harMinstEttArbeidsforhold: true,
    },
});

export const VenterPåMeldekort = meta.story({
    args: {
        sak: {
            ...saker.foreldrepenger[0]!,
            ytelse: 'FORELDREPENGER',
            åpenBehandling: {
                søknadsperioder: [],
                tilstand: 'VENT_MELDEKORT',
            },
        },
        harMinstEttArbeidsforhold: true,
    },
});
