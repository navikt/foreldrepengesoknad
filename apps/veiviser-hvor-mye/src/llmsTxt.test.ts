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

const satsavhengigeBeløp = (grunnbeløp: number, engangsstønad: number) => [
    grunnbeløp,
    Math.round(grunnbeløp / 2),
    grunnbeløp * 6,
    (grunnbeløp * 6) / 12,
    grunnbeløp * 1.5,
    engangsstønad,
];

describe('llms.txt', () => {
    const [grunnbeløp, forrigeGrunnbeløp] = DEFAULT_SATSER.grunnbeløp;
    const [engangsstønad, forrigeEngangsstønad] = DEFAULT_SATSER.engangstønad;

    it('skal ha gjeldende satser og grenser utledet fra dem', () => {
        expect(llmsTxt).toContain(`| ${tilTall(notEmpty(grunnbeløp).verdi)} | ${tilDato(notEmpty(grunnbeløp).fom)} |`);
        expect(llmsTxt).toContain(
            `| ${tilTall(notEmpty(engangsstønad).verdi)} | ${tilDato(notEmpty(engangsstønad).fom)} |`,
        );
        for (const beløp of satsavhengigeBeløp(notEmpty(grunnbeløp).verdi, notEmpty(engangsstønad).verdi)) {
            expect(llmsTxt).toContain(tilTall(beløp));
        }
    });

    it('skal ikke ha beløp utledet fra forrige satser igjen i reglene eller eksempelet', () => {
        for (const beløp of satsavhengigeBeløp(
            notEmpty(forrigeGrunnbeløp).verdi,
            notEmpty(forrigeEngangsstønad).verdi,
        )) {
            expect(llmsTxt).not.toContain(tilTall(beløp));
        }
    });
});
