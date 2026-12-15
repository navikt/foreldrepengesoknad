import { ContextDataType } from 'appData/PlanleggerDataContext';
import { PATH_ORDER, PlanleggerRoutes } from 'appData/routes';
import { Arbeidsstatus } from 'types/Arbeidssituasjon';
import { HvemPlanleggerType } from 'types/HvemPlanlegger';

import { compressToUrl } from '@navikt/fp-utils';

import llmsTxt from '../../public/llms.txt?raw';
import { lagPlanleggerdataTilUrl, lesPlanleggerdataFraUrl } from './planleggerdataUtils';

const tilUrl = (verdi: unknown) => compressToUrl(JSON.stringify(verdi));

describe('lesPlanleggerdataFraUrl', () => {
    it('skal gi ny plan uten melding når lenken ikke har data', () => {
        expect(lesPlanleggerdataFraUrl(null)).toEqual({ data: undefined, lenkeErUgyldig: false });
    });

    it('skal lese gyldige data fra lenken', () => {
        const data = {
            [ContextDataType.HVEM_PLANLEGGER]: { type: HvemPlanleggerType.MOR_OG_FAR, navnPåMor: 'Helga' },
            [ContextDataType.OM_BARNET]: {
                erFødsel: true,
                antallBarn: '1',
                erBarnetFødt: false,
                termindato: '2026-06-01',
            },
            [ContextDataType.HVOR_MYE]: { lønnSøker1: '1000' },
            [ContextDataType.UTTAKSPLAN]: [
                { fom: '2026-06-01', tom: '2026-06-12', søker: { forelder: 'MOR', kontoType: 'MØDREKVOTE' } },
            ],
        };

        expect(lesPlanleggerdataFraUrl(tilUrl(data))).toEqual({ data, lenkeErUgyldig: false });
    });

    it('skal gjøre om uttaksplan i gammelt flatt format', () => {
        const resultat = lesPlanleggerdataFraUrl(
            tilUrl({
                [ContextDataType.UTTAKSPLAN]: [
                    { fom: '2026-06-01', tom: '2026-06-12', forelder: 'MOR', kontoType: 'MØDREKVOTE' },
                ],
            }),
        );

        expect(resultat.lenkeErUgyldig).toBe(false);
        expect(resultat.data?.[ContextDataType.UTTAKSPLAN]).toEqual([
            {
                fom: '2026-06-01',
                tom: '2026-06-12',
                søker: { forelder: 'MOR', kontoType: 'MØDREKVOTE', flerbarnsdager: undefined },
            },
        ]);
    });

    it('skal gi ny plan med melding når lenken ikke kan dekodes', () => {
        expect(lesPlanleggerdataFraUrl('%%%ikke-gyldig%%%')).toEqual({ data: undefined, lenkeErUgyldig: true });
    });

    it.each([
        ['null', null],
        ['liste', []],
        ['tekst', 'tekst'],
        ['uttaksplan som objekt', { [ContextDataType.UTTAKSPLAN]: {} }],
        ['periode som er null', { [ContextDataType.UTTAKSPLAN]: [null] }],
        ['periode uten datoer', { [ContextDataType.UTTAKSPLAN]: [{ forelder: 'MOR' }] }],
        ['ukjent hvem planlegger', { [ContextDataType.HVEM_PLANLEGGER]: { type: 'ukjent' } }],
        [
            'navn som ikke er tekst',
            { [ContextDataType.HVEM_PLANLEGGER]: { type: HvemPlanleggerType.MOR_OG_FAR, navnPåMor: 123 } },
        ],
        ['om barnet som tekst', { [ContextDataType.OM_BARNET]: 'barn' }],
        ['arbeidssituasjon som null', { [ContextDataType.ARBEIDSSITUASJON]: null }],
        ['fordeling som liste', { [ContextDataType.FORDELING]: [] }],
    ])('skal gi ny plan med melding når lenken har gyldig JSON med feil form: %s', (_, verdi) => {
        expect(lesPlanleggerdataFraUrl(tilUrl(verdi))).toEqual({ data: undefined, lenkeErUgyldig: true });
    });
});

describe('lagPlanleggerdataTilUrl', () => {
    it('skal fjerne navn, men beholde resten av dataene', () => {
        const data = {
            [ContextDataType.HVEM_PLANLEGGER]: {
                type: HvemPlanleggerType.MOR_OG_FAR,
                navnPåMor: 'Helga',
                navnPåFar: 'Espen',
            },
            [ContextDataType.HVOR_MYE]: { lønnSøker1: 50_000 },
        } as const;

        const url = lagPlanleggerdataTilUrl(data);

        expect(url).not.toContain('Helga');
        expect(lesPlanleggerdataFraUrl(url).data).toEqual({
            [ContextDataType.HVEM_PLANLEGGER]: { type: HvemPlanleggerType.MOR_OG_FAR },
            [ContextDataType.HVOR_MYE]: { lønnSøker1: 50_000 },
        });
    });
});

describe('eksempellenker i llms.txt', () => {
    const eksempellenker = llmsTxt.match(/^https:\/\/\S+\?data=[^<\s]+$/gm) ?? [];

    it('skal ha eksempellenker både med base64 og lz-string', () => {
        expect(eksempellenker).toHaveLength(2);
    });

    it.each(eksempellenker)('skal kunne lese eksempellenken %s', (lenke) => {
        const url = new URL(lenke);
        const { data, lenkeErUgyldig } = lesPlanleggerdataFraUrl(url.searchParams.get('data'));

        expect(`${url.origin}${url.pathname}`).toBe('https://www.nav.no/foreldrepenger/planlegger/fordeling');
        expect(lenkeErUgyldig).toBe(false);
        expect(data).toEqual({
            [ContextDataType.HVEM_PLANLEGGER]: { type: HvemPlanleggerType.MOR_OG_FAR },
            [ContextDataType.OM_BARNET]: {
                erFødsel: true,
                erBarnetFødt: false,
                antallBarn: '1',
                termindato: '2027-06-15',
            },
            [ContextDataType.ARBEIDSSITUASJON]: { status: 'jobber', jobberAnnenPart: true },
            [ContextDataType.HVOR_LANG_PERIODE]: { dekningsgrad: '100' },
        });
    });
});

describe('datamodellen i llms.txt', () => {
    const sortert = (verdier: string[]) => verdier.toSorted((a, b) => a.localeCompare(b));
    const finnTreff = (tekst: string, regex: RegExp) =>
        tekst
            .matchAll(regex)
            .map((treff) => treff[1] ?? '')
            .toArray();

    const finnSeksjon = (overskrift: string) => {
        const linjer = llmsTxt.split('\n');
        const start = linjer.findIndex((linje) => linje.startsWith(overskrift));
        if (start === -1) {
            throw new Error(`Fant ikke seksjonen ${overskrift} i llms.txt`);
        }
        const slutt = linjer.findIndex(
            (linje, indeks) => indeks > start && /^#+ /.test(linje) && linje.indexOf(' ') <= overskrift.indexOf(' '),
        );
        return linjer.slice(start + 1, slutt === -1 ? undefined : slutt).join('\n');
    };
    const førsteKodeblokk = (tekst: string) => /```\w*\n([\s\S]*?)```/.exec(tekst)?.[1] ?? '';

    const gyldigeSteg: string[] = PATH_ORDER.map((sti) => (sti === PlanleggerRoutes.OM_PLANLEGGEREN ? '/' : sti));

    it('skal beskrive alle nøklene i data-parameteren', () => {
        const nøkler = finnTreff(førsteKodeblokk(finnSeksjon('## Step 2:')), /^\s*"([A-Z_]+)"\s*:/gm);

        expect(sortert(nøkler)).toEqual(sortert(Object.values(ContextDataType)));
    });

    it('skal beskrive alle typene i HVEM_PLANLEGGER', () => {
        const typer = finnTreff(førsteKodeblokk(finnSeksjon('### HVEM_PLANLEGGER:')), /"type"\s*:\s*"([^"]+)"/g);

        expect(sortert(typer)).toEqual(sortert(Object.values(HvemPlanleggerType)));
    });

    it('skal beskrive de samme verdiene for status i ARBEIDSSITUASJON som appen har', () => {
        const statusavsnitt = /^- `status`[\s\S]*?(?=^- |^$)/m.exec(finnSeksjon('### ARBEIDSSITUASJON:'))?.[0] ?? '';
        const statuser = finnTreff(statusavsnitt, /`"([^"]+)"`/g);

        expect(sortert(statuser)).toEqual(sortert(Object.values(Arbeidsstatus)));
    });

    it('skal liste de samme stegene som appen har', () => {
        const stegliste = /^- Steps:([\s\S]*?)\.\s*$/m.exec(llmsTxt)?.[1] ?? '';

        expect(finnTreff(stegliste, /`(\/[a-z-]*)`/g)).toEqual(gyldigeSteg);
    });

    it('skal bare vise til steg som finnes i appen', () => {
        const stierILenker = finnTreff(
            llmsTxt,
            /https:\/\/www\.nav\.no\/foreldrepenger\/planlegger(\/[^\s?`"]*)?/g,
        ).map((sti) => sti || '/');
        const stierIKode = finnTreff(llmsTxt, /`(\/[a-z-]*)`/g);

        expect(stierILenker.length).toBeGreaterThan(0);
        expect([...stierILenker, ...stierIKode].filter((sti) => !gyldigeSteg.includes(sti))).toEqual([]);
    });

    it('skal bare lenke til et steg sammen med data', () => {
        const steglenkerUtenData = finnTreff(
            llmsTxt,
            /(https:\/\/www\.nav\.no\/foreldrepenger\/planlegger\/[a-z-]+)(?![a-z-]|\?data=)/g,
        );

        expect(steglenkerUtenData).toEqual([]);
    });
});
