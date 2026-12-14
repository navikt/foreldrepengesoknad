import { FpEllerEsRoutes } from 'appData/routes';
import { MemoryRouter } from 'react-router';

import { DEFAULT_SATSER } from '@navikt/fp-constants';

import preview from '../../../.storybook/preview';
import { OppsummeringFpEllerEsSide } from './OppsummeringFpEllerEsSide';

const meta = preview.meta({
    title: 'fpEllerEs/OppsummeringFpEllerEsSide',
    component: OppsummeringFpEllerEsSide,
    render: (props) => {
        return (
            <MemoryRouter initialEntries={[FpEllerEsRoutes.SITUASJON]}>
                <OppsummeringFpEllerEsSide {...props} />
            </MemoryRouter>
        );
    },
});

export const MorHarTjentMerEnn200000OgHarRettTilFp = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        fpEllerEsSituasjon: {
            borDuINorge: true,
            erIArbeid: true,
            harHattAndreInntekter: true,
            harHattInntekt: true,
            lønnPerMåned: '20000',
            situasjon: 'mor',
            jobberDuINorge: true,
        },
    },
});
export const MorHarTjentMindreEnn200000OgHarRettTilFpOgEs = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        fpEllerEsSituasjon: {
            borDuINorge: true,
            erIArbeid: true,
            harHattAndreInntekter: true,
            harHattInntekt: true,
            lønnPerMåned: '10000',
            situasjon: 'mor',
            jobberDuINorge: true,
        },
    },
});
export const FarKanHaRettTilFp = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        fpEllerEsSituasjon: {
            borDuINorge: true,
            erIArbeid: true,
            harHattAndreInntekter: false,
            harHattInntekt: true,
            lønnPerMåned: '10000',
            situasjon: 'far',
            jobberDuINorge: true,
        },
    },
});
export const FarKanHaRettTilEs = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        fpEllerEsSituasjon: {
            borDuINorge: true,
            erIArbeid: true,
            harHattAndreInntekter: false,
            harHattInntekt: true,
            lønnPerMåned: '1000',
            situasjon: 'far',
            jobberDuINorge: true,
        },
    },
});
export const MorHarRettTilEs = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        fpEllerEsSituasjon: {
            borDuINorge: true,
            erIArbeid: false,
            harHattAndreInntekter: false,
            harHattInntekt: true,
            lønnPerMåned: '1000',
            situasjon: 'mor',
            jobberDuINorge: true,
        },
    },
});

export const MorHarRettBorIkkeINorgeMenJobberINorge = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        fpEllerEsSituasjon: {
            borDuINorge: false,
            erIArbeid: true,
            harHattAndreInntekter: false,
            harHattInntekt: true,
            lønnPerMåned: '10000',
            situasjon: 'mor',
            jobberDuINorge: true,
        },
    },
});

export const FarHarIkkeRett = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        fpEllerEsSituasjon: {
            borDuINorge: false,
            erIArbeid: false,
            harHattAndreInntekter: false,
            harHattInntekt: true,
            lønnPerMåned: '0',
            situasjon: 'far',
            jobberDuINorge: false,
        },
    },
});
export const MorHarIkkeRettJobberIkkeINorgeMenIUtlandet = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        fpEllerEsSituasjon: {
            borDuINorge: false,
            erIArbeid: true,
            harHattAndreInntekter: false,
            harHattInntekt: true,
            lønnPerMåned: '10000',
            situasjon: 'mor',
            jobberDuINorge: false,
        },
    },
});
