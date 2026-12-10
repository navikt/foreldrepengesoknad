import { render, screen } from '@testing-library/react';

import * as stories from './BlueHeading.stories';

const { Default } = stories;

describe('<BlueHeading>', () => {
    it('skal vise blå versjon av header', async () => {
        render(<Default.Component />);

        expect(await screen.findByText('blue')).toBeInTheDocument();
    });
});
