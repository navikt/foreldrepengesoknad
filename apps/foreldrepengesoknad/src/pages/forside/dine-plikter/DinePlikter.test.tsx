import { render, screen } from '@testing-library/react';

import * as stories from './DinePlikter.stories';

const { Default } = stories;

describe('<DinePlikter>', () => {
    it('skal returnere spinner når data blir hentet', () => {
        render(<Default.Component />);

        expect(
            screen.getByText(
                'Jeg forstår at hvis jeg gir uriktige eller holder tilbake opplysninger kan det få konsekvenser for retten min til foreldrepenger.',
            ),
        ).toBeInTheDocument();
    });
});
