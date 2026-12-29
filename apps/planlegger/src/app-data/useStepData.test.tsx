import { renderHook, waitFor } from '@testing-library/react';
import dayjs from 'dayjs';
import { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';
import { Arbeidssituasjon, Arbeidsstatus } from 'types/Arbeidssituasjon';
import { HvemPlanlegger, HvemPlanleggerType } from 'types/HvemPlanlegger';

import { ISO_DATE_FORMAT } from '@navikt/fp-constants';
import { OmBarnetPlanlegger } from '@navikt/fp-types';
import { IntlProvider } from '@navikt/fp-ui';
import { decompressFromUrl } from '@navikt/fp-utils';

import nbMessages from '../intl/messages/nb_NO.json';
import { ContextDataType, PlanleggerDataContext } from './PlanleggerDataContext';
import { PlanleggerRoutes } from './routes';
import { useStepData } from './useStepData';

const MESSAGES_GROUPED_BY_LOCALE = {
    nb: nbMessages,
};
const getWrapper =
    (
        route: string,
        {
            barnet,
            hvemPlanlegger,
            arbeidssituasjon,
        }: {
            barnet?: OmBarnetPlanlegger;
            hvemPlanlegger?: HvemPlanlegger;
            arbeidssituasjon?: Arbeidssituasjon;
        } = {},
    ) =>
    ({ children }: { children: ReactNode }) => (
        <IntlProvider locale="nb" messagesGroupedByLocale={MESSAGES_GROUPED_BY_LOCALE}>
            <MemoryRouter initialEntries={[route]}>
                <PlanleggerDataContext
                    initialState={{
                        [ContextDataType.OM_BARNET]: barnet,
                        [ContextDataType.HVEM_PLANLEGGER]: hvemPlanlegger,
                        [ContextDataType.ARBEIDSSITUASJON]: arbeidssituasjon,
                    }}
                >
                    {children}
                </PlanleggerDataContext>
            </MemoryRouter>
        </IntlProvider>
    );

describe('useStepData', () => {
    it('skal markere fordeling som valgt når adressen har avsluttende skråstrek', async () => {
        const hvemPlanlegger = {
            type: HvemPlanleggerType.MOR_OG_FAR,
            navnPåMor: 'Helga Utvikler',
            navnPåFar: 'Espen Utvikler',
        };
        const arbeidssituasjon = {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: true,
        };

        const { result } = renderHook(() => useStepData(), {
            wrapper: getWrapper('/fordeling/', { hvemPlanlegger, arbeidssituasjon }),
        });

        await waitFor(() =>
            expect(result.current.find((step) => step.id === PlanleggerRoutes.FORDELING)?.isSelected).toBe(true),
        );
    });

    it('skal finne default-steg når ingen data er satt i context', async () => {
        const { result } = renderHook(() => useStepData(), { wrapper: getWrapper(PlanleggerRoutes.OM_PLANLEGGEREN) });

        await waitFor(() =>
            expect(result.current).toEqual([
                {
                    id: '/hvem-planlegger',
                    isSelected: false,
                    label: 'Hvem planlegger?',
                    href: expect.any(String),
                },
                {
                    id: '/om-barnet',
                    isSelected: false,
                    label: 'Barnet',
                    href: expect.any(String),
                },
                {
                    id: '/barnehageplass',
                    isSelected: false,
                    label: 'Barnehageplass',
                    href: expect.any(String),
                },
                {
                    id: '/arbeidssituasjon',
                    isSelected: false,
                    label: 'Arbeidssituasjon',
                    href: expect.any(String),
                },
                {
                    id: '/hvor-mye',
                    isSelected: false,
                    label: 'Hvor mye',
                    href: expect.any(String),
                },
                {
                    id: '/hvor-lenge',
                    isSelected: false,
                    label: 'Hvor lenge',
                    href: expect.any(String),
                },
                {
                    id: '/fordeling',
                    isSelected: false,
                    label: 'Fordeling',
                    href: expect.any(String),
                },
                {
                    id: '/planen-deres',
                    isSelected: false,
                    label: 'Planen',
                    href: expect.any(String),
                },
                {
                    id: '/oppsummering',
                    isSelected: false,
                    label: 'Oppsummering',
                    href: expect.any(String),
                },
            ]),
        );
    });

    it('skal vise arbeidssituasjon-steg når barnet er oppgitt og fødselsdato er yngre enn tre år siden', async () => {
        const barnet = {
            antallBarn: '1',
            erBarnetFødt: true,
            erFødsel: true,
            termindato: dayjs().format(ISO_DATE_FORMAT),
            fødselsdato: dayjs().format(ISO_DATE_FORMAT),
        };

        const { result } = renderHook(() => useStepData(), {
            wrapper: getWrapper(PlanleggerRoutes.OPPSUMMERING, { barnet }),
        });

        await waitFor(() =>
            expect(result.current).toEqual([
                {
                    id: '/hvem-planlegger',
                    isSelected: false,
                    label: 'Hvem planlegger?',
                    href: expect.any(String),
                },
                {
                    id: '/om-barnet',
                    isSelected: false,
                    label: 'Barnet',
                    href: expect.any(String),
                },
                {
                    id: '/barnehageplass',
                    isSelected: false,
                    label: 'Barnehageplass',
                    href: expect.any(String),
                },
                {
                    id: '/arbeidssituasjon',
                    isSelected: false,
                    label: 'Arbeidssituasjon',
                    href: expect.any(String),
                },
                {
                    id: '/hvor-mye',
                    isSelected: false,
                    label: 'Hvor mye',
                    href: expect.any(String),
                },
                {
                    id: '/hvor-lenge',
                    isSelected: false,
                    label: 'Hvor lenge',
                    href: expect.any(String),
                },
                {
                    id: '/fordeling',
                    isSelected: false,
                    label: 'Fordeling',
                    href: expect.any(String),
                },
                {
                    id: '/planen-deres',
                    isSelected: false,
                    label: 'Planen',
                    href: expect.any(String),
                },
                {
                    id: '/oppsummering',
                    isSelected: true,
                    label: 'Oppsummering',
                    href: expect.any(String),
                },
            ]),
        );
    });

    it('skal ikke vise arbeidssituasjon-steg når barnet er oppgitt og barnet er eldre enn tre år', async () => {
        const barnet = {
            antallBarn: '1',
            erBarnetFødt: true,
            erFødsel: true,
            termindato: '2020-02-02',
            fødselsdato: '2020-02-02',
        };

        const { result } = renderHook(() => useStepData(), {
            wrapper: getWrapper(PlanleggerRoutes.OPPSUMMERING, { barnet }),
        });

        await waitFor(() =>
            expect(result.current).toEqual([
                {
                    id: '/hvem-planlegger',
                    isSelected: false,
                    label: 'Hvem planlegger?',
                    href: expect.any(String),
                },
                {
                    id: '/om-barnet',
                    isSelected: false,
                    label: 'Barnet',
                    href: expect.any(String),
                },
                {
                    id: '/oppsummering',
                    isSelected: true,
                    label: 'Oppsummering',
                    href: expect.any(String),
                },
            ]),
        );
    });

    it('skal vise stegene hvor-lenge, fordeling og planen-deres når begge foreldre har rett', async () => {
        const barnet = {
            antallBarn: '1',
            erBarnetFødt: true,
            erFødsel: true,
            termindato: dayjs().format(ISO_DATE_FORMAT),
            fødselsdato: dayjs().format(ISO_DATE_FORMAT),
        };
        const hvemPlanlegger = {
            type: HvemPlanleggerType.MOR_OG_FAR,
            navnPåMor: 'Helga Utvikler',
            navnPåFar: 'Espen Utvikler',
        };
        const arbeidssituasjon = {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: true,
        };

        const { result } = renderHook(() => useStepData(), {
            wrapper: getWrapper(PlanleggerRoutes.OPPSUMMERING, { barnet, hvemPlanlegger, arbeidssituasjon }),
        });

        await waitFor(() =>
            expect(result.current).toEqual([
                {
                    id: '/hvem-planlegger',
                    isSelected: false,
                    label: 'Hvem planlegger?',
                    href: expect.any(String),
                },
                {
                    id: '/om-barnet',
                    isSelected: false,
                    label: 'Barnet',
                    href: expect.any(String),
                },
                {
                    id: '/barnehageplass',
                    isSelected: false,
                    label: 'Barnehageplass',
                    href: expect.any(String),
                },
                {
                    id: '/arbeidssituasjon',
                    isSelected: false,
                    label: 'Arbeidssituasjon',
                    href: expect.any(String),
                },
                {
                    id: '/hvor-mye',
                    isSelected: false,
                    label: 'Hvor mye',
                    href: expect.any(String),
                },
                {
                    id: '/hvor-lenge',
                    isSelected: false,
                    label: 'Hvor lenge',
                    href: expect.any(String),
                },
                {
                    id: '/fordeling',
                    isSelected: false,
                    label: 'Fordeling',
                    href: expect.any(String),
                },
                {
                    id: '/planen-deres',
                    isSelected: false,
                    label: 'Planen',
                    href: expect.any(String),
                },
                {
                    id: '/oppsummering',
                    isSelected: true,
                    label: 'Oppsummering',
                    href: expect.any(String),
                },
            ]),
        );
    });

    it('skal ikke vise barnehageplass-steg når barnet er adoptert', async () => {
        const barnet = {
            antallBarn: '1',
            erBarnetFødt: true,
            erFødsel: false,
            overtakelsesdato: dayjs().format(ISO_DATE_FORMAT),
            fødselsdato: dayjs().format(ISO_DATE_FORMAT),
        };
        const hvemPlanlegger = {
            type: HvemPlanleggerType.MOR_OG_FAR,
            navnPåMor: 'Helga Utvikler',
            navnPåFar: 'Espen Utvikler',
        };
        const arbeidssituasjon = {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: true,
        };

        const { result } = renderHook(() => useStepData(), {
            wrapper: getWrapper(PlanleggerRoutes.OPPSUMMERING, { barnet, hvemPlanlegger, arbeidssituasjon }),
        });

        await waitFor(() =>
            expect(result.current).toEqual([
                {
                    id: '/hvem-planlegger',
                    isSelected: false,
                    label: 'Hvem planlegger?',
                    href: expect.any(String),
                },
                {
                    id: '/om-barnet',
                    isSelected: false,
                    label: 'Barnet',
                    href: expect.any(String),
                },
                {
                    id: '/arbeidssituasjon',
                    isSelected: false,
                    label: 'Arbeidssituasjon',
                    href: expect.any(String),
                },
                {
                    id: '/hvor-mye',
                    isSelected: false,
                    label: 'Hvor mye',
                    href: expect.any(String),
                },
                {
                    id: '/hvor-lenge',
                    isSelected: false,
                    label: 'Hvor lenge',
                    href: expect.any(String),
                },
                {
                    id: '/fordeling',
                    isSelected: false,
                    label: 'Fordeling',
                    href: expect.any(String),
                },
                {
                    id: '/planen-deres',
                    isSelected: false,
                    label: 'Planen',
                    href: expect.any(String),
                },
                {
                    id: '/oppsummering',
                    isSelected: true,
                    label: 'Oppsummering',
                    href: expect.any(String),
                },
            ]),
        );
    });

    it('skal ikke vise steget fordeling når kun en part har rett', async () => {
        const barnet = {
            antallBarn: '1',
            erBarnetFødt: true,
            erFødsel: true,
            termindato: dayjs().format(ISO_DATE_FORMAT),
            fødselsdato: dayjs().format(ISO_DATE_FORMAT),
        };
        const hvemPlanlegger = {
            type: HvemPlanleggerType.MOR_OG_FAR,
            navnPåMor: 'Helga Utvikler',
            navnPåFar: 'Espen Utvikler',
        };
        const arbeidssituasjon = {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: false,
        };

        const { result } = renderHook(() => useStepData(), {
            wrapper: getWrapper(PlanleggerRoutes.OPPSUMMERING, { barnet, hvemPlanlegger, arbeidssituasjon }),
        });

        await waitFor(() =>
            expect(result.current).toEqual([
                {
                    id: '/hvem-planlegger',
                    isSelected: false,
                    label: 'Hvem planlegger?',
                    href: expect.any(String),
                },
                {
                    id: '/om-barnet',
                    isSelected: false,
                    label: 'Barnet',
                    href: expect.any(String),
                },
                {
                    id: '/barnehageplass',
                    isSelected: false,
                    label: 'Barnehageplass',
                    href: expect.any(String),
                },
                {
                    id: '/arbeidssituasjon',
                    isSelected: false,
                    label: 'Arbeidssituasjon',
                    href: expect.any(String),
                },
                {
                    id: '/hvor-mye',
                    isSelected: false,
                    label: 'Hvor mye',
                    href: expect.any(String),
                },
                {
                    id: '/hvor-lenge',
                    isSelected: false,
                    label: 'Hvor lenge',
                    href: expect.any(String),
                },
                {
                    id: '/planen-deres',
                    isSelected: false,
                    label: 'Planen',
                    href: expect.any(String),
                },
                {
                    id: '/oppsummering',
                    isSelected: true,
                    label: 'Oppsummering',
                    href: expect.any(String),
                },
            ]),
        );
    });

    it('skal ikke vise steget fordeling når alenesøker', async () => {
        const barnet = {
            antallBarn: '1',
            erBarnetFødt: true,
            erFødsel: true,
            termindato: dayjs().format(ISO_DATE_FORMAT),
            fødselsdato: dayjs().format(ISO_DATE_FORMAT),
        };
        const hvemPlanlegger = {
            type: HvemPlanleggerType.MOR,
            navnPåMor: 'Helga Utvikler',
        };
        const arbeidssituasjon = {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: undefined,
        };

        const { result } = renderHook(() => useStepData(), {
            wrapper: getWrapper(PlanleggerRoutes.OPPSUMMERING, { barnet, hvemPlanlegger, arbeidssituasjon }),
        });

        await waitFor(() =>
            expect(result.current).toEqual([
                {
                    id: '/hvem-planlegger',
                    isSelected: false,
                    label: 'Hvem planlegger?',
                    href: expect.any(String),
                },
                {
                    id: '/om-barnet',
                    isSelected: false,
                    label: 'Barnet',
                    href: expect.any(String),
                },
                {
                    id: '/barnehageplass',
                    isSelected: false,
                    label: 'Barnehageplass',
                    href: expect.any(String),
                },
                {
                    id: '/arbeidssituasjon',
                    isSelected: false,
                    label: 'Arbeidssituasjon',
                    href: expect.any(String),
                },
                {
                    id: '/hvor-mye',
                    isSelected: false,
                    label: 'Hvor mye',
                    href: expect.any(String),
                },
                {
                    id: '/hvor-lenge',
                    isSelected: false,
                    label: 'Hvor lenge',
                    href: expect.any(String),
                },
                {
                    id: '/planen-deres',
                    isSelected: false,
                    label: 'Planen',
                    href: expect.any(String),
                },
                {
                    id: '/oppsummering',
                    isSelected: true,
                    label: 'Oppsummering',
                    href: expect.any(String),
                },
            ]),
        );
    });

    it('skal ikke vise steget fordeling ved fødsel for far og far', async () => {
        const barnet = {
            antallBarn: '1',
            erBarnetFødt: true,
            erFødsel: true,
            termindato: dayjs().format(ISO_DATE_FORMAT),
            fødselsdato: dayjs().format(ISO_DATE_FORMAT),
        };
        const hvemPlanlegger = {
            type: HvemPlanleggerType.FAR_OG_FAR,
            navnPåFar: 'Anders Utvikler',
            navnPåMedfar: 'Espen Utvikler',
        };
        const arbeidssituasjon = {
            status: Arbeidsstatus.JOBBER,
            jobberAnnenPart: true,
        };

        const { result } = renderHook(() => useStepData(), {
            wrapper: getWrapper(PlanleggerRoutes.OPPSUMMERING, { barnet, hvemPlanlegger, arbeidssituasjon }),
        });

        await waitFor(() =>
            expect(result.current).toEqual([
                {
                    id: '/hvem-planlegger',
                    isSelected: false,
                    label: 'Hvem planlegger?',
                    href: expect.any(String),
                },
                {
                    id: '/om-barnet',
                    isSelected: false,
                    label: 'Barnet',
                    href: expect.any(String),
                },
                {
                    id: '/barnehageplass',
                    isSelected: false,
                    label: 'Barnehageplass',
                    href: expect.any(String),
                },
                {
                    id: '/arbeidssituasjon',
                    isSelected: false,
                    label: 'Arbeidssituasjon',
                    href: expect.any(String),
                },
                {
                    id: '/hvor-mye',
                    isSelected: false,
                    label: 'Hvor mye',
                    href: expect.any(String),
                },
                {
                    id: '/hvor-lenge',
                    isSelected: false,
                    label: 'Hvor lenge',
                    href: expect.any(String),
                },
                {
                    id: '/planen-deres',
                    isSelected: false,
                    label: 'Planen',
                    href: expect.any(String),
                },
                {
                    id: '/oppsummering',
                    isSelected: true,
                    label: 'Oppsummering',
                    href: expect.any(String),
                },
            ]),
        );
    });

    it('skal ikke vise stegene hvor-lenge og planen-deres når ingen har rett', async () => {
        const barnet = {
            antallBarn: '1',
            erBarnetFødt: true,
            erFødsel: true,
            termindato: dayjs().format(ISO_DATE_FORMAT),
            fødselsdato: dayjs().format(ISO_DATE_FORMAT),
        };
        const hvemPlanlegger = {
            type: HvemPlanleggerType.MOR_OG_FAR,
            navnPåMor: 'Helga Utvikler',
            navnPåFar: 'Espen Utvikler',
        };
        const arbeidssituasjon = {
            status: Arbeidsstatus.UFØR,
            jobberAnnenPart: false,
        };

        const { result } = renderHook(() => useStepData(), {
            wrapper: getWrapper(PlanleggerRoutes.OPPSUMMERING, { barnet, hvemPlanlegger, arbeidssituasjon }),
        });

        await waitFor(() =>
            expect(result.current).toEqual([
                {
                    id: '/hvem-planlegger',
                    isSelected: false,
                    label: 'Hvem planlegger?',
                    href: expect.any(String),
                },
                {
                    id: '/om-barnet',
                    isSelected: false,
                    label: 'Barnet',
                    href: expect.any(String),
                },
                {
                    id: '/barnehageplass',
                    isSelected: false,
                    label: 'Barnehageplass',
                    href: expect.any(String),
                },
                {
                    id: '/arbeidssituasjon',
                    isSelected: false,
                    label: 'Arbeidssituasjon',
                    href: expect.any(String),
                },
                {
                    id: '/oppsummering',
                    isSelected: true,
                    label: 'Oppsummering',
                    href: expect.any(String),
                },
            ]),
        );
    });

    it('skal lage href med basename og planleggerdata uten navn i URL-en', () => {
        const hvemPlanlegger: HvemPlanlegger = { type: HvemPlanleggerType.MOR_OG_FAR, navnPåMor: 'Klara Utvikler' };
        const { result } = renderHook(() => useStepData(), {
            wrapper: ({ children }: { children: ReactNode }) => (
                <IntlProvider locale="nb" messagesGroupedByLocale={MESSAGES_GROUPED_BY_LOCALE}>
                    <MemoryRouter
                        basename="/foreldrepenger/planlegger"
                        initialEntries={['/foreldrepenger/planlegger/om-barnet']}
                    >
                        <PlanleggerDataContext initialState={{ [ContextDataType.HVEM_PLANLEGGER]: hvemPlanlegger }}>
                            {children}
                        </PlanleggerDataContext>
                    </MemoryRouter>
                </IntlProvider>
            ),
        });

        const url = new URL(result.current[0]!.href!, 'http://localhost');
        expect(url.pathname).toBe('/foreldrepenger/planlegger/hvem-planlegger');
        const data = url.searchParams.get('data');
        expect(JSON.parse(decompressFromUrl(data ?? '') ?? '{}')).toEqual({
            [ContextDataType.HVEM_PLANLEGGER]: { type: HvemPlanleggerType.MOR_OG_FAR },
        });
    });
});
