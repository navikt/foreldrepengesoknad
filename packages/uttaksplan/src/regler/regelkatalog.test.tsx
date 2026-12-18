import { render } from '@testing-library/react';
import { createIntl, createIntlCache } from 'react-intl';
import { describe, expect, it } from 'vitest';

import messages from '../intl/messages/nb_NO.json';
import { AlleAlertregler } from './Alertregler.stories';
import { AlleFeltregler } from './Feltregler.stories';
import { AlleKvotetyperegler } from './Kvotetyperegler.stories';
import { AlleSynlighetsregler } from './Synlighetsregler.stories';
import { AlleRegler as AlleValideringsregler } from './Valideringsregler.stories';

const KATALOG_PER_KATEGORI = {
    alert: AlleAlertregler,
    felt: AlleFeltregler,
    kvotetype: AlleKvotetyperegler,
    synlighet: AlleSynlighetsregler,
    validering: AlleValideringsregler,
};

const regelmoduler = import.meta.glob(['./*/*.{ts,tsx}', '!./*/*.test.{ts,tsx}'], { eager: true });

const meldinger: Record<string, string> = messages;
const intl = createIntl({ locale: 'nb', defaultLocale: 'nb', messages: meldinger }, createIntlCache());

const REGELFABRIKK = /^lag.*(Regler|Område)$/;

type Regel = { id: string };

const erRegel = (verdi: unknown): verdi is Regel =>
    typeof verdi === 'object' &&
    verdi !== null &&
    'id' in verdi &&
    typeof verdi.id === 'string' &&
    (('skalVises' in verdi && typeof verdi.skalVises === 'function') ||
        ('erBrutt' in verdi && typeof verdi.erBrutt === 'function') ||
        ('erGyldig' in verdi && typeof verdi.erGyldig === 'function'));

const finnRegelIder = (verdi: unknown): string[] => {
    if (erRegel(verdi)) {
        return [verdi.id];
    }
    if (Array.isArray(verdi)) {
        return verdi.flatMap(finnRegelIder);
    }
    if (typeof verdi === 'object' && verdi !== null && 'regler' in verdi) {
        return finnRegelIder(verdi.regler);
    }
    return [];
};

const kategoriForModul = (sti: string) => sti.split('/')[1] ?? '';

const regelIderIKildekoden = (kategori: string): string[] => {
    const moduler = Object.entries(regelmoduler)
        .filter(([sti]) => kategoriForModul(sti) === kategori)
        .map(([, modul]) => modul);

    return moduler.flatMap((modul) =>
        typeof modul === 'object' && modul !== null
            ? Object.entries(modul).flatMap(([navn, eksport]) => {
                  if (typeof eksport === 'function' && REGELFABRIKK.test(navn)) {
                      const resultat: unknown = eksport(intl, 'fødsel');
                      return finnRegelIder(resultat);
                  }
                  return finnRegelIder(eksport);
              })
            : [],
    );
};

const regelIderIKatalogen = (Katalog: (typeof KATALOG_PER_KATEGORI)[keyof typeof KATALOG_PER_KATEGORI]) => {
    const { container, unmount } = render(<Katalog.Component />);
    const ider = Array.from(container.querySelectorAll('tbody code'), (element) => element.textContent);
    unmount();
    return ider;
};

describe('Regelkatalogen i Storybook', () => {
    it('har en katalog-story for hver regelkategori under regler/', () => {
        const kategorier = [...new Set(Object.keys(regelmoduler).map(kategoriForModul))].toSorted();

        expect(kategorier).toEqual(Object.keys(KATALOG_PER_KATEGORI).toSorted());
    });

    describe.each(Object.entries(KATALOG_PER_KATEGORI))('%s', (kategori, Katalog) => {
        it('viser hver regel bare én gang', () => {
            const ider = regelIderIKatalogen(Katalog);

            expect(ider.filter((id, indeks) => ider.indexOf(id) !== indeks)).toEqual([]);
        });

        it('viser alle regler som er eksportert fra kategorien', () => {
            const iKatalogen = new Set(regelIderIKatalogen(Katalog));
            const iKildekoden = new Set(regelIderIKildekoden(kategori));

            expect(iKildekoden.size).toBeGreaterThan(0);
            expect([...iKildekoden].filter((id) => !iKatalogen.has(id))).toEqual([]);
            expect([...iKatalogen].filter((id) => !iKildekoden.has(id))).toEqual([]);
        });
    });
});
