import { HttpResponse } from 'msw';
import { MemoryRouter, Route, Routes } from 'react-router';
import { manglendeVedlegg } from 'storybookData/manglendeVedlegg/manglendeVedlegg';
import { saker } from 'storybookData/saker/saker';
import { søkerinfo } from 'storybookData/sokerinfo/sokerinfo';
import { tidslinjeHendelserFP } from 'storybookData/tidslinjeHendelser/tidslinjeHendelser.ts';

import { OversiktPersonopplysningerDto_fpoversikt } from '@navikt/fp-types';
import { withQueryClient } from '@navikt/fp-utils-test';

import preview from '../../../.storybook/preview';
import { mockHttp } from '../../../mock/mockHttp.ts';
import { SakOppslag } from '../../types/SakOppslag';
import { mapSakerDTOToSaker } from '../../utils/sakerUtils';
import { Forside } from './Forside';

type StoryArgs = {
    saker: SakOppslag;
    søkerinfo: OversiktPersonopplysningerDto_fpoversikt;
};

const meta = preview.type<{ args: StoryArgs }>().meta({
    title: 'Forside',
    decorators: [withQueryClient],
    render: (props) => {
        return (
            <MemoryRouter initialEntries={['/']}>
                <Routes>
                    <Route element={<Forside {...props} />} path="/" />
                </Routes>
            </MemoryRouter>
        );
    },
});

export const Default = meta.story({
    beforeEach({ msw }) {
        msw.use(
            mockHttp.get('saker', () => HttpResponse.json(saker)),
            mockHttp.get('tidslinje', () => HttpResponse.json(tidslinjeHendelserFP)),
            mockHttp.get('manglendeVedlegg', () => HttpResponse.json(manglendeVedlegg)),
        );
    },

    args: {
        saker: mapSakerDTOToSaker(saker),
        søkerinfo: søkerinfo,
    },
});
