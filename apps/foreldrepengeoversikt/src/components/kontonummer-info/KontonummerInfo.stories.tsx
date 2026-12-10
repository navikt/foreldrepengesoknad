import preview from '../../../.storybook/preview';
import { KontonummerInfo } from './KontonummerInfo';

const meta = preview.meta({
    title: 'KontonummerInfo',
    component: KontonummerInfo,
});

export const ForForeldrepenger = meta.story({
    args: {
        kontonummer: '1212123132',
        ytelse: 'FORELDREPENGER',
        harMinstEttArbeidsforhold: true,
    },
});

export const ForForeldrepengerUtenArbeidsforhold = meta.story({
    args: {
        kontonummer: '1212123132',
        ytelse: 'FORELDREPENGER',
        harMinstEttArbeidsforhold: false,
    },
});

export const ForEngangsstønad = meta.story({
    args: {
        kontonummer: '1212123132',
        ytelse: 'ENGANGSSTØNAD',
        harMinstEttArbeidsforhold: true,
    },
});

export const ForSvangerskapspenger = meta.story({
    args: {
        kontonummer: '1212123132',
        ytelse: 'SVANGERSKAPSPENGER',
        harMinstEttArbeidsforhold: true,
    },
});

export const ForSvangerskapspengerUtenArbeidsforhold = meta.story({
    args: {
        kontonummer: '1212123132',
        ytelse: 'SVANGERSKAPSPENGER',
        harMinstEttArbeidsforhold: false,
    },
});

export const HarIkkeKontonr = meta.story({
    args: {
        ytelse: 'ENGANGSSTØNAD',
        kontonummer: undefined,
        harMinstEttArbeidsforhold: true,
    },
});
