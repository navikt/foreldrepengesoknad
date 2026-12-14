import { render, screen } from '@testing-library/react';

import * as stories from './HøyInntektInfobox.stories';

const { Default } = stories;

describe('<HøyInntektInfobox>', () => {
    it('skal vise infoboks', async () => {
        render(<Default.Component />);

        expect(await screen.findByText('Du får dekket opptil 700 000 kr av din inntekt')).toBeInTheDocument();
        expect(
            screen.getByText('Du har oppgitt en inntekt høyere enn dette, men dette dekkes ikke av Nav.'),
        ).toBeInTheDocument();
    });
});
