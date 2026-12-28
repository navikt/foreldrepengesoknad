import { renderHook } from '@testing-library/react';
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

interface Planleggerdata {
    barnet?: OmBarnetPlanlegger;
    hvemPlanlegger?: HvemPlanlegger;
    arbeidssituasjon?: Arbeidssituasjon;
}

const getWrapper =
    (route: PlanleggerRoutes, { barnet, hvemPlanlegger, arbeidssituasjon }: Planleggerdata = {}) =>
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

const BARN_FØDT_I_DAG = {
    antallBarn: '1',
    erBarnetFødt: true,
    erFødsel: true,
    termindato: dayjs().format(ISO_DATE_FORMAT),
    fødselsdato: dayjs().format(ISO_DATE_FORMAT),
};
const MOR_OG_FAR: HvemPlanlegger = {
    type: HvemPlanleggerType.MOR_OG_FAR,
    navnPåMor: 'Helga Utvikler',
    navnPåFar: 'Espen Utvikler',
};
const BEGGE_JOBBER = { status: Arbeidsstatus.JOBBER, jobberAnnenPart: true };

const hentStegIder = (data: Planleggerdata) => {
    const { result } = renderHook(() => useStepData(), { wrapper: getWrapper(PlanleggerRoutes.OPPSUMMERING, data) });
    return result.current.map((steg) => steg.id);
};

describe('useStepData', () => {
    it('skal vise alle steg med tittel og lenke når ingen data er satt i context', () => {
        const { result } = renderHook(() => useStepData(), { wrapper: getWrapper(PlanleggerRoutes.OM_PLANLEGGEREN) });

        const href = expect.any(String);
        expect(result.current).toEqual([
            { id: '/hvem-planlegger', label: 'Hvem planlegger?', isSelected: false, href },
            { id: '/om-barnet', label: 'Barnet', isSelected: false, href },
            { id: '/barnehageplass', label: 'Barnehageplass', isSelected: false, href },
            { id: '/arbeidssituasjon', label: 'Arbeidssituasjon', isSelected: false, href },
            { id: '/hvor-mye', label: 'Hvor mye', isSelected: false, href },
            { id: '/hvor-lenge', label: 'Hvor lenge', isSelected: false, href },
            { id: '/fordeling', label: 'Fordeling', isSelected: false, href },
            { id: '/planen-deres', label: 'Planen', isSelected: false, href },
            { id: '/oppsummering', label: 'Oppsummering', isSelected: false, href },
        ]);
    });

    it('skal markere bare steget brukeren står på som valgt', () => {
        const { result } = renderHook(() => useStepData(), { wrapper: getWrapper(PlanleggerRoutes.OPPSUMMERING) });

        const valgteSteg = result.current.filter((steg) => steg.isSelected);
        expect(valgteSteg.map((steg) => steg.id)).toEqual(['/oppsummering']);
    });

    it('skal vise arbeidssituasjon-steg når barnet er oppgitt og fødselsdato er yngre enn tre år siden', () => {
        expect(hentStegIder({ barnet: BARN_FØDT_I_DAG })).toEqual([
            '/hvem-planlegger',
            '/om-barnet',
            '/barnehageplass',
            '/arbeidssituasjon',
            '/hvor-mye',
            '/hvor-lenge',
            '/fordeling',
            '/planen-deres',
            '/oppsummering',
        ]);
    });

    it('skal ikke vise arbeidssituasjon-steg når barnet er oppgitt og barnet er eldre enn tre år', () => {
        const barnet = { ...BARN_FØDT_I_DAG, termindato: '2020-02-02', fødselsdato: '2020-02-02' };

        expect(hentStegIder({ barnet })).toEqual(['/hvem-planlegger', '/om-barnet', '/oppsummering']);
    });

    it('skal vise stegene hvor-lenge, fordeling og planen-deres når begge foreldre har rett', () => {
        expect(
            hentStegIder({ barnet: BARN_FØDT_I_DAG, hvemPlanlegger: MOR_OG_FAR, arbeidssituasjon: BEGGE_JOBBER }),
        ).toEqual([
            '/hvem-planlegger',
            '/om-barnet',
            '/barnehageplass',
            '/arbeidssituasjon',
            '/hvor-mye',
            '/hvor-lenge',
            '/fordeling',
            '/planen-deres',
            '/oppsummering',
        ]);
    });

    it('skal ikke vise barnehageplass-steg når barnet er adoptert', () => {
        const barnet = {
            antallBarn: '1',
            erBarnetFødt: true,
            erFødsel: false,
            overtakelsesdato: dayjs().format(ISO_DATE_FORMAT),
            fødselsdato: dayjs().format(ISO_DATE_FORMAT),
        };

        expect(hentStegIder({ barnet, hvemPlanlegger: MOR_OG_FAR, arbeidssituasjon: BEGGE_JOBBER })).toEqual([
            '/hvem-planlegger',
            '/om-barnet',
            '/arbeidssituasjon',
            '/hvor-mye',
            '/hvor-lenge',
            '/fordeling',
            '/planen-deres',
            '/oppsummering',
        ]);
    });

    it('skal ikke vise steget fordeling når kun en part har rett', () => {
        const arbeidssituasjon = { status: Arbeidsstatus.JOBBER, jobberAnnenPart: false };

        expect(hentStegIder({ barnet: BARN_FØDT_I_DAG, hvemPlanlegger: MOR_OG_FAR, arbeidssituasjon })).toEqual([
            '/hvem-planlegger',
            '/om-barnet',
            '/barnehageplass',
            '/arbeidssituasjon',
            '/hvor-mye',
            '/hvor-lenge',
            '/planen-deres',
            '/oppsummering',
        ]);
    });

    it('skal ikke vise steget fordeling når alenesøker', () => {
        const hvemPlanlegger: HvemPlanlegger = { type: HvemPlanleggerType.MOR };
        const arbeidssituasjon = { status: Arbeidsstatus.JOBBER, jobberAnnenPart: undefined };

        expect(hentStegIder({ barnet: BARN_FØDT_I_DAG, hvemPlanlegger, arbeidssituasjon })).toEqual([
            '/hvem-planlegger',
            '/om-barnet',
            '/barnehageplass',
            '/arbeidssituasjon',
            '/hvor-mye',
            '/hvor-lenge',
            '/planen-deres',
            '/oppsummering',
        ]);
    });

    it('skal ikke vise steget fordeling ved fødsel for far og far', () => {
        const hvemPlanlegger: HvemPlanlegger = {
            type: HvemPlanleggerType.FAR_OG_FAR,
            navnPåFar: 'Anders Utvikler',
            navnPåMedfar: 'Espen Utvikler',
        };

        expect(hentStegIder({ barnet: BARN_FØDT_I_DAG, hvemPlanlegger, arbeidssituasjon: BEGGE_JOBBER })).toEqual([
            '/hvem-planlegger',
            '/om-barnet',
            '/barnehageplass',
            '/arbeidssituasjon',
            '/hvor-mye',
            '/hvor-lenge',
            '/planen-deres',
            '/oppsummering',
        ]);
    });

    it('skal ikke vise stegene hvor-mye, hvor-lenge, fordeling og planen-deres når ingen har rett', () => {
        const arbeidssituasjon = { status: Arbeidsstatus.UFØR, jobberAnnenPart: false };

        expect(hentStegIder({ barnet: BARN_FØDT_I_DAG, hvemPlanlegger: MOR_OG_FAR, arbeidssituasjon })).toEqual([
            '/hvem-planlegger',
            '/om-barnet',
            '/barnehageplass',
            '/arbeidssituasjon',
            '/oppsummering',
        ]);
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
