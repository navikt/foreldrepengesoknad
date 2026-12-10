import { render, screen } from '@testing-library/react';

import * as stories from './IconCircleWrapper.stories';

const { GreenXlSizedIcon } = stories;

describe('<IconCircleWrapper>', () => {
    it('skal ikon med sirkel rundt', async () => {
        render(<GreenXlSizedIcon.Component />);

        expect(await screen.findByLabelText('icon-label')).toBeInTheDocument();
    });
});
