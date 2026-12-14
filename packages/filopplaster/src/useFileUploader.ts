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

const uploadPendingAttachments = async ({
    pendingAttachments,
    uploadPath,
    timeout,
    setAttachments,
    controllers,
    isUnmounted,
}: {
    pendingAttachments: FileUploaderAttachment[];
    uploadPath: string;
    timeout?: number;
    setAttachments: Dispatch<SetStateAction<FileUploaderAttachment[]>>;
    controllers: Map<FileObject, AbortController>;
    isUnmounted: () => boolean;
}): Promise<void> => {
    for (const pendingAttachment of pendingAttachments) {
        if (isUnmounted()) {
            return;
        }
        if (pendingAttachment.fileObject.error) {
            continue;
        }

        const controller = new AbortController();
        controllers.set(pendingAttachment.fileObject, controller);

        const attachmentData = await uploadAttachment(
            pendingAttachment.attachmentData,
            uploadPath,
            timeout,
            controller.signal,
        ); // NOSONAR
        controllers.delete(pendingAttachment.fileObject);

        if (!controller.signal.aborted) {
            setAttachments((current) => replaceAttachment(current, { ...pendingAttachment, attachmentData }));
        }
    }
};

export const useFileUploader = ({ existingAttachments, attachmentType, skjemanummer, uploadPath, timeout }: Args) => {
    const [attachments, setAttachments] = useState(() => convertToInternalFormat(existingAttachments));
    const controllersRef = useRef(new Map<FileObject, AbortController>());
    const isUnmountedRef = useRef(false);

    useEffect(() => {
        const controllers = controllersRef.current;
        isUnmountedRef.current = false;
        return () => {
            isUnmountedRef.current = true;
            controllers.forEach((controller) => controller.abort());
            controllers.clear();
        };
    }, []);

    const saveFiles = useCallback(
        (files: FileObject[]) => {
            const pendingAttachments = files.map((file) =>
                getPendingAttachmentFromFile(file, attachmentType, skjemanummer),
            );

            setAttachments((current) => addOrReplaceAttachments(current, pendingAttachments));

            void uploadPendingAttachments({
                pendingAttachments,
                uploadPath,
                timeout,
                setAttachments,
                controllers: controllersRef.current,
                isUnmounted: () => isUnmountedRef.current,
            });
        },
        [attachmentType, skjemanummer, uploadPath, timeout],
    );

    const deleteAttachment = useCallback((fileToRemove: FileObject) => {
        controllersRef.current.get(fileToRemove)?.abort();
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
