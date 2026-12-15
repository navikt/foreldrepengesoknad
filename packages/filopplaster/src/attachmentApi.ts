import ky, { HTTPError, TimeoutError } from 'ky';

import { Attachment, AttachmentUploadError, AttachmentUploadSuccess } from '@navikt/fp-types';

export const getSaveAttachmentFetch = async ({
    uploadPath,
    timeout = 1000 * 60 * 3,
    attachment,
    signal,
}: {
    uploadPath: string;
    timeout?: number;
    attachment: Attachment;
    signal?: AbortSignal;
}) => {
    const formData = new FormData();
    formData.append('id', attachment.id);
    formData.append('vedlegg', attachment.file, attachment.filename);

    try {
        const response = await ky.post<string>(uploadPath, {
            body: formData,
            timeout, // Store vedlegg 10MB over dårlig nett kan ta så lang tid som 3 minutter
            signal,
        });
        return {
            success: true,
            data: await response.json<string>(),
        } satisfies AttachmentUploadSuccess;
    } catch (error) {
        return handleUploadError(error);
    }
};

const handleHTTPError = (error: HTTPError): AttachmentUploadError => {
    const status = error.response.status;

    if (status >= 400 && status < 500) {
        const data = error.data as AttachmentUploadError | undefined;
        if (data && 'feilkode' in data) {
            return data;
        }
    }

    return {
        success: false,
        feilkode: 'SERVER_ERROR',
    };
};

const handleUploadError = (error: unknown): AttachmentUploadError => {
    if (error instanceof TimeoutError) {
        return {
            success: false,
            feilkode: 'TIMEOUT',
        };
    }

    if (error instanceof HTTPError) {
        return handleHTTPError(error);
    }

    return {
        success: false,
        feilkode: 'SERVER_ERROR',
    };
};
