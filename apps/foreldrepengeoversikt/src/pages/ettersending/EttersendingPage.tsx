import { PlusIcon } from '@navikt/aksel-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { FormEvent, useState } from 'react';
import { FormattedMessage, IntlShape, useIntl } from 'react-intl';
import { Link, useParams, useSearchParams } from 'react-router';
import { Sak } from 'types/Sak.ts';
import { SakOppslag } from 'types/SakOppslag.ts';

import {
    BodyLong,
    BodyShort,
    Button,
    GuidePanel,
    HStack,
    LocalAlert,
    Link as NAVLink,
    Select,
    VStack,
} from '@navikt/ds-react';

import { AttachmentType, Skjemanummer } from '@navikt/fp-constants';
import { FileUploader } from '@navikt/fp-filopplaster';
import { Attachment, EttersendelseDto, Ytelse } from '@navikt/fp-types';
import { useSidetittel } from '@navikt/fp-ui';
import { notEmpty } from '@navikt/fp-validation';

import { API_URLS } from '../../api/oversiktApi.ts';
import {
    hentDokumenterOptions,
    hentManglendeVedleggOptions,
    hentSakerOptions,
    hentTidslinjehendelserOptions,
    sendEttersending,
    søkerInfoOptions,
} from '../../api/queries.ts';
import { EttersendingHeader } from '../../components/header/Header';
import { ScrollToTop } from '../../components/scroll-to-top/ScrollToTop';
import { PageRouteLayout } from '../../routes/ForeldrepengeoversiktRoutes';
import { getAlleYtelser } from '../../utils/sakerUtils';
import { getRelevanteSkjemanummer } from '../../utils/skjemanummerUtils';

const mapYtelse = (sakstype: Ytelse) => {
    if (sakstype === 'ENGANGSSTØNAD') {
        return API_URLS.lastOppESVedlegg;
    }
    if (sakstype === 'FORELDREPENGER') {
        return API_URLS.lastOppFPVedlegg;
    }
    return API_URLS.lastOppSVPVedlegg;
};

const DEFAULT_OPTION = 'default';

const getSkjemanummerTextMap = (intl: IntlShape, sak: Sak): Record<Skjemanummer, string> => {
    const skjemanummerTextMap = {} as Record<Skjemanummer, string>;

    for (const skjemanr of getRelevanteSkjemanummer(sak)) {
        skjemanummerTextMap[skjemanr] = intl.formatMessage({ id: `ettersendelse.${skjemanr}` });
    }

    return skjemanummerTextMap;
};

const getAttachmentTypeSelectOptions = (intl: IntlShape, manglendeSkjemanummer: string[], sak: Sak | undefined) => {
    if (!sak) {
        return null;
    }

    return (
        <>
            <option value={DEFAULT_OPTION} disabled={false} hidden={false}>
                <FormattedMessage id="ettersendelse.select.defaultValue" />
            </option>
            {getRelevanteSkjemanummer(sak)
                .filter((skjemanummer) =>
                    manglendeSkjemanummer.length === 0 ? true : manglendeSkjemanummer.includes(skjemanummer),
                )
                .map((skjemanummer) => ({
                    skjemanummer,
                    text: intl.formatMessage({ id: `ettersendelse.${skjemanummer}` }),
                }))
                .toSorted((selectOption, nextSelectOption) => {
                    if (selectOption.skjemanummer === Skjemanummer.ANNET) {
                        return 1;
                    }
                    return selectOption.text.localeCompare(nextSelectOption.text);
                })
                .map(({ skjemanummer, text }) => (
                    <option value={skjemanummer} key={skjemanummer}>
                        {text}
                    </option>
                ))}
        </>
    );
};

const konverterSelectVerdi = (selectText: string): Skjemanummer | typeof DEFAULT_OPTION => {
    if (selectText === DEFAULT_OPTION) {
        return selectText;
    }

    // eslint-disable-next-line unicorn/no-useless-coercion
    const snr = Object.values(Skjemanummer).find((value) => value.toString() === selectText);
    if (snr) {
        return snr;
    }

    throw new Error('Valgt skjemanr finnes ikke');
};

type Props = {
    saker: SakOppslag;
};

const EttersendingPageInner = ({ saker }: Props) => {
    const intl = useIntl();
    const queryClient = useQueryClient();
    useSidetittel(intl.formatMessage({ id: 'lastOppDokumenter' }));
    const params = useParams();
    const søkerInfo = useQuery(søkerInfoOptions()).data;

    const [searchParams] = useSearchParams();
    const skjematypeParam = searchParams.get('skjematype');
    const manglendeSkjemanummer = skjematypeParam ? skjematypeParam.split(',') : [];
    const alleYtelser = getAlleYtelser(saker);
    const sak = alleYtelser.find((ytelse) => ytelse.saksnummer === params.saksnummer);
    const relevantSkjemanummer = sak
        ? getRelevanteSkjemanummer(sak).filter((skjemanummer) =>
              manglendeSkjemanummer.length === 0 ? true : manglendeSkjemanummer.includes(skjemanummer),
          )
        : [];
    const initialType = relevantSkjemanummer.length === 1 ? relevantSkjemanummer[0]! : DEFAULT_OPTION;
    const [type, setType] = useState<Skjemanummer | typeof DEFAULT_OPTION>(initialType);
    const [vedlegg, setVedlegg] = useState<Attachment[]>([]);
    const [avventerVedlegg, setAvventerVedlegg] = useState(false);

    const updateAttachments = (v: Attachment[], hasPendingUploads: boolean) => {
        setVedlegg(v);
        setAvventerVedlegg(hasPendingUploads);
    };

    const { mutate, isPending, isError, isSuccess } = useMutation({
        mutationFn: (valuesToSend: EttersendelseDto) => sendEttersending(valuesToSend),
        onSuccess: (_data, { saksnummer }) => {
            void queryClient.invalidateQueries({ queryKey: hentDokumenterOptions(saksnummer).queryKey });
            void queryClient.invalidateQueries({ queryKey: hentTidslinjehendelserOptions(saksnummer).queryKey });
            void queryClient.invalidateQueries({ queryKey: hentManglendeVedleggOptions(saksnummer).queryKey });
            void queryClient.invalidateQueries({ queryKey: hentSakerOptions().queryKey, refetchType: 'none' });
        },
    });

    const onSubmit = (e: FormEvent) => {
        e.preventDefault();

        mutate({
            saksnummer: sak!.saksnummer,
            type: sak!.ytelse,
            fnr: notEmpty(søkerInfo).fnr,
            vedlegg,
        });
    };

    return (
        <>
            {/* Statusregionen (<output>) må finnes i DOM før kvitteringen settes inn for at skjermlesere skal lese den opp */}
            <output className={isSuccess ? 'mb-4 block' : undefined}>
                {isSuccess && (
                    <LocalAlert status="success" role="none">
                        <LocalAlert.Header>
                            <LocalAlert.Title>
                                <FormattedMessage id="ettersending.dokumenterSendt" />
                            </LocalAlert.Title>
                        </LocalAlert.Header>
                    </LocalAlert>
                )}
            </output>
            {isSuccess || isError ? (
                <VStack gap="space-16">
                    <ScrollToTop />
                    {isError && (
                        <LocalAlert status="error">
                            <LocalAlert.Header>
                                <LocalAlert.Title>
                                    <FormattedMessage id="ettersending.sendingFeilet.tittel" />
                                </LocalAlert.Title>
                            </LocalAlert.Header>
                            <LocalAlert.Content>
                                <FormattedMessage id="ettersending.sendingFeilet" />
                            </LocalAlert.Content>
                        </LocalAlert>
                    )}
                    <NAVLink as={Link} to={`/sak/${sak!.saksnummer}`}>
                        <FormattedMessage id="miniDialog.kvittering.gåTilbakeTilSaken" />
                    </NAVLink>
                </VStack>
            ) : (
                <form onSubmit={onSubmit}>
                    <VStack gap="space-16">
                        <BodyLong>
                            Dokumentene du laster opp vil bli lagt ved søknaden din. Du må velge hva dokumentene
                            inneholder for at saksbehandlerene i Nav skal kunne behandle saken din.
                        </BodyLong>
                        <BodyShort>
                            <FormattedMessage id="ettersending.formatInformasjon" />
                        </BodyShort>
                        <NAVLink target="_blank" href="https://www.nav.no/brukerstotte#sende-soknad-pa-nett">
                            <FormattedMessage id="ettersending.bildeGuide" />
                        </NAVLink>
                        <Select
                            className="mb-4"
                            label={intl.formatMessage({ id: 'ettersending.hva' })}
                            onChange={(event) => setType(konverterSelectVerdi(event.target.value))}
                            value={type}
                        >
                            {getAttachmentTypeSelectOptions(intl, manglendeSkjemanummer, sak)}
                        </Select>
                        {type !== DEFAULT_OPTION && (
                            <FileUploader
                                label={intl.formatMessage({ id: 'EttersendingPage.dokumenter' })}
                                updateAttachments={updateAttachments}
                                attachmentType={AttachmentType.MORS_AKTIVITET_DOKUMENTASJON}
                                skjemanummer={type}
                                existingAttachments={vedlegg}
                                uploadPath={mapYtelse(sak!.ytelse)}
                                skjemanummerTextMap={sak ? getSkjemanummerTextMap(intl, sak) : undefined}
                            />
                        )}
                        {vedlegg && vedlegg.length > 0 && vedlegg.length <= 40 && (
                            <HStack>
                                <Button
                                    type="submit"
                                    icon={<PlusIcon aria-hidden={true} />}
                                    loading={isPending || avventerVedlegg}
                                    disabled={isPending || avventerVedlegg}
                                >
                                    Legg ved sak
                                </Button>
                            </HStack>
                        )}
                        {vedlegg && vedlegg.length > 40 && (
                            <GuidePanel>
                                Du kan bare laste opp 40 dokumenter på en gang. Hvis du skal laste opp flere enn 40
                                dokumenter kan du gjøre det i flere omganger.
                            </GuidePanel>
                        )}
                    </VStack>
                </form>
            )}
        </>
    );
};

export function EttersendingPage({ saker }: Props) {
    return (
        <PageRouteLayout header={<EttersendingHeader />}>
            <EttersendingPageInner saker={saker} />
        </PageRouteLayout>
    );
}
