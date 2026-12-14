import { act, renderHook, waitFor } from '@testing-library/react';

import { AttachmentType, Skjemanummer } from '@navikt/fp-constants';

import { useFileUploader } from './useFileUploader';

const attachmentApi = vi.hoisted(() => ({
    getSaveAttachmentFetch: vi.fn(),
}));

vi.mock('./attachmentApi.ts', () => attachmentApi);

describe('useFileUploader', () => {
    let requestSignal: AbortSignal | undefined;

    beforeEach(() => {
        requestSignal = undefined;
        attachmentApi.getSaveAttachmentFetch.mockImplementation(
            ({ signal }: { signal?: AbortSignal }) =>
                new Promise((_resolve, reject) => {
                    requestSignal = signal;
                    signal?.addEventListener('abort', () => reject(new DOMException('Aborted', 'AbortError')), {
                        once: true,
                    });
                }),
        );
    });

    afterEach(() => {
        vi.restoreAllMocks();
        vi.clearAllMocks();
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

    const startUpload = (saveFiles: (files: Array<{ file: File; error: false }>) => void) => {
        act(() => {
            saveFiles([{ file: new File(['hello'], 'test.pdf', { type: 'application/pdf' }), error: false }]);
        });
    };

    it('skal avbryte pågående opplasting ved avmontering uten å rapportere feil', async () => {
        const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
        const { result, unmount } = renderUploader();

        startUpload(result.current.saveFiles);
        await waitFor(() => expect(attachmentApi.getSaveAttachmentFetch).toHaveBeenCalled());

        unmount();

        expect(requestSignal?.aborted).toBe(true);
        await waitFor(() => expect(consoleError).not.toHaveBeenCalled());
    });

    it('skal avbryte opplastingen når vedlegget slettes under opplasting', async () => {
        const { result } = renderUploader();

        startUpload(result.current.saveFiles);
        await waitFor(() => expect(attachmentApi.getSaveAttachmentFetch).toHaveBeenCalled());

        const uploadingAttachment = result.current.acceptedAttachments[0];
        if (uploadingAttachment === undefined) {
            throw new Error('Expected an attachment to be uploading');
        }
        act(() => {
            result.current.deleteAttachment(uploadingAttachment.fileObject);
        });

        expect(requestSignal?.aborted).toBe(true);
        expect(result.current.acceptedAttachments).toHaveLength(0);
        expect(result.current.failedAttachments).toHaveLength(0);
    });
});
