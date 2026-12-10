import preview from '../../../../.storybook/preview';
import { DinePlikter } from './DinePlikter';

const meta = preview.meta({
    title: 'components/DinePlikter',
    component: DinePlikter,
});

export const Default = meta.story(() => <DinePlikter />);
