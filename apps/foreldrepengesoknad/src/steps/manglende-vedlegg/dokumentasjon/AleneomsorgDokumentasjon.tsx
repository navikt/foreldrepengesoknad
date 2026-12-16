import { useIntl } from 'react-intl';
import { AnnenForelder, isAnnenForelderOppgitt } from 'types/AnnenForelder';
import { GyldigeSkjemanummer } from 'types/GyldigeSkjemanummer';

import { AttachmentType, Skjemanummer } from '@navikt/fp-constants';
import { Attachment } from '@navikt/fp-types';

import { OppdaterVedlegg } from '../ManglendeVedleggFormData';
import { VedleggUploader } from '../attachment-uploaders/VedleggUploader';

interface Props {
    attachments: Attachment[];
    updateAttachments: (skjemanummer: GyldigeSkjemanummer) => OppdaterVedlegg;
    annenForelder: AnnenForelder;
}

export const skalViseAleneomsorgDokumentasjon = (annenForelder: AnnenForelder | undefined): boolean =>
    !!annenForelder && isAnnenForelderOppgitt(annenForelder) && !!annenForelder.datoForAleneomsorg;

export const AleneomsorgDokumentasjon = ({ attachments, updateAttachments, annenForelder }: Props) => {
    const intl = useIntl();

    if (!skalViseAleneomsorgDokumentasjon(annenForelder)) {
        return null;
    }

    return (
        <VedleggUploader
            attachments={attachments}
            updateAttachments={updateAttachments(Skjemanummer.DOK_AV_ALENEOMSORG)}
            skjemanummer={Skjemanummer.DOK_AV_ALENEOMSORG}
            labelText={intl.formatMessage({ id: 'manglendeVedlegg.aleneomsorg.tittel' })}
            description={intl.formatMessage({ id: 'manglendeVedlegg.aleneomsorg.description' })}
            attachmentType={AttachmentType.ALENEOMSORG}
            metadataType={'BARN'}
        />
    );
};
