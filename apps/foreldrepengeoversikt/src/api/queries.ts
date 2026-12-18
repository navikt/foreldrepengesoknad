import { queryOptions } from '@tanstack/react-query';

import { EttersendelseDto, FellesUttaksplanRequest_fpoversikt, KontoBeregningGrunnlagDto } from '@navikt/fp-types';
import { capitalizeFirstLetterInEveryWordOnly } from '@navikt/fp-utils';

import { oversiktApi } from './oversiktApi.ts';

export const søkerInfoOptions = () =>
    queryOptions({
        queryKey: ['SØKERINFO'],
        queryFn: () => oversiktApi.get('søkerInfo', { timeout: 30_000 }).json(),
        staleTime: Infinity,
        refetchOnWindowFocus: 'always',
    });

export const minidialogOptions = () =>
    queryOptions({
        queryKey: ['MINIDIALOG'],
        queryFn: () => oversiktApi.get('minidialog').json(),
    });

export const hentSakerOptions = () =>
    queryOptions({
        queryKey: ['SAKER'],
        queryFn: () => oversiktApi.get('saker').json(),
    });

export const hentUttakskvoteOptions = (body: KontoBeregningGrunnlagDto) =>
    queryOptions({
        queryKey: ['UTTAKSKVOTE', body],
        queryFn: () => oversiktApi.post('konto', body).json(),
    });

export const hentDokumenterOptions = (saksnummer: string) =>
    queryOptions({
        queryKey: ['DOKUMENTER', saksnummer],
        queryFn: () => oversiktApi.get('dokumenter', { searchParams: { saksnummer } }).json(),
    });

export const hentInntektsmelding = (saksnummer: string) =>
    queryOptions({
        queryKey: ['INNTEKTSMELDING', saksnummer],
        queryFn: async () => {
            const response = await oversiktApi.get('inntektsmelding', { searchParams: { saksnummer } }).json();

            // Versjon 1 kan ikke brukes og skal ignoreres.
            return response
                .filter((im) => im.versjon >= 2)
                .map((im) => ({
                    ...im,
                    arbeidsgiverNavn: capitalizeFirstLetterInEveryWordOnly(im.arbeidsgiverNavn) ?? '',
                }));
        },
    });

export const hentUttaksplanOptions = (body: FellesUttaksplanRequest_fpoversikt) =>
    queryOptions({
        queryKey: ['UTTAKSPLAN', body],
        queryFn: async () => {
            const response = await oversiktApi.post('uttaksplan', body);
            return response.status === 204 ? null : response.json();
        },
    });

export const hentTidslinjehendelserOptions = (saksnummer: string) =>
    queryOptions({
        queryKey: ['TIDSLINJEHENDELSER', saksnummer],
        queryFn: () => oversiktApi.get('tidslinje', { searchParams: { saksnummer } }).json(),
    });

export const hentManglendeVedleggOptions = (saksnummer: string) =>
    queryOptions({
        queryKey: ['MANGLENDE_VEDLEGG', saksnummer],
        queryFn: () => oversiktApi.get('manglendeVedlegg', { searchParams: { saksnummer } }).json(),
    });

export const sendEttersending = async (ettersending: EttersendelseDto) => {
    await oversiktApi.post('ettersend', ettersending);
};
