import { render, screen } from '@testing-library/react';

import * as stories from './Infobox.stories';

const { Default } = stories;

describe('<Infobox>', () => {
    it('skal vise infobox', async () => {
        render(<Default.Component />);
        expect(await screen.findByText('Dette er en header')).toBeInTheDocument();
        expect(screen.getByText('Dette er et barn')).toBeInTheDocument();
    });
});
