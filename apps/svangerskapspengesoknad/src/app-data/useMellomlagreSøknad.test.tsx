import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook } from '@testing-library/react';
import ky, { type KyResponse } from 'ky';
import { ReactNode } from 'react';
import { MemoryRouter } from 'react-router';

import { SvpPersonopplysningerDto_fpoversikt } from '@navikt/fp-types';

import { ContextDataType, SvpDataContext } from './SvpDataContext';
import { SøknadRoute } from './routes';
import { useMellomlagreSøknad } from './useMellomlagreSøknad';

const PERSONINFO = {
    fnr: '11111111111',
    navn: { fornavn: 'Henrikke', etternavn: 'Ibsen' },
    kjønn: 'K',
    fødselsdato: '1979-01-28',
    arbeidsforhold: [],
    frilansoppdrag: [],
    selvstendigNæring: [],
} satisfies SvpPersonopplysningerDto_fpoversikt;

const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={new QueryClient()}>
        <MemoryRouter>
            <SvpDataContext initialState={{ [ContextDataType.APP_ROUTE]: SøknadRoute.OPPSUMMERING }}>
                {children}
            </SvpDataContext>
        </MemoryRouter>
    </QueryClientProvider>
);

describe('useMellomlagreSøknad', () => {
    afterEach(() => {
        vi.restoreAllMocks();
    });

    it('skal fullføre alle forespørsler som kommer før lagringen starter, med ett kall', async () => {
        const postMock = vi.spyOn(ky, 'post').mockResolvedValue({} as unknown as KyResponse);
        const { result } = renderHook(() => useMellomlagreSøknad(PERSONINFO, vi.fn()), { wrapper });

        const onFerdigNeste = vi.fn();
        const onFerdigFortsettSenere = vi.fn();

        let forespørsler: Array<Promise<void>> = [];
        act(() => {
            forespørsler = [
                result.current.mellomlagreOgNaviger({ onFerdig: onFerdigNeste }),
                result.current.mellomlagreOgNaviger({ naviger: false, onFerdig: onFerdigFortsettSenere }),
            ];
        });
        await act(() => Promise.all(forespørsler));

        expect(postMock).toHaveBeenCalledOnce();
        expect(onFerdigNeste).toHaveBeenCalledWith('ok');
        expect(onFerdigFortsettSenere).toHaveBeenCalledWith('ok');
    });

    it('skal fjerne feilmeldingen når en senere lagring går bra', async () => {
        vi.spyOn(ky, 'post')
            .mockRejectedValueOnce(new Error('Lagring feilet'))
            .mockResolvedValue({} as unknown as KyResponse);
        const { result } = renderHook(() => useMellomlagreSøknad(PERSONINFO, vi.fn()), { wrapper });
        const lagre = async (options?: Parameters<typeof result.current.mellomlagreOgNaviger>[0]) => {
            let forespørsel = Promise.resolve();
            act(() => {
                forespørsel = result.current.mellomlagreOgNaviger(options);
            });
            await act(() => forespørsel);
        };

        await lagre({ naviger: false, visFeilTilBruker: true });
        expect(result.current.antallLagringsfeil).toBe(1);

        await lagre();
        expect(result.current.antallLagringsfeil).toBe(0);
    });
});
