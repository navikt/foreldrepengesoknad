import { render, screen } from '@testing-library/react';

import * as stories from './CalendarLabel.stories';

const { GreenLabel, DarkBlueLabelVisesIkke } = stories;

describe('<CalendarLabel>', () => {
    it('skal vise GREEN label', () => {
        const { container } = render(<GreenLabel.Component />);
        expect(container.querySelector('[data-periode-color="GREEN"]')).toBeInTheDocument();
        expect(screen.getByText('green')).toBeInTheDocument();
    });

    it('skal ikke vise DARKBLUE label', () => {
        render(<DarkBlueLabelVisesIkke.Component />);
        expect(screen.queryByText('mørkeblå')).not.toBeInTheDocument();
    });
});
