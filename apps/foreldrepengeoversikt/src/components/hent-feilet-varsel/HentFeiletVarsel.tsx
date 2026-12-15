import { ReactNode } from 'react';
import { FormattedMessage } from 'react-intl';

import { Button, LocalAlert } from '@navikt/ds-react';

interface Props {
    tittel: ReactNode;
    onPrøvIgjen: () => void;
    prøverIgjen: boolean;
}

export const HentFeiletVarsel = ({ tittel, onPrøvIgjen, prøverIgjen }: Props) => (
    <LocalAlert status="error">
        <LocalAlert.Header>
            <LocalAlert.Title as="h3">{tittel}</LocalAlert.Title>
        </LocalAlert.Header>
        <LocalAlert.Content>
            <Button size="small" variant="secondary" onClick={onPrøvIgjen} loading={prøverIgjen}>
                <FormattedMessage id="felles.prøvIgjen" />
            </Button>
        </LocalAlert.Content>
    </LocalAlert>
);
