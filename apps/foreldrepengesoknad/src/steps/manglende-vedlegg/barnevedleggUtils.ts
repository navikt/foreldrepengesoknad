import { AnnenForelder } from 'types/AnnenForelder';
import { VedleggDataType } from 'types/VedleggDataType';
import { isFarEllerMedmor } from 'utils/isFarEllerMedmor';

import { Skjemanummer } from '@navikt/fp-constants';
import { Barn, EksternArbeidsforholdDto_fpoversikt, SøkersituasjonFp } from '@navikt/fp-types';

import { skalViseAleneomsorgDokumentasjon } from './dokumentasjon/AleneomsorgDokumentasjon';
import { skalViseOmsorgsovertakelseDokumentasjon } from './dokumentasjon/OmsorgsovertakelseDokumentasjon';
import { skalViseTerminbekreftelseDokumentasjon } from './dokumentasjon/TerminbekreftelseDokumentasjon';

export const fjernBarnevedleggSomIkkeSkalVises = (
    vedlegg: VedleggDataType,
    {
        barn,
        søkersituasjon,
        annenForelder,
        arbeidsforhold,
    }: {
        barn: Barn;
        søkersituasjon: SøkersituasjonFp;
        annenForelder?: AnnenForelder;
        arbeidsforhold: EksternArbeidsforholdDto_fpoversikt[];
    },
): VedleggDataType => {
    const skalHaTerminbekreftelse = !!skalViseTerminbekreftelseDokumentasjon({
        barn,
        søkersituasjon,
        annenForelder,
        arbeidsforhold,
        erFarEllerMedmor: isFarEllerMedmor(søkersituasjon.rolle),
    });
    const skalHaOmsorgsovertakelse = skalViseOmsorgsovertakelseDokumentasjon(søkersituasjon);
    const skalHaAleneomsorg = skalViseAleneomsorgDokumentasjon(annenForelder);

    return {
        ...vedlegg,
        ...(!skalHaTerminbekreftelse && { [Skjemanummer.TERMINBEKREFTELSE]: [] }),
        ...(!skalHaOmsorgsovertakelse && { [Skjemanummer.OMSORGSOVERTAKELSE]: [] }),
        ...(!skalHaAleneomsorg && { [Skjemanummer.DOK_AV_ALENEOMSORG]: [] }),
    };
};
