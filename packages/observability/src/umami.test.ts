import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { loggUmamiEvent } from './umami';

describe('loggUmamiEvent', () => {
    beforeEach(() => {
        vi.stubEnv('MODE', 'production');
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
        vi.unstubAllEnvs();
        vi.unstubAllGlobals();
    });

    it('sender bare metadata når Dekoratøren er klar', () => {
        const analytics = vi.fn().mockResolvedValue(undefined);
        vi.stubGlobal('dekoratorenAnalytics', analytics);

        loggUmamiEvent({
            origin: 'planlegger',
            eventName: 'planlegger åpnet',
            eventData: { fraLenke: true },
        });

        expect(analytics).toHaveBeenCalledWith({
            origin: 'planlegger',
            eventName: 'planlegger åpnet',
            eventData: { fraLenke: true, seksjon: 'ytelse' },
        });
    });

    it('venter på Dekoratøren når planen åpnes før analytics er lastet', async () => {
        const analytics = vi.fn().mockResolvedValue(undefined);
        vi.stubGlobal('dekoratorenAnalytics', undefined);

        loggUmamiEvent({
            origin: 'planlegger',
            eventName: 'planlegger åpnet',
            eventData: { fraLenke: false },
        });
        expect(analytics).not.toHaveBeenCalled();

        vi.stubGlobal('dekoratorenAnalytics', analytics);
        await vi.advanceTimersByTimeAsync(500);

        expect(analytics).toHaveBeenCalledTimes(1);
        expect(analytics).toHaveBeenCalledWith({
            origin: 'planlegger',
            eventName: 'planlegger åpnet',
            eventData: { fraLenke: false, seksjon: 'ytelse' },
        });
    });

    it('stopper å vente når Dekoratøren ikke starter', async () => {
        vi.stubGlobal('dekoratorenAnalytics', undefined);
        loggUmamiEvent({ origin: 'planlegger', eventName: 'planlegger åpnet', eventData: { fraLenke: true } });
        await vi.advanceTimersByTimeAsync(2500);

        const analytics = vi.fn();
        vi.stubGlobal('dekoratorenAnalytics', analytics);
        await vi.advanceTimersByTimeAsync(500);
        expect(analytics).not.toHaveBeenCalled();
    });
});
