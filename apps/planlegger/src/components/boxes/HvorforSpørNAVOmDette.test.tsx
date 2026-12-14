import { render, screen } from '@testing-library/react';

import * as stories from './HvorforSpørNAVOmDette.stories';

const { Default } = stories;

describe('<HvorforSpørNAVOmDette>', () => {
    it('skal vise panel: Hvorfor spør nav om dette', async () => {
        render(<Default.Component />);

        expect(await screen.findByText('Dette er en tekst')).toBeInTheDocument();
    });
});
