import { ContextDataType, PlanleggerDataContext } from 'appData/PlanleggerDataContext';
import { PlanleggerRoutes } from 'appData/routes';
import { ComponentProps } from 'react';
import { MemoryRouter } from 'react-router';
import { Arbeidssituasjon, Arbeidsstatus } from 'types/Arbeidssituasjon';
import { HvemPlanlegger, HvemPlanleggerType } from 'types/HvemPlanlegger';
import { HvorMye } from 'types/HvorMye';

import { DEFAULT_SATSER } from '@navikt/fp-constants';
import {
    FordelingPlanlegger,
    HvorLangPeriodePlanlegger,
    OmBarnetPlanlegger,
    UttakPeriode_fpoversikt,
} from '@navikt/fp-types';
import {
    ALENE_OM_OMSORG_80_FARMEDMOR,
    ALENE_OM_OMSORG_100_FARMEDMOR,
    DELT_UTTAK_80,
    DELT_UTTAK_100,
    IKKE_DELT_UTTAK_80_FARMEDMOR,
    IKKE_DELT_UTTAK_80_FAR_OG_FAR_ADOPSJON,
    IKKE_DELT_UTTAK_80_FAR_OG_FAR_FØDSEL,
    IKKE_DELT_UTTAK_80_MOR,
    IKKE_DELT_UTTAK_100_FARMEDMOR,
    IKKE_DELT_UTTAK_100_FAR_OG_FAR_ADOPSJON,
    IKKE_DELT_UTTAK_100_FAR_OG_FAR_FØDSEL,
    IKKE_DELT_UTTAK_100_MOR,
    IKKE_DELT_UTTAK_TO_BARN_80,
    IKKE_DELT_UTTAK_TO_BARN_100,
    MINSTERETTER,
    type SkyraMockArgs,
    skyraMockArgTypes,
    skyraMockArgs,
    withSkyraMock,
} from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { OppsummeringSteg } from './OppsummeringSteg';

type StoryArgs = {
    hvemPlanlegger: HvemPlanlegger;
    fordeling?: FordelingPlanlegger;
    hvorLangPeriode?: HvorLangPeriodePlanlegger;
    omBarnet: OmBarnetPlanlegger;
    arbeidssituasjon: Arbeidssituasjon;
    hvorMye?: HvorMye;
    uttaksplan?: UttakPeriode_fpoversikt[];
} & ComponentProps<typeof OppsummeringSteg>;

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'steg/OppsummeringSteg',
    component: OppsummeringSteg,
    render: ({
        hvemPlanlegger,
        fordeling,
        hvorLangPeriode,
        omBarnet,
        arbeidssituasjon,
        stønadskvoter,
        satser,
        hvorMye,
        uttaksplan,
    }) => {
        return (
            <MemoryRouter initialEntries={[PlanleggerRoutes.OPPSUMMERING]}>
                <PlanleggerDataContext
                    initialState={{
                        [ContextDataType.HVEM_PLANLEGGER]: hvemPlanlegger,
                        [ContextDataType.FORDELING]: fordeling,
                        [ContextDataType.HVOR_LANG_PERIODE]: hvorLangPeriode,
                        [ContextDataType.OM_BARNET]: omBarnet,
                        [ContextDataType.ARBEIDSSITUASJON]: arbeidssituasjon,
                        [ContextDataType.HVOR_MYE]: hvorMye,
                        [ContextDataType.UTTAKSPLAN]: uttaksplan,
                    }}
                >
                    <OppsummeringSteg stønadskvoter={stønadskvoter} satser={satser} />
                </PlanleggerDataContext>
            </MemoryRouter>
        );
    },
});

export const FlereForsørgereHundreProsentTermin = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        hvemPlanlegger: {
            navnPåFar: 'Espen Utvikler',
            navnPåMor: 'Klara Utvikler',
            type: HvemPlanleggerType.MOR_OG_FAR,
        },
        fordeling: {
            antallDagerSøker1: 25,
        },
        hvorMye: {
            lønnSøker1: 50_000,
            lønnSøker2: 70_000,
        },
        hvorLangPeriode: {
            dekningsgrad: '100',
        },
        omBarnet: {
            erFødsel: true,
            erBarnetFødt: false,
            termindato: '2025-07-24',
            antallBarn: '1',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: true,
        },
        stønadskvoter: {
            '100': {
                kontoer: DELT_UTTAK_100,
                minsteretter: MINSTERETTER,
            },
            '80': {
                kontoer: DELT_UTTAK_80,
                minsteretter: MINSTERETTER,
            },
        },
        uttaksplan: [
            {
                fom: '2025-07-03',
                forelder: 'MOR',
                kontoType: 'FORELDREPENGER_FØR_FØDSEL',
                tom: '2025-07-23',
                flerbarnsdager: false,
            },
            {
                fom: '2025-07-24',
                forelder: 'MOR',
                kontoType: 'MØDREKVOTE',
                tom: '2025-11-05',
                flerbarnsdager: false,
            },
            {
                fom: '2025-11-06',
                forelder: 'MOR',
                kontoType: 'FELLESPERIODE',
                tom: '2025-12-10',
                flerbarnsdager: false,
            },
            {
                fom: '2025-12-11',
                forelder: 'FAR_MEDMOR',
                kontoType: 'FELLESPERIODE',
                flerbarnsdager: false,
                tom: '2026-02-25',
            },
            {
                fom: '2026-02-26',
                forelder: 'FAR_MEDMOR',
                kontoType: 'FEDREKVOTE',
                flerbarnsdager: false,
                tom: '2026-06-10',
            },
        ],
    },
});

export const MorOgFarKunFarHarRett = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        hvemPlanlegger: {
            navnPåMor: 'Klara Utvikler',
            navnPåFar: 'Espen Utvikler',
            type: HvemPlanleggerType.MOR_OG_FAR,
        },
        hvorMye: {
            lønnSøker2: 1000,
        },
        hvorLangPeriode: {
            dekningsgrad: '100',
        },
        omBarnet: {
            erFødsel: true,
            erBarnetFødt: false,
            termindato: '2024-07-24',
            antallBarn: '1',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.INGEN,
            jobberAnnenPart: true,
        },
        stønadskvoter: {
            '80': {
                kontoer: IKKE_DELT_UTTAK_80_FARMEDMOR,
                minsteretter: MINSTERETTER,
            },
            '100': {
                kontoer: IKKE_DELT_UTTAK_100_FARMEDMOR,
                minsteretter: MINSTERETTER,
            },
        },
    },
});

export const FarOgFarFødsel = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        hvemPlanlegger: {
            navnPåFar: 'Espen Utvikler',
            navnPåMedfar: 'Anders Utvikler',
            type: HvemPlanleggerType.FAR_OG_FAR,
        },
        fordeling: undefined,
        hvorMye: {
            lønnSøker1: 1000,
            lønnSøker2: 70_000,
        },
        hvorLangPeriode: {
            dekningsgrad: '100',
        },
        omBarnet: {
            erFødsel: true,
            erBarnetFødt: false,
            termindato: '2024-11-24',
            antallBarn: '1',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: true,
        },
        stønadskvoter: {
            '100': {
                kontoer: IKKE_DELT_UTTAK_100_FARMEDMOR,
                minsteretter: MINSTERETTER,
            },
            '80': {
                kontoer: IKKE_DELT_UTTAK_80_FARMEDMOR,
                minsteretter: MINSTERETTER,
            },
        },
    },
});

export const FarOgFarAdopsjonKunFar1HarRett = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        hvemPlanlegger: {
            type: HvemPlanleggerType.FAR_OG_FAR,
        },
        fordeling: undefined,
        hvorMye: {
            lønnSøker1: 1000,
            lønnSøker2: 70_000,
        },
        hvorLangPeriode: {
            dekningsgrad: '100',
        },
        omBarnet: {
            erFødsel: false,
            termindato: '2024-07-24',
            antallBarn: '1',
            overtakelsesdato: '2024-10-13',
            fødselsdato: '2024-07-24',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: false,
        },
        stønadskvoter: {
            '80': {
                kontoer: IKKE_DELT_UTTAK_80_FAR_OG_FAR_ADOPSJON,
                minsteretter: MINSTERETTER,
            },
            '100': {
                kontoer: IKKE_DELT_UTTAK_100_FAR_OG_FAR_ADOPSJON,
                minsteretter: MINSTERETTER,
            },
        },
    },
});
export const FarOgFarAdopsjonBeggeHarRett = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        hvemPlanlegger: {
            navnPåFar: 'Espen Utvikler',
            navnPåMedfar: 'Anders Utvikler',
            type: HvemPlanleggerType.FAR_OG_FAR,
        },
        fordeling: {
            antallDagerSøker1: 25,
        },
        hvorMye: {
            lønnSøker1: 1000,
            lønnSøker2: 70_000,
        },
        hvorLangPeriode: {
            dekningsgrad: '100',
        },
        omBarnet: {
            erFødsel: false,
            erBarnetFødt: false,
            fødselsdato: '2024-07-24',
            antallBarn: '1',
            overtakelsesdato: '2024-10-13',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: true,
        },
        stønadskvoter: FlereForsørgereHundreProsentTermin.input.args?.stønadskvoter,
        uttaksplan: [
            {
                fom: '2024-09-23',
                forelder: 'MOR',
                kontoType: 'FORELDREPENGER_FØR_FØDSEL',
                tom: '2024-10-11',
                flerbarnsdager: false,
            },
            {
                fom: '2024-10-14',
                forelder: 'MOR',
                kontoType: 'MØDREKVOTE',
                tom: '2025-01-24',
                flerbarnsdager: false,
            },
            {
                fom: '2025-01-27',
                forelder: 'MOR',
                kontoType: 'FELLESPERIODE',
                tom: '2025-02-28',
                flerbarnsdager: false,
            },
            {
                fom: '2025-03-03',
                forelder: 'FAR_MEDMOR',
                kontoType: 'FELLESPERIODE',
                tom: '2025-05-16',
                flerbarnsdager: false,
            },
            {
                fom: '2025-05-19',
                forelder: 'FAR_MEDMOR',
                kontoType: 'FEDREKVOTE',
                tom: '2025-08-29',
                flerbarnsdager: false,
            },
        ],
    },
});

export const AleneforsørgerÅttiProsentFødselToBarn = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        hvemPlanlegger: {
            type: HvemPlanleggerType.MOR,
        },
        hvorMye: {
            lønnSøker1: 70_000,
        },
        hvorLangPeriode: {
            dekningsgrad: '80',
        },
        omBarnet: {
            erFødsel: true,
            erBarnetFødt: true,
            termindato: '2024-07-10',
            antallBarn: '2',
            fødselsdato: '2024-08-15',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
        },
        stønadskvoter: {
            '80': {
                kontoer: IKKE_DELT_UTTAK_TO_BARN_80,
                minsteretter: MINSTERETTER,
            },
            '100': {
                kontoer: IKKE_DELT_UTTAK_TO_BARN_100,
                minsteretter: MINSTERETTER,
            },
        },
    },
});

export const AleneforsørgerFarÅttiProsentFødsel = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        hvemPlanlegger: {
            type: HvemPlanleggerType.FAR,
        },
        hvorMye: {
            lønnSøker1: 1000,
        },
        hvorLangPeriode: {
            dekningsgrad: '80',
        },
        omBarnet: {
            erFødsel: true,
            erBarnetFødt: true,
            termindato: '2024-07-10',
            antallBarn: '1',
            fødselsdato: '2024-08-10',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
        },
        stønadskvoter: {
            '80': {
                kontoer: ALENE_OM_OMSORG_80_FARMEDMOR,
                minsteretter: MINSTERETTER,
            },
            '100': {
                kontoer: ALENE_OM_OMSORG_100_FARMEDMOR,
                minsteretter: MINSTERETTER,
            },
        },
    },
});

export const FlereForsørgereHundreProsentAdopsjon = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        hvemPlanlegger: {
            navnPåMor: 'Klara Utvikler',
            navnPåMedmor: 'Esther Utvikler',
            type: HvemPlanleggerType.MOR_OG_MEDMOR,
        },
        fordeling: {
            antallDagerSøker1: 25,
        },
        hvorMye: {
            lønnSøker1: 1000,
            lønnSøker2: 70_000,
        },
        hvorLangPeriode: {
            dekningsgrad: '100',
        },
        omBarnet: {
            erFødsel: false,
            erBarnetFødt: true,
            fødselsdato: '2024-07-10',
            antallBarn: '1',
            overtakelsesdato: '2024-10-10',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: true,
        },
        stønadskvoter: FlereForsørgereHundreProsentTermin.input.args?.stønadskvoter,
        uttaksplan: [
            {
                fom: '2024-09-19',
                forelder: 'MOR',
                kontoType: 'FORELDREPENGER_FØR_FØDSEL',
                tom: '2024-10-09',
                flerbarnsdager: false,
            },
            {
                fom: '2024-10-10',
                forelder: 'MOR',
                kontoType: 'MØDREKVOTE',
                tom: '2025-01-22',
                flerbarnsdager: false,
            },
            {
                fom: '2025-01-23',
                forelder: 'MOR',
                kontoType: 'FELLESPERIODE',
                tom: '2025-02-26',
                flerbarnsdager: false,
            },
            {
                fom: '2025-02-27',
                forelder: 'FAR_MEDMOR',
                kontoType: 'FELLESPERIODE',
                tom: '2025-05-14',
                flerbarnsdager: false,
            },
            {
                fom: '2025-05-15',
                forelder: 'FAR_MEDMOR',
                kontoType: 'FEDREKVOTE',
                tom: '2025-08-27',
                flerbarnsdager: false,
            },
        ],
    },
});

export const HarIkkeRett = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        hvemPlanlegger: {
            navnPåMor: 'Klara Utvikler',
            navnPåFar: 'Espen Utvikler',
            type: HvemPlanleggerType.MOR_OG_FAR,
        },
        omBarnet: {
            erFødsel: false,
            erBarnetFødt: true,
            fødselsdato: '2024-07-10',
            antallBarn: '1',
            overtakelsesdato: '2024-010-10',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.INGEN,
            jobberAnnenPart: false,
        },
    },
});

export const KunMorHarRett = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        hvemPlanlegger: {
            navnPåMor: 'Klara Utvikler',
            navnPåFar: 'Espen Utvikler',
            type: HvemPlanleggerType.MOR_OG_FAR,
        },
        omBarnet: {
            erFødsel: true,
            erBarnetFødt: true,
            termindato: '2024-12-01',
            fødselsdato: '2024-12-01',
            antallBarn: '1',
        },
        hvorMye: {
            lønnSøker1: 1000,
        },
        hvorLangPeriode: {
            dekningsgrad: '100',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: false,
        },
        stønadskvoter: {
            '100': {
                kontoer: IKKE_DELT_UTTAK_100_MOR,
                minsteretter: MINSTERETTER,
                tillegg: {
                    flerbarn: 0,
                    prematur: 0,
                },
            },
            '80': {
                kontoer: IKKE_DELT_UTTAK_80_MOR,
                minsteretter: MINSTERETTER,
                tillegg: {
                    flerbarn: 0,
                    prematur: 0,
                },
            },
        },
    },
});

export const AleneforsørgerMorErUfør = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        hvemPlanlegger: {
            type: HvemPlanleggerType.MOR,
        },
        omBarnet: {
            erFødsel: true,
            erBarnetFødt: false,
            termindato: '2024-10-24',
            antallBarn: '1',
        },
        hvorMye: {
            lønnSøker1: 1000,
        },
        hvorLangPeriode: {
            dekningsgrad: '100',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.UFØR,
        },
    },
});
export const OppsummeringFarOgFarKunFar2HarRett = meta.story({
    args: {
        satser: DEFAULT_SATSER,
        hvemPlanlegger: {
            navnPåFar: 'Espen Utvikler',
            navnPåMedfar: 'Hugo Utvikler',
            type: HvemPlanleggerType.FAR_OG_FAR,
        },
        omBarnet: {
            erFødsel: true,
            erBarnetFødt: false,
            termindato: '2024-10-24',
            antallBarn: '1',
        },
        hvorMye: {
            lønnSøker1: 1000,
        },
        hvorLangPeriode: {
            dekningsgrad: '100',
        },
        arbeidssituasjon: {
            status: Arbeidsstatus.INGEN,
            jobberAnnenPart: true,
        },
        stønadskvoter: {
            '80': {
                kontoer: IKKE_DELT_UTTAK_80_FAR_OG_FAR_FØDSEL,
                minsteretter: MINSTERETTER,
            },
            '100': {
                kontoer: IKKE_DELT_UTTAK_100_FAR_OG_FAR_FØDSEL,
                minsteretter: MINSTERETTER,
            },
        },
    },
});

// Skyra er mocket. Bytt samtykke og svar under Controls. Viser wrapperens tilstander, ikke at den ekte integrasjonen virker.
export const SkyraMedMock = meta.type<{ args: SkyraMockArgs }>().story({
    ...FlereForsørgereHundreProsentTermin.input,
    args: {
        ...FlereForsørgereHundreProsentTermin.input.args,
        ...skyraMockArgs,
    },
    argTypes: skyraMockArgTypes,
    decorators: [withSkyraMock],
});
