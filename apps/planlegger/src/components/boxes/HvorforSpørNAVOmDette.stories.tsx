import preview from '../../../.storybook/preview';
import { HvorforSpørNAVOmDette } from './HvorforSpørNAVOmDette';

const meta = preview.meta({
    title: 'components/HvorforSpørNAVOmDette',
    component: HvorforSpørNAVOmDette,
});

export const Default = meta.story({
    args: {
        text: 'Dette er en tekst',
    },
});
