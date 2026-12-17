import { IntlShape } from 'react-intl';

import { lagArbeidOgUttakFørsteSeksUkerOmråde } from './arbeidOgUttakDeFørsteSeksUkene';
import { lagFarMedmorMaksToUkerRundtFødselOmråde } from './farMedmorMaksToUkerRundtFødsel';
import { lagFarMedmorRundtFødselOmråde } from './farMedmorRundtFødsel';
import { lagFlerbarnsdagerFørFødselOmråde } from './flerbarnsdagerFørFødsel';
import { lagSamtidigUttakOmråde } from './samtidigUttak';
import { ValideringInput, Valideringsområde, førsteBrutteValideringsregel } from './types';

/**
 * Områdene i den rekkefølgen `valider` kjører dem. Storybook-katalogen viser
 * samme liste, så et område som kjøres er alltid dokumentert.
 */
export const lagValideringsområder = (intl: IntlShape) =>
    [
        medValidering(lagFlerbarnsdagerFørFødselOmråde(intl)),
        medValidering(lagArbeidOgUttakFørsteSeksUkerOmråde(intl)),
        medValidering(lagSamtidigUttakOmråde(intl)),
        medValidering(lagFarMedmorRundtFødselOmråde(intl)),
        medValidering(lagFarMedmorMaksToUkerRundtFødselOmråde(intl)),
    ] as const;

const medValidering = <TCtx>(område: Valideringsområde<TCtx>) => ({
    ...område,
    valider: (input: ValideringInput): string | null => {
        const kontekst = område.byggKontekst(input);
        if (kontekst === null) {
            return null;
        }

        return førsteBrutteValideringsregel(område.regler, kontekst)?.feilmelding ?? null;
    },
});

/**
 * Kjører hele regelkatalogen mot en gitt input og returnerer første feilmelding,
 * eller `null` om alt er gyldig.
 */
export const valider = (input: ValideringInput, intl: IntlShape): string | null => {
    for (const område of lagValideringsområder(intl)) {
        const feilmelding = område.valider(input);
        if (feilmelding !== null) {
            return feilmelding;
        }
    }
    return null;
};
