import { type Dispatch, type SetStateAction, useCallback, useEffect, useMemo, useRef, useState } from 'react';

import { FileObject } from '@navikt/ds-react';

import { AttachmentType, Skjemanummer } from '@navikt/fp-constants';
import { Attachment } from '@navikt/fp-types';

import type { FileUploaderAttachment } from './FileUploaderAttachment';
import {
    convertToInternalFormat,
    getPendingAttachmentFromFile,
    isAcceptedAttachment,
    isFailedAttachment,
    uploadAttachment,
} from './fileUploaderUtils';

interface Args {
    existingAttachments: Attachment[];
    attachmentType: AttachmentType;
    skjemanummer: Skjemanummer;
    uploadPath: string;
    timeout?: number;
}

const erSammeFil = ({ attachmentData: a }: FileUploaderAttachment, { attachmentData: b }: FileUploaderAttachment) =>
    a.skjemanummer === b.skjemanummer &&
    a.filename === b.filename &&
    a.filesize === b.filesize &&
    a.file.lastModified === b.file.lastModified;

const addOrReplaceAttachments = (
    currentAttachments: FileUploaderAttachment[],
    attachmentsToAdd: FileUploaderAttachment[],
): FileUploaderAttachment[] => [
    ...currentAttachments.filter((current) => !attachmentsToAdd.some((added) => erSammeFil(current, added))),
    ...attachmentsToAdd,
];

const replaceAttachment = (
    currentAttachments: FileUploaderAttachment[],
    updatedAttachment: FileUploaderAttachment,
): FileUploaderAttachment[] =>
    currentAttachments.map((a) => (a.attachmentData.id === updatedAttachment.attachmentData.id ? updatedAttachment : a));

type PendingUpload = {
    attachment: FileUploaderAttachment;
    controller: AbortController;
};

const uploadPendingAttachments = async ({
    pendingUploads,
    uploadPath,
    timeout,
    setAttachments,
    uploadsInProgress,
}: {
    pendingUploads: PendingUpload[];
    uploadPath: string;
    timeout?: number;
    setAttachments: Dispatch<SetStateAction<FileUploaderAttachment[]>>;
    uploadsInProgress: Map<FileObject, PendingUpload>;
}): Promise<void> => {
    for (const { attachment: pendingAttachment, controller } of pendingUploads) {
        if (controller.signal.aborted) {
            continue;
        }

        const attachmentData = await uploadAttachment(pendingAttachment.attachmentData, uploadPath, timeout, controller.signal); // NOSONAR
        if (uploadsInProgress.get(pendingAttachment.fileObject)?.controller === controller) {
            uploadsInProgress.delete(pendingAttachment.fileObject);
        }

        if (!controller.signal.aborted) {
            setAttachments((current) => replaceAttachment(current, { ...pendingAttachment, attachmentData }));
        }
    }
};

export const useFileUploader = ({ existingAttachments, attachmentType, skjemanummer, uploadPath, timeout }: Args) => {
    const [attachments, setAttachments] = useState(() => convertToInternalFormat(existingAttachments));
    const uploadsInProgressRef = useRef(new Map<FileObject, PendingUpload>());

    useEffect(() => {
        const uploadsInProgress = uploadsInProgressRef.current;
        return () => {
            uploadsInProgress.forEach(({ controller }) => controller.abort());
            uploadsInProgress.clear();
        };
    }, []);

    const saveFiles = useCallback(
        (files: FileObject[]) => {
            const pendingAttachments = files.map((file) =>
                getPendingAttachmentFromFile(file, attachmentType, skjemanummer),
            );

            const uploadsInProgress = uploadsInProgressRef.current;
            uploadsInProgress.forEach((upload, fileObject) => {
                if (pendingAttachments.some((pending) => erSammeFil(upload.attachment, pending))) {
                    upload.controller.abort();
                    uploadsInProgress.delete(fileObject);
                }
            });

            const pendingUploads = pendingAttachments
                .filter((attachment) => !attachment.fileObject.error)
                .map((attachment) => ({ attachment, controller: new AbortController() }));
            pendingUploads.forEach((upload) => uploadsInProgress.set(upload.attachment.fileObject, upload));

            setAttachments((current) => addOrReplaceAttachments(current, pendingAttachments));

            void uploadPendingAttachments({ pendingUploads, uploadPath, timeout, setAttachments, uploadsInProgress });
        },
        [attachmentType, skjemanummer, uploadPath, timeout],
    );

    const deleteAttachment = useCallback((fileToRemove: FileObject) => {
        uploadsInProgressRef.current.get(fileToRemove)?.controller.abort();
        uploadsInProgressRef.current.delete(fileToRemove);
        setAttachments((current) => current.filter((a) => a.fileObject !== fileToRemove));
    }, []);

    const acceptedAttachments = useMemo(() => attachments.filter(isAcceptedAttachment), [attachments]);
    const failedAttachments = useMemo(() => attachments.filter(isFailedAttachment), [attachments]);
    const successfulAttachments = useMemo(
        () => acceptedAttachments.filter((a) => a.attachmentData.pending === false).map((a) => a.attachmentData),
        [acceptedAttachments],
    );
    const hasPendingUploads = useMemo(
        () => acceptedAttachments.some((a) => a.attachmentData.pending === true),
        [acceptedAttachments],
    );

    return {
        saveFiles,
        deleteAttachment,
        acceptedAttachments,
        failedAttachments,
        successfulAttachments,
        hasPendingUploads,
    };
};
