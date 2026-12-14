import { render, screen } from '@testing-library/react';

import * as stories from './BlueRadioGroup.stories';

const { Default } = stories;

describe('<BlueRadioGroup>', () => {
    it('skal vise blå radioknapp', async () => {
        render(<Default.Component />);

        expect(
            await screen.findByText('Dette er en radioknapp som blir lysere når du trykker på den'),
        ).toBeInTheDocument();
    });
});
