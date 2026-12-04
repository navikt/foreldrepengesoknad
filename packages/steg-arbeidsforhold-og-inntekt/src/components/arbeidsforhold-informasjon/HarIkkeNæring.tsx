import { FormattedMessage } from 'react-intl';

import { Alert } from '@navikt/ds-react';

interface Props {
    harNæring: boolean;
}

export const HarIkkeNæring = ({ harNæring }: Props) => {
    if (harNæring) {
        return null;
    }

    return (
        <Alert variant="info" size="small">
            <FormattedMessage id="inntektsinformasjon.næring.ingenRegistrerteNæringer" />
        </Alert>
    );
};
