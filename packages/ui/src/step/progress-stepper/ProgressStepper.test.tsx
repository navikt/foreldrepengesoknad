import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import * as stories from './ProgressStepper.stories';

const { WithInteractiveSteps } = stories;

describe('<ProgressStepper>', () => {
    it('skal vise tidligere steg som lenker med ekte href og kalle onStepChange ved klikk', async () => {
        const onStepChange = vi.fn();
        render(<WithInteractiveSteps.Component onStepChange={onStepChange} />);

        await userEvent.click(screen.getByRole('button', { name: /Vis alle steg/ }));
        const lenke = screen.getByRole('link', { name: /Steg 1/, hidden: true });
        expect(lenke).toHaveAttribute('href', '/steg-1');
        expect(screen.getByRole('link', { name: /Steg 2/, hidden: true })).toHaveAttribute('href', '/steg-2');

        await userEvent.click(lenke);

        expect(onStepChange).toHaveBeenCalledWith('0');
        expect(globalThis.location.hash).toBe('');
    });

    it('skal ikke gjøre nåværende eller fremtidige steg til lenker', async () => {
        render(<WithInteractiveSteps.Component />);

        await userEvent.click(screen.getByRole('button', { name: /Vis alle steg/ }));
        expect(screen.getAllByRole('link', { hidden: true })).toHaveLength(2);
        expect(screen.queryByRole('link', { name: /Steg 3/, hidden: true })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: /Steg 4/, hidden: true })).not.toBeInTheDocument();
        expect(screen.queryByRole('link', { name: /Steg 5/, hidden: true })).not.toBeInTheDocument();
    });

    it.each(['ctrlKey', 'metaKey', 'shiftKey', 'altKey'])(
        'skal la nettleseren åpne lenken ved klikk med %s uten å navigere i appen',
        async (tast) => {
            const onStepChange = vi.fn();
            render(<WithInteractiveSteps.Component onStepChange={onStepChange} />);

            await userEvent.click(screen.getByRole('button', { name: /Vis alle steg/ }));
            let varHindret: boolean | undefined;
            const fangKlikk = (event: Event) => {
                varHindret = event.defaultPrevented;
                event.preventDefault();
            };
            globalThis.addEventListener('click', fangKlikk);

            fireEvent.click(screen.getByRole('link', { name: /Steg 1/, hidden: true }), { [tast]: true });
            globalThis.removeEventListener('click', fangKlikk);

            expect(varHindret).toBe(false);
            expect(onStepChange).not.toHaveBeenCalled();
        },
    );

    it('skal navigere i appen ved Ctrl-klikk når navigerVedModifikatorklikk er satt', async () => {
        const onStepChange = vi.fn();
        render(<WithInteractiveSteps.Component onStepChange={onStepChange} navigerVedModifikatorklikk />);

        await userEvent.click(screen.getByRole('button', { name: /Vis alle steg/ }));
        const lenke = screen.getByRole('link', { name: /Steg 1/, hidden: true });
        expect(lenke).toHaveAttribute('href', '/steg-1');

        const ikkeHindret = fireEvent.click(lenke, { ctrlKey: true });

        expect(ikkeHindret).toBe(false);
        expect(onStepChange).toHaveBeenCalledWith('0');
    });
});
