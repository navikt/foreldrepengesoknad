import { AttachmentType, Skjemanummer } from '@navikt/fp-constants';
import { Attachment } from '@navikt/fp-types';

import { ContextDataMap, ContextDataType } from './EsDataContext';
import { Path, REQUIRED_APP_STEPS } from './paths';
import { lagAppStegliste } from './useStepConfig';

const TERMINVEDLEGG: Attachment = {
    id: 'termin',
    filename: 'termin.pdf',
    file: new File([], 'termin.pdf'),
    pending: false,
    uploaded: true,
    type: AttachmentType.TERMINBEKREFTELSE,
    skjemanummer: Skjemanummer.TERMINBEKREFTELSE,
    innsendingsType: 'LASTET_OPP',
};
const ADOPSJONSVEDLEGG: Attachment = {
    id: 'adopsjon',
    filename: 'adopsjon.pdf',
    file: new File([], 'adopsjon.pdf'),
    pending: false,
    uploaded: true,
    type: AttachmentType.OMSORGSOVERTAKELSE,
    skjemanummer: Skjemanummer.OMSORGSOVERTAKELSE,
    innsendingsType: 'LASTET_OPP',
};

const OBLIGATORISKE_STEG = [...REQUIRED_APP_STEPS];
const STEG_MED_TERMINBEKREFTELSE = [
    Path.SØKERSITUASJON,
    Path.OM_BARNET,
    Path.TERMINBEKREFTELSE,
    Path.UTENLANDSOPPHOLD,
    Path.OPPSUMMERING,
];
const STEG_MED_ADOPSJONSBEKREFTELSE = [
    Path.SØKERSITUASJON,
    Path.OM_BARNET,
    Path.ADOPSJONSBEKREFTELSE,
    Path.UTENLANDSOPPHOLD,
    Path.OPPSUMMERING,
];
const STEG_MED_UTENLANDSOPPHOLD = [
    Path.SØKERSITUASJON,
    Path.OM_BARNET,
    Path.UTENLANDSOPPHOLD,
    Path.TIDLIGERE_UTENLANDSOPPHOLD,
    Path.SENERE_UTENLANDSOPPHOLD,
    Path.OPPSUMMERING,
];

const stegtilfeller: Array<{
    beskrivelse: string;
    data: ContextDataMap;
    forventedeSteg: Path[];
}> = [
    {
        beskrivelse: 'uten svar',
        data: {},
        forventedeSteg: OBLIGATORISKE_STEG,
    },
    {
        beskrivelse: 'valgte tidligere og senere utenlandsopphold',
        data: {
            [ContextDataType.UTENLANDSOPPHOLD]: {
                harBoddUtenforNorgeSiste12Mnd: true,
                skalBoUtenforNorgeNeste12Mnd: true,
            },
        },
        forventedeSteg: STEG_MED_UTENLANDSOPPHOLD,
    },
    {
        beskrivelse: 'lagrede utenlandsopphold uten positive svar',
        data: {
            [ContextDataType.UTENLANDSOPPHOLD]: {
                harBoddUtenforNorgeSiste12Mnd: false,
                skalBoUtenforNorgeNeste12Mnd: false,
            },
            [ContextDataType.UTENLANDSOPPHOLD_TIDLIGERE]: [{ fom: '2024-01-01', tom: '2024-02-01', landkode: 'SWE' }],
            [ContextDataType.UTENLANDSOPPHOLD_SENERE]: [{ fom: '2025-01-01', tom: '2025-02-01', landkode: 'SWE' }],
        },
        forventedeSteg: STEG_MED_UTENLANDSOPPHOLD,
    },
    {
        beskrivelse: 'termin-barn',
        data: {
            [ContextDataType.OM_BARNET]: {
                type: 'termin',
                antallBarn: 1,
                termindato: '2024-01-01',
            },
        },
        forventedeSteg: STEG_MED_TERMINBEKREFTELSE,
    },
    {
        beskrivelse: 'adopsjonsbarn',
        data: {
            [ContextDataType.OM_BARNET]: {
                type: 'adopsjon',
                adopsjonsdato: '2024-01-01',
                antallBarn: 1,
                fødselsdatoer: ['2024-01-01'],
                adopsjonAvEktefellesBarn: true,
            },
        },
        forventedeSteg: STEG_MED_ADOPSJONSBEKREFTELSE,
    },
    {
        beskrivelse: 'lagret terminvedlegg',
        data: {
            [ContextDataType.DOKUMENTASJON]: {
                terminbekreftelsedato: '2024-01-01',
                vedlegg: [TERMINVEDLEGG],
            },
        },
        forventedeSteg: STEG_MED_TERMINBEKREFTELSE,
    },
    {
        beskrivelse: 'lagret adopsjonsvedlegg',
        data: {
            [ContextDataType.DOKUMENTASJON]: {
                vedlegg: [ADOPSJONSVEDLEGG],
            },
        },
        forventedeSteg: STEG_MED_ADOPSJONSBEKREFTELSE,
    },
];

describe('lagAppStegliste', () => {
    it.each(stegtilfeller)('skal vise riktige steg: $beskrivelse', ({ data, forventedeSteg }) => {
        const hentData = <TYPE extends ContextDataType>(key: TYPE): ContextDataMap[TYPE] => data[key];

        expect(lagAppStegliste(hentData)).toEqual(forventedeSteg);
    });
});
