import { KontoDto } from '@navikt/fp-types';

import { ikkeDeltUttak } from './ikkeDeltUttak';

describe('ikkeDeltUttak - Fødsel - Far/Medmor - WLB gjelder', () => {
    beforeAll(() => {
        vi.setSystemTime('2022-08-02');
    });

    afterAll(() => {
        vi.useRealTimers();
    });
    const famDato = '2022-08-08';
    const foreldrepenger = {
        konto: 'FORELDREPENGER',
        dager: 75,
    } satisfies KontoDto;
    const aktivitetsfriKonto = { konto: 'AKTIVITETSFRI_KVOTE', dager: 40 } satisfies KontoDto;
    const tilgjengeligeStønadskvoter = [foreldrepenger, aktivitetsfriKonto] satisfies KontoDto[];
    const erMorUfør = true;
    const bareFarMedmorHarRett = true;
    const erFarEllerMedmor = true;
    const startdato = famDato;
    it('skal legge til 8 uker etter fødsel hvis WLB gjelder og situasjon er fødsel', () => {
        const forslag = ikkeDeltUttak({
            situasjon: 'fødsel',
            famDato,
            erFarEllerMedmor,
            tilgjengeligeStønadskvoter,
            startdato,
            erMorUfør,
            bareFarMedmorHarRett,
            erAleneOmOmsorg: false,
            farOgFar: false,
        });

        // Mor har ikke rett her, så det foreslås kun den mindre aktivitetsfrie kvoten (40 dager).
        // Foreldrepenger med aktivitetskrav holdes i reserve slik at brukeren selv kan velge å bruke den.
        expect(forslag.length).toEqual(1);
        expect(forslag[0]!.fom).toEqual(startdato);
        expect(forslag[0]!.tom).toEqual('2022-09-30');
        expect(forslag[0]!.søker!.kontoType).toEqual('FORELDREPENGER');
        expect(forslag[0]!.søker!.morsAktivitet).toEqual('IKKE_OPPGITT');
    });

    it('skal legge til en periode på 8 uker etter fødsel hvis WLB gjelder og situasjon er fødsel og startdato blir satt til lørdag rett før fødsel', () => {
        const startDato1DagFørFødsel = '2022-08-07';
        const forslag = ikkeDeltUttak({
            situasjon: 'fødsel',
            famDato,
            erFarEllerMedmor,
            tilgjengeligeStønadskvoter,
            startdato: startDato1DagFørFødsel,
            erMorUfør,
            bareFarMedmorHarRett,
            erAleneOmOmsorg: false,
            farOgFar: false,
        });
        // Mor har ikke rett her, så det foreslås kun den mindre aktivitetsfrie kvoten (40 dager).
        // Foreldrepenger med aktivitetskrav holdes i reserve slik at brukeren selv kan velge å bruke den.
        expect(forslag.length).toEqual(1);
        expect(forslag[0]!.fom).toEqual(famDato);
        expect(forslag[0]!.tom).toEqual('2022-09-30');
        expect(forslag[0]!.søker!.kontoType).toEqual('FORELDREPENGER');
        expect(forslag[0]!.søker!.morsAktivitet).toEqual('IKKE_OPPGITT');
    });
});

describe('ikkeDeltUttak - Fødsel - Mor', () => {
    beforeAll(() => {
        vi.setSystemTime('2022-08-02');
    });

    afterAll(() => {
        vi.useRealTimers();
    });

    const famDato = '2022-08-08';
    const foreldrepenger = { konto: 'FORELDREPENGER', dager: 75 } satisfies KontoDto;
    const foreldrepengerFørFødsel = { konto: 'FORELDREPENGER_FØR_FØDSEL', dager: 15 } satisfies KontoDto;

    it('skal legge til FPFF 3 uker før fødsel og foreldrepenger fra fødsel', () => {
        const forslag = ikkeDeltUttak({
            situasjon: 'fødsel',
            famDato,
            erFarEllerMedmor: false,
            tilgjengeligeStønadskvoter: [foreldrepenger, foreldrepengerFørFødsel],
            startdato: '2022-07-18',
            erMorUfør: false,
            bareFarMedmorHarRett: false,
            erAleneOmOmsorg: false,
            farOgFar: false,
        });

        expect(forslag.length).toEqual(2);
        expect(forslag[0]!.søker!.kontoType).toEqual('FORELDREPENGER_FØR_FØDSEL');
        expect(forslag[0]!.søker!.forelder).toEqual('MOR');
        expect(forslag[0]!.fom).toEqual('2022-07-18');
        expect(forslag[0]!.tom).toEqual('2022-08-05');
        expect(forslag[1]!.søker!.kontoType).toEqual('FORELDREPENGER');
        expect(forslag[1]!.søker!.forelder).toEqual('MOR');
        expect(forslag[1]!.fom).toEqual('2022-08-08');
        expect(forslag[1]!.tom).toEqual('2022-11-18');
    });

    it('skal starte planen på fødselsdato uten FPFF-periode når FPFF ikke er i stønadskontoene', () => {
        const forslag = ikkeDeltUttak({
            situasjon: 'fødsel',
            famDato,
            erFarEllerMedmor: false,
            tilgjengeligeStønadskvoter: [foreldrepenger],
            erMorUfør: false,
            bareFarMedmorHarRett: false,
            erAleneOmOmsorg: false,
            farOgFar: false,
        });

        expect(forslag.length).toEqual(1);
        expect(forslag[0]!.søker!.kontoType).toEqual('FORELDREPENGER');
        expect(forslag[0]!.søker!.forelder).toEqual('MOR');
        expect(forslag[0]!.fom).toEqual('2022-08-08');
        expect(forslag[0]!.tom).toEqual('2022-11-18');
    });

    it('skal bruke valgt startdato (annen dato) før fødsel til FPFF-perioden, ikke fast 3 uker før fødsel', () => {
        const valgtStartdato = '2022-07-25';
        const forslag = ikkeDeltUttak({
            situasjon: 'fødsel',
            famDato,
            erFarEllerMedmor: false,
            tilgjengeligeStønadskvoter: [foreldrepenger, foreldrepengerFørFødsel],
            startdato: valgtStartdato,
            erMorUfør: false,
            bareFarMedmorHarRett: false,
            erAleneOmOmsorg: false,
            farOgFar: false,
        });

        expect(forslag.length).toEqual(2);
        expect(forslag[0]!.søker!.kontoType).toEqual('FORELDREPENGER_FØR_FØDSEL');
        expect(forslag[0]!.fom).toEqual(valgtStartdato);
        expect(forslag[0]!.tom).toEqual('2022-08-05');
        expect(forslag[1]!.søker!.kontoType).toEqual('FORELDREPENGER');
        expect(forslag[1]!.fom).toEqual('2022-08-08');
        expect(forslag[1]!.tom).toEqual('2022-11-18');
    });

    it('skal bruke foreldrepenger før de tre siste ukene før fødsel når mor starter tidligere enn tre uker før', () => {
        const forslag = ikkeDeltUttak({
            situasjon: 'fødsel',
            famDato,
            erFarEllerMedmor: false,
            tilgjengeligeStønadskvoter: [foreldrepenger, foreldrepengerFørFødsel],
            startdato: '2022-07-11',
            erMorUfør: false,
            bareFarMedmorHarRett: false,
            erAleneOmOmsorg: false,
            farOgFar: false,
        });

        expect(forslag.map((p) => [p.fom, p.tom, p.søker!.kontoType])).toEqual([
            ['2022-07-11', '2022-07-15', 'FORELDREPENGER'],
            ['2022-07-18', '2022-08-05', 'FORELDREPENGER_FØR_FØDSEL'],
            ['2022-08-08', '2022-11-11', 'FORELDREPENGER'],
        ]);
    });

    it('skal bruke valgt startdato (annen dato) etter fødsel uten FPFF-periode', () => {
        const valgtStartdato = '2022-08-22';
        const forslag = ikkeDeltUttak({
            situasjon: 'fødsel',
            famDato,
            erFarEllerMedmor: false,
            tilgjengeligeStønadskvoter: [foreldrepenger, foreldrepengerFørFødsel],
            startdato: valgtStartdato,
            erMorUfør: false,
            bareFarMedmorHarRett: false,
            erAleneOmOmsorg: false,
            farOgFar: false,
        });

        expect(forslag.length).toEqual(1);
        expect(forslag[0]!.søker!.kontoType).toEqual('FORELDREPENGER');
        expect(forslag[0]!.søker!.forelder).toEqual('MOR');
        expect(forslag[0]!.fom).toEqual(valgtStartdato);
    });
});

describe('ikkeDeltUttak - Fødsel - Far aleneOmOmsorg', () => {
    beforeAll(() => {
        vi.setSystemTime('2022-08-02');
    });

    afterAll(() => {
        vi.useRealTimers();
    });

    const famDato = '2022-08-08';
    const foreldrepenger = { konto: 'FORELDREPENGER', dager: 75 } satisfies KontoDto;

    it('skal gi én sammenhengende periode når far er alene om omsorg', () => {
        const forslag = ikkeDeltUttak({
            situasjon: 'fødsel',
            famDato,
            erFarEllerMedmor: true,
            tilgjengeligeStønadskvoter: [foreldrepenger],
            erMorUfør: false,
            bareFarMedmorHarRett: false,
            erAleneOmOmsorg: true,
            farOgFar: false,
        });

        expect(forslag.length).toEqual(1);
        expect(forslag[0]!.søker!.kontoType).toEqual('FORELDREPENGER');
        expect(forslag[0]!.søker!.forelder).toEqual('FAR_MEDMOR');
        expect(forslag[0]!.fom).toEqual('2022-08-08');
        expect(forslag[0]!.tom).toEqual('2022-11-18');
    });

    it('skal foreslå aktivitetsfri kvote (ikke aktivitetskrav) når bare far/medmor har rett, og holde foreldrepenger med aktivitetskrav i reserve', () => {
        const aktivitetsfriKonto = { konto: 'AKTIVITETSFRI_KVOTE', dager: 40 } satisfies KontoDto;
        const forslag = ikkeDeltUttak({
            situasjon: 'fødsel',
            famDato,
            erFarEllerMedmor: true,
            tilgjengeligeStønadskvoter: [foreldrepenger, aktivitetsfriKonto],
            erMorUfør: false,
            bareFarMedmorHarRett: true,
            erAleneOmOmsorg: false,
            farOgFar: false,
        });

        expect(forslag.length).toEqual(1);
        expect(forslag[0]!.søker!.kontoType).toEqual('FORELDREPENGER');
        expect(forslag[0]!.søker!.morsAktivitet).toEqual('IKKE_OPPGITT');
        expect(forslag[0]!.søker!.forelder).toEqual('FAR_MEDMOR');
        expect(forslag[0]!.fom).toEqual('2022-08-08');
        expect(forslag[0]!.tom).toEqual('2022-09-30');
    });
});

describe('ikkeDeltUttak - Adopsjon', () => {
    beforeAll(() => {
        vi.setSystemTime('2022-08-02');
    });

    afterAll(() => {
        vi.useRealTimers();
    });

    const famDato = '2022-08-08';
    const foreldrepenger = { konto: 'FORELDREPENGER', dager: 75 } satisfies KontoDto;
    const aktivitetsfriKonto = { konto: 'AKTIVITETSFRI_KVOTE', dager: 40 } satisfies KontoDto;

    it('skal gi mor én periode med foreldrepenger fra omsorgsovertakelsesdato', () => {
        const forslag = ikkeDeltUttak({
            situasjon: 'adopsjon',
            famDato,
            erFarEllerMedmor: false,
            tilgjengeligeStønadskvoter: [foreldrepenger],
            erMorUfør: false,
            bareFarMedmorHarRett: false,
            erAleneOmOmsorg: false,
            farOgFar: false,
        });

        expect(forslag.length).toEqual(1);
        expect(forslag[0]!.søker!.kontoType).toEqual('FORELDREPENGER');
        expect(forslag[0]!.søker!.forelder).toEqual('MOR');
        expect(forslag[0]!.fom).toEqual('2022-08-08');
        expect(forslag[0]!.tom).toEqual('2022-11-18');
    });

    it(
        'skal gi far foreldrepenger uten aktivitetskrav (aktivitetsfri kvote) når bare far har rett ved adopsjon, ' +
            'og holde foreldrepenger med aktivitetskrav i reserve',
        () => {
            const forslag = ikkeDeltUttak({
                situasjon: 'adopsjon',
                famDato,
                erFarEllerMedmor: true,
                tilgjengeligeStønadskvoter: [foreldrepenger, aktivitetsfriKonto],
                erMorUfør: false,
                bareFarMedmorHarRett: true,
                erAleneOmOmsorg: false,
                farOgFar: false,
            });

            expect(forslag.length).toEqual(1);
            expect(forslag[0]!.søker!.kontoType).toEqual('FORELDREPENGER');
            expect(forslag[0]!.søker!.forelder).toEqual('FAR_MEDMOR');
            expect(forslag[0]!.søker!.morsAktivitet).toEqual('IKKE_OPPGITT');
            expect(forslag[0]!.fom).toEqual('2022-08-08');
            expect(forslag[0]!.tom).toEqual('2022-09-30');
        },
    );
});
