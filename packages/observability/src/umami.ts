import { type EventPropertiesMap, Events } from '@navikt/nav-dekoratoren-moduler';

import { AppName } from '@navikt/fp-types';

// Ambient global variable provided by dekoratoren runtime script. Declared inline so consuming packages see it when this file is compiled.
declare global {
    var dekoratorenAnalytics:
        | ((params?: { origin: string; eventName: string; eventData?: Record<string, unknown> }) => Promise<unknown>)
        | undefined;
}

type StandardEvents = Pick<
    EventPropertiesMap,
    | typeof Events.UTVIDBART_KORT_APNET
    | typeof Events.UTVIDBART_KORT_LUKKET
    | typeof Events.LES_MER_APNET
    | typeof Events.LES_MER_LUKKET
    | typeof Events.KNAPP_KLIKKET
    | typeof Events.KOPIER_LENKE
    | typeof Events.FANE_BYTTET
    | typeof Events.BESOK
>;

// Egne domenehendelser uten en tilsvarende hendelse i felles taksonomi.
type CustomEvents = {
    'skjema fortsett senere': undefined;
    'skjema avbrutt': undefined;
    'uttaksplan endret': { visning: 'kalender' | 'liste' };
    'planlegger åpnet': { fraLenke: boolean };
};

type EventDataMap = StandardEvents & CustomEvents;

// Behold eksisterende innsamling med tittel i beløpsveiviseren og registerdatakomponenten.
// Unntakene gjelder bare disse kallene, ikke besøkshendelser generelt.
type LegacyVeiviserBesok = {
    origin: 'veiviser-hvor-mye';
    eventName: typeof Events.BESOK;
    eventData: { tittel: string };
};
type LegacyRegisterdataBesok = {
    origin: AppName;
    eventName: typeof Events.BESOK;
    eventData: { tittel: 'registerdataUtdatert'; avvik?: string };
};

// undefined betyr at metadata er forbudt. Godtar Data et tomt objekt, er metadata valgfrie.
// Ellers kreves eventData med feltene som hendelsen definerer.
type EventDataProperty<Data> = undefined extends Data
    ? { eventData?: never }
    : Record<string, never> extends Data
      ? { eventData?: Data }
      : { eventData: Data };

// Koble hvert hendelsesnavn til riktig metadata, slik at ugyldige kombinasjoner avvises.
type UmamiEvent =
    | LegacyVeiviserBesok
    | LegacyRegisterdataBesok
    | {
          [Name in keyof EventDataMap]: {
              origin: AppName;
              eventName: Name;
          } & EventDataProperty<EventDataMap[Name]>;
      }[keyof EventDataMap];

const ANALYTICS_VENTETID_MS = 500;
const ANALYTICS_MAKS_FORSØK = 5;

export const loggUmamiEvent = ({ origin, eventName, eventData }: UmamiEvent) => {
    if (import.meta.env.MODE !== 'production') {
        return;
    }

    const send = async () => {
        for (let forsøk = 0; forsøk <= ANALYTICS_MAKS_FORSØK; forsøk++) {
            if (typeof globalThis.dekoratorenAnalytics === 'function') {
                await globalThis.dekoratorenAnalytics({
                    origin,
                    eventName,
                    eventData: { ...eventData, seksjon: 'ytelse' },
                });
                return;
            }
            if (forsøk < ANALYTICS_MAKS_FORSØK) {
                await new Promise((resolve) => setTimeout(resolve, ANALYTICS_VENTETID_MS));
            }
        }
    };

    void send().catch(() => {});
};
