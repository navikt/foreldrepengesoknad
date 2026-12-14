import { act, renderHook } from '@testing-library/react';

import { AttachmentType, Skjemanummer } from '@navikt/fp-constants';

import { useFileUploader } from './useFileUploader';

const attachmentApi = vi.hoisted(() => ({
    getSaveAttachmentFetch: vi.fn(),
}));

vi.mock('./attachmentApi.ts', () => attachmentApi);

type Request = {
    signal: AbortSignal;
    resolve: (value: unknown) => void;
};

const lagFil = (navn: string) => ({
    file: new File(['hello'], navn, { type: 'application/pdf' }),
    error: false as const,
});

const ventPåAtOpplastingerErFerdige = () =>
    act(async () => {
        await new Promise((resolve) => setTimeout(resolve, 0));
    });

describe('useFileUploader', () => {
    let requests: Request[];

    beforeEach(() => {
        requests = [];
        attachmentApi.getSaveAttachmentFetch.mockImplementation(
            ({ signal }: { signal: AbortSignal }) =>
                new Promise((resolve, reject) => {
                    requests.push({ signal, resolve });
                    signal.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), {
                        once: true,
                    });
                }),
        );
    });

    afterEach(() => {
        vi.restoreAllMocks();
    });

    const renderUploader = () =>
        renderHook(() =>
            useFileUploader({
                existingAttachments: [],
                attachmentType: AttachmentType.OMSORGSOVERTAKELSE,
                skjemanummer: Skjemanummer.OMSORGSOVERTAKELSE,
                uploadPath: '/upload',
            }),
        );

    it('skal avbryte pågående opplasting ved avmontering uten å rapportere feil', async () => {
        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const { result, unmount } = renderUploader();

        act(() => {
            result.current.saveFiles([lagFil('a.pdf')]);
        });
        unmount();
        await ventPåAtOpplastingerErFerdige();

        expect(requests).toHaveLength(1);
        expect(requests[0]?.signal.aborted).toBe(true);
        expect(consoleError).not.toHaveBeenCalled();
    });

    it('skal avbryte opplastingen når vedlegget slettes under opplasting', async () => {
        const { result } = renderUploader();

        act(() => {
            result.current.saveFiles([lagFil('a.pdf')]);
        });
        const vedlegg = result.current.acceptedAttachments[0];
        act(() => {
            result.current.deleteAttachment(vedlegg!.fileObject);
        });
        await ventPåAtOpplastingerErFerdige();

        expect(requests[0]?.signal.aborted).toBe(true);
        expect(result.current.acceptedAttachments).toHaveLength(0);
        expect(result.current.failedAttachments).toHaveLength(0);
    });

    it('skal ikke laste opp et vedlegg i kø som er slettet', async () => {
        const { result } = renderUploader();

        act(() => {
            result.current.saveFiles([lagFil('a.pdf'), lagFil('b.pdf')]);
        });
        const vedleggIKø = result.current.acceptedAttachments[1];
        act(() => {
            result.current.deleteAttachment(vedleggIKø!.fileObject);
        });
        act(() => {
            requests[0]?.resolve({ success: true, data: 'uuid-a' });
        });
        await ventPåAtOpplastingerErFerdige();

        expect(requests).toHaveLength(1);
        expect(result.current.successfulAttachments.map((a) => a.filename)).toEqual(['a.pdf']);
    });
    it('skal avbryte forrige opplasting når samme fil velges på nytt', async () => {
        const { result } = renderUploader();
        const fil = lagFil('a.pdf');

        act(() => {
            result.current.saveFiles([fil]);
        });
        act(() => {
            result.current.saveFiles([{ ...fil }]);
        });
        act(() => {
            requests[1]?.resolve({ success: true, data: 'uuid-a' });
        });
        await ventPåAtOpplastingerErFerdige();

        expect(requests).toHaveLength(2);
        expect(requests[0]?.signal.aborted).toBe(true);
        expect(requests[1]?.signal.aborted).toBe(false);
        expect(result.current.successfulAttachments).toHaveLength(1);
        expect(result.current.failedAttachments).toHaveLength(0);
    });
    it('skal kunne avbryte ny opplasting når samme filobjekt velges på nytt', async () => {
        const { result, unmount } = renderUploader();
        const fil = lagFil('a.pdf');

        act(() => {
            result.current.saveFiles([fil]);
        });
        act(() => {
            result.current.saveFiles([fil]);
        });
        await ventPåAtOpplastingerErFerdige();
        unmount();

        expect(requests).toHaveLength(2);
        expect(requests[0]?.signal.aborted).toBe(true);
        expect(requests[1]?.signal.aborted).toBe(true);
    });
});
