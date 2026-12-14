import { EksternArbeidsforholdDto_fpoversikt } from '@navikt/fp-types';

import preview from '../../../.storybook/preview';
import { FrilansOppdrag } from './FrilansOppdrag';

const DEFAULT_FRILANSOPPDRAG = [
    {
        arbeidsgiverId: '123456789',
        arbeidsgiverIdType: 'orgnr',
        arbeidsgiverNavn: 'OPPDRAGSGIVER AS',
        fom: '2024-01-15',
        tom: '2024-02-20',
        stillingsprosent: 0,
    },
] satisfies EksternArbeidsforholdDto_fpoversikt[];

const meta = preview.meta({
    title: 'components/FrilansOppdrag',
    component: FrilansOppdrag,
});

export const Default = meta.story({
    args: {
        frilansoppdrag: DEFAULT_FRILANSOPPDRAG,
    },
});
