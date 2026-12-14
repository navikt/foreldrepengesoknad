import { render, screen } from '@testing-library/react';

import * as stories from './ScanDocumentInfo.stories';

const { Default } = stories;

describe('<ScanDocumentInfo>', () => {
    it('skal vise komponent korrekt', async () => {
        render(<Default.Component />);
        expect(
            await screen.findByText(
                'Har du et dokument på papir, kan du ta et bilde av dokumentet for å sende det til oss.',
            ),
        ).toBeInTheDocument();
    });
});
