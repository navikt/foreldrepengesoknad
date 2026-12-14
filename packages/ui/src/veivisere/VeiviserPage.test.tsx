import { render, screen } from '@testing-library/react';

import * as stories from './VeiviserPage.stories';

const { Default } = stories;

describe('<VeiviserPage>', () => {
    it('skal vise steg', async () => {
        render(<Default.Component />);

        expect(await screen.findByText('Hvor mye kan jeg få i foreldrepenger?')).toBeInTheDocument();
        expect(screen.getByText('Steginnhold')).toBeInTheDocument();
    });
});
