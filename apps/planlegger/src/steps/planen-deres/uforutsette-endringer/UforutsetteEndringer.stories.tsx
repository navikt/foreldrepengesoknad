import { ComponentProps } from 'react';
import { Arbeidsstatus } from 'types/Arbeidssituasjon';
import { HvemPlanleggerType } from 'types/HvemPlanlegger';

import preview from '../../../../.storybook/preview';
import { UforutsetteEndringer } from './UforutsetteEndringer';

type StoryArgs = ComponentProps<typeof UforutsetteEndringer>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'steg/PlanenDeresSteg/components/UforutsetteEndringer',
    component: UforutsetteEndringer,
    render: ({ hvemPlanlegger, arbeidssituasjon, barnet }) => {
        return (
            <UforutsetteEndringer arbeidssituasjon={arbeidssituasjon} hvemPlanlegger={hvemPlanlegger} barnet={barnet} />
        );
    },
});

export const AdopsjonMorOgFarBeggeHarRett = meta.story({
    args: {
        hvemPlanlegger: {
            type: HvemPlanleggerType.MOR_OG_FAR,
            navnPåMor: 'Mor',
            navnPåFar: 'Far',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: true,
        },
        barnet: {
            antallBarn: '1',
            overtakelsesdato: '2022-01-01',
            fødselsdato: '2022-01-01',
            erFødsel: false,
            erBarnetFødt: true,
        },
    },
});
export const AdopsjonMorOgFarKunMorHarRett = meta.story({
    args: {
        hvemPlanlegger: {
            type: HvemPlanleggerType.MOR_OG_FAR,
            navnPåMor: 'Mor',
            navnPåFar: 'Far',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: false,
        },
        barnet: {
            antallBarn: '1',
            overtakelsesdato: '2022-01-01',
            fødselsdato: '2022-01-01',
            erFødsel: false,
            erBarnetFødt: true,
        },
    },
});
export const FødselMorOgFarBeggeHarRett = meta.story({
    args: {
        hvemPlanlegger: {
            type: HvemPlanleggerType.MOR_OG_FAR,
            navnPåMor: 'Mor',
            navnPåFar: 'Far',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: true,
        },
        barnet: {
            antallBarn: '1',
            termindato: '2022-01-01',
            fødselsdato: '2022-01-01',
            erFødsel: true,
            erBarnetFødt: true,
        },
    },
});
export const FødselMorOgFarKunMorHarRett = meta.story({
    args: {
        hvemPlanlegger: {
            type: HvemPlanleggerType.MOR_OG_FAR,
            navnPåMor: 'Mor',
            navnPåFar: 'Far',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: false,
        },
        barnet: {
            antallBarn: '1',
            termindato: '2022-01-01',
            fødselsdato: '2022-01-01',
            erFødsel: true,
            erBarnetFødt: true,
        },
    },
});
export const FødselMorOgFarPrematur = meta.story({
    args: {
        ...FødselMorOgFarBeggeHarRett.input.args,
        barnet: {
            antallBarn: '1',
            termindato: '2021-03-01',
            fødselsdato: '2021-01-01',
            erFødsel: true,
            erBarnetFødt: true,
        },
    },
});
export const FødselMorOgFarKunFarHarRett = meta.story({
    args: {
        hvemPlanlegger: {
            type: HvemPlanleggerType.MOR_OG_FAR,
            navnPåMor: 'Mor',
            navnPåFar: 'Far',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.INGEN,
            jobberAnnenPart: true,
        },
        barnet: {
            antallBarn: '1',
            termindato: '2022-01-01',
            fødselsdato: '2022-01-01',
            erFødsel: true,
            erBarnetFødt: true,
        },
    },
});
export const FødselMorOgMedmorBeggeHarRett = meta.story({
    args: {
        hvemPlanlegger: {
            type: HvemPlanleggerType.MOR_OG_MEDMOR,
            navnPåMor: 'Mor',
            navnPåMedmor: 'Medmor',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: true,
        },
        barnet: {
            antallBarn: '1',
            termindato: '2022-01-01',
            fødselsdato: '2022-01-01',
            erFødsel: true,
            erBarnetFødt: true,
        },
    },
});
export const FødselMorOgMedmorKunMorHarRett = meta.story({
    args: {
        hvemPlanlegger: {
            type: HvemPlanleggerType.MOR_OG_MEDMOR,
            navnPåMor: 'Mor',
            navnPåMedmor: 'Medmor',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: false,
        },
        barnet: {
            antallBarn: '1',
            termindato: '2022-01-01',
            fødselsdato: '2022-01-01',
            erFødsel: true,
            erBarnetFødt: true,
        },
    },
});
export const FødselMorOgMedmorKunMedmorHarRett = meta.story({
    args: {
        hvemPlanlegger: {
            type: HvemPlanleggerType.MOR_OG_MEDMOR,
            navnPåMor: 'Mor',
            navnPåMedmor: 'Medmor',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.INGEN,
            jobberAnnenPart: true,
        },
        barnet: {
            antallBarn: '1',
            termindato: '2022-01-01',
            fødselsdato: '2022-01-01',
            erFødsel: true,
            erBarnetFødt: true,
        },
    },
});
export const FødselMorOgMedmorKunMedmorHarRettPrematur = meta.story({
    args: {
        ...FødselMorOgMedmorKunMedmorHarRett.input.args,
        barnet: {
            antallBarn: '1',
            termindato: '2021-03-01',
            fødselsdato: '2021-01-01',
            erFødsel: true,
            erBarnetFødt: true,
        },
    },
});
export const FødselFarOgFarBeggeHarRett = meta.story({
    args: {
        hvemPlanlegger: {
            type: HvemPlanleggerType.FAR_OG_FAR,
            navnPåMedfar: 'Medfar',
            navnPåFar: 'Far',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: true,
        },
        barnet: {
            antallBarn: '1',
            termindato: '2022-01-01',
            fødselsdato: '2022-01-01',
            erFødsel: true,
            erBarnetFødt: true,
        },
    },
});
export const FødselFarOgFarKunFarHarRett = meta.story({
    args: {
        hvemPlanlegger: {
            type: HvemPlanleggerType.FAR_OG_FAR,
            navnPåMedfar: 'Medfar',
            navnPåFar: 'Far',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: false,
        },
        barnet: {
            antallBarn: '1',
            termindato: '2022-01-01',
            fødselsdato: '2022-01-01',
            erFødsel: true,
            erBarnetFødt: true,
        },
    },
});
export const FødselFarOgFarKunMedfarHarRett = meta.story({
    args: {
        hvemPlanlegger: {
            type: HvemPlanleggerType.FAR_OG_FAR,
            navnPåMedfar: 'Medfar',
            navnPåFar: 'Far',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.INGEN,
            jobberAnnenPart: true,
        },
        barnet: {
            antallBarn: '1',
            termindato: '2022-01-01',
            fødselsdato: '2022-01-01',
            erFødsel: true,
            erBarnetFødt: true,
        },
    },
});
export const FødselMorAleneomsorg = meta.story({
    args: {
        hvemPlanlegger: {
            type: HvemPlanleggerType.MOR,
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
        },
        barnet: {
            antallBarn: '1',
            termindato: '2022-01-01',
            fødselsdato: '2022-01-01',
            erFødsel: true,
            erBarnetFødt: true,
        },
    },
});
export const FødselFarAleneomsorg = meta.story({
    args: {
        hvemPlanlegger: {
            type: HvemPlanleggerType.FAR,
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
        },
        barnet: {
            antallBarn: '1',
            termindato: '2022-01-01',
            fødselsdato: '2022-01-01',
            erFødsel: true,
            erBarnetFødt: true,
        },
    },
});
