import { DEFAULT_SATSER } from '@navikt/fp-constants';
import { notEmpty } from '@navikt/fp-validation';

import llmsTxt from '../public/llms.txt?raw';

const tilTall = (verdi: number) => verdi.toLocaleString('en-US', { maximumFractionDigits: 2 });

const tilDato = (dato: string) => {
    const [dag, måned, år] = dato.split('.').map(Number);
    return new Date(Date.UTC(notEmpty(år), notEmpty(måned) - 1, dag)).toLocaleDateString('en-GB', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
        timeZone: 'UTC',
    });
};

describe('llms.txt', () => {
    it('skal ha gjeldende satser og grenser utledet fra dem', () => {
        const grunnbeløp = notEmpty(DEFAULT_SATSER.grunnbeløp[0]);
        const engangsstønad = notEmpty(DEFAULT_SATSER.engangstønad[0]);

        expect(llmsTxt).toContain(`| ${tilTall(grunnbeløp.verdi)} | ${tilDato(grunnbeløp.fom)} |`);
        expect(llmsTxt).toContain(`| ${tilTall(engangsstønad.verdi)} | ${tilDato(engangsstønad.fom)} |`);
        expect(llmsTxt).toContain(`**${tilTall(Math.round(grunnbeløp.verdi / 2))}**`);
        expect(llmsTxt).toContain(`**${tilTall(grunnbeløp.verdi * 6)}**`);
        expect(llmsTxt).toContain(tilTall(grunnbeløp.verdi * 1.5));
    });
});
