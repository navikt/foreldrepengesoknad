import preview from '../../../.storybook/preview';
import { ContentSection } from './ContentSection';

const meta = preview.meta({
    title: 'ContentSection',
    component: ContentSection,
});

export const Default = meta.story({
    args: {
        children: <div>Dette er innholdet</div>,
    },
});

export const VisSkjelett = meta.story({
    args: {
        children: <div>Dette er innholdet</div>,
        showSkeleton: true,
        skeletonProps: { height: '200px' },
    },
});
