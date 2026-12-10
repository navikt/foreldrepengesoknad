import { MemoryRouter } from 'react-router';

import preview from '../../../.storybook/preview';
import { LayoutWrapper } from '../../sections/LayoutWrapper';
import { SøkelenkerPanel } from './SøkelenkerPanel';

const meta = preview.meta({
    title: 'SøkelenkerPanel',
    component: SøkelenkerPanel,
    render: (props) => {
        return (
            <MemoryRouter>
                <LayoutWrapper className="pt-1 pr-4 pb-1 pl-4">
                    <SøkelenkerPanel {...props} />
                </LayoutWrapper>
            </MemoryRouter>
        );
    },
});

export const Default = meta.story();

export const MedBakgrunn = meta.story({
    args: {
        doBleed: true,
    },
});
