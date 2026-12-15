import preview from '../../../.storybook/preview';
import { HarIkkeRettTilFpInfobox } from './HarIkkeRettTilFpInfobox';

const meta = preview.meta({
    title: 'components/HarIkkeRettTilFpInfobox',
    component: HarIkkeRettTilFpInfobox,
});

export const Default = meta.story({
    args: {
        minÅrslønn: 100_000,
        antattÅrslønn: 500_000,
    },
});

export const VisKrIkon = meta.story({
    args: {
        minÅrslønn: 100_000,
        antattÅrslønn: 500_000,
        showKrIcon: true,
    },
});
