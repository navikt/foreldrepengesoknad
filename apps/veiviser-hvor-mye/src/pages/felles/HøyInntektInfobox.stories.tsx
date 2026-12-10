import preview from '../../../.storybook/preview';
import { HøyInntektInfobox } from './HøyInntektInfobox';

const meta = preview.meta({
    title: 'components/HøyInntektInfobox',
    component: HøyInntektInfobox,
});

export const Default = meta.story({
    args: {
        maxÅrslønnDekket: 700_000,
    },
});

export const HarGråBakgrunn = meta.story({
    args: {
        maxÅrslønnDekket: 700_000,
        isGray: true,
    },
});

export const VisKrIkon = meta.story({
    args: {
        maxÅrslønnDekket: 700_000,
        showKrIcon: true,
    },
});
