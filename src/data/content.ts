// Fictional, industry-realistic answer content used by the seed generator and the
// "Popuni demo podacima" autofill. Product and competitor names are generic/fictional.

import type { Answers, Customer, Employee } from '@/types'
import * as O from '@/features/report/options'
import type { Rng } from '@/utils/rng'
import { addDays, toISODate } from '@/lib/format'

export type Profile = 'steel' | 'construction' | 'distributor' | 'fire' | 'designer'

export function profileFor(type: string): Profile {
  switch (type) {
    case 'Čeličara / proizvođač čeličnih konstrukcija':
    case 'Izvođač AKZ / farbarski pogon':
      return 'steel'
    case 'Građevinska firma / izvođač':
    case 'Investitor / vlasnik objekta':
      return 'construction'
    case 'Distributer / trgovina':
      return 'distributor'
    case 'Izvođač PP zaštite':
      return 'fire'
    default:
      return 'designer'
  }
}

export const COMPETITORS = ['Demo Coat Systems', 'NordPaint Demo', 'Primer Industrija (demo)', 'FlameStop Demo', 'Alfa Premazi (demo)', 'KorZaštita Demo']

export const PRODUCTS = [
  'Epoksidni osnovni i poliuretanski završni premazi',
  'Intumescentni premazi za čelične konstrukcije',
  'Protivpožarni malteri',
  'Antikorozivna zaštita industrijskih objekata',
  'Redovna potrošnja premaza u proizvodnom pogonu',
  'Protivpožarni zaptivni sistemi za prodore',
  'Cink-silikatni osnovni premaz za čelik',
]

const NEEDS: Record<Profile, string[]> = {
  steel: [
    'Sistem antikorozivne zaštite za čelične nosače hale, kategorija korozivnosti C3, uz kraće vreme sušenja zbog kapaciteta farbare.',
    'Zamena postojećeg osnovnog premaza zbog problema sa prionljivošću na peskiranim površinama.',
    'Intumescentni premaz za čelične profile sa zahtevanom otpornošću na požar R60.',
    'Stalni dobavljač epoksidnog osnovnog i PU završnog premaza za serijsku proizvodnju.',
  ],
  construction: [
    'Protivpožarna zaštita čelične konstrukcije poslovnog objekta; specifikacija još nije zaključena.',
    'Protivpožarni malter za AB i čelične elemente u podzemnoj garaži.',
    'Antikorozivna zaštita čeličnih elemenata nadstrešnice i spoljnih stepeništa.',
    'Zaptivanje prodora instalacija kroz protivpožarne zidove na stambenom kompleksu.',
  ],
  distributor: [
    'Proširenje asortimana premazima za antikorozivnu zaštitu za profesionalne kupce.',
    'Uvođenje protivpožarnih proizvoda u ponudu i obuka prodajnog osoblja.',
    'Bolji rokovi isporuke i stalna dostupnost najprodavanijih artikala.',
  ],
  fire: [
    'Intumescentni premazi i protivpožarni malteri za više aktivnih gradilišta.',
    'Sistem za zaptivanje prodora sa kompletnom dokumentacijom za tehnički prijem.',
    'Tehnička podrška pri proračunu debljine suvog filma za R90.',
  ],
  designer: [
    'Tehnička dokumentacija i opisi sistema za unos u projektnu specifikaciju.',
    'Uporedni prikaz sistema protivpožarne zaštite čelika za projekat u fazi PZI.',
    'Preporuka sistema antikorozivne zaštite za industrijski objekat.',
  ],
}

const PROBLEMS = [
  'Kupac navodi da su rokovi isporuke postojećeg dobavljača produženi na 4–5 nedelja.',
  'Nezadovoljstvo tehničkom podrškom na objektu; nema odgovora na reklamaciju.',
  'Cena postojećeg sistema je porasla; traže alternativu uz istu trajnost.',
  'Nedostaje kompletna dokumentacija za tehnički prijem objekta.',
  'Problem sa vremenom sušenja koje usporava proizvodnju.',
  'Kupac nije naveo konkretan problem; zadovoljan je postojećim dobavljačem.',
]

const SUMMARIES = [
  'Kupac je potvrdio da priprema nabavku za naredni kvartal. Predstavili smo sistem i dogovorili dostavu tehničke dokumentacije. Utvrđeno je da odluku donosi direktor uz mišljenje tehnologa. Nije poznata tačna količina; procena je okvirna.',
  'Razgovor je vođen sa rukovodiocem proizvodnje. Kupac trenutno koristi proizvode konkurencije i navodi probleme sa rokovima. Ponudili smo probnu primenu na jednom elementu. Ostaje nepoznato ko odobrava promenu sistema.',
  'Upoznavanje sa kupcem i predstavljanje programa protivpožarne zaštite. Kupac nema trenutni projekat, ali očekuje dva objekta sledeće godine. Lična procena: kupac je zainteresovan za dugoročnu saradnju.',
  'Kupac je zatražio ponudu za definisanu količinu. Tehnički zahtevi su dostavljeni od strane projektanta. Dogovoren je tehnički sastanak sa nadzorom. Cena konkurencije nije poznata.',
]

const CONCLUSIONS = [
  'Činjenice: kupac ima stalnu potrošnju i nezadovoljan je rokovima. Procena: realna mogućnost preuzimanja dela potrošnje u narednih 6 meseci.',
  'Kupac je važan zbog uticaja na specifikaciju više objekata. Trenutno nema konkretnog projekta; potencijal srednji.',
  'Utvrđena je konkretna prilika sa poznatim rokom. Ključno je dostaviti ponudu i dokumentaciju pre konkurencije.',
  'Trenutno nema potencijala jer je kupac vezan ugovorom sa postojećim dobavljačem do kraja godine.',
]

const AGREEMENTS = [
  'Komercijalista šalje ponudu i tehnički list do kraja nedelje; kupac potvrđuje količine.',
  'Tehnička služba organizuje probnu primenu u pogonu kupca; kupac obezbeđuje uzorak čelika.',
  'Dostavljamo dokumentaciju za projektanta; kupac zakazuje sastanak sa investitorom.',
  'Ništa konkretno nije dogovoreno – kupac čeka odluku investitora; ponovni kontakt za mesec dana.',
]

const NEXT_GOALS = ['Slanje ponude', 'Odgovor na ponudu', 'Tehnički sastanak', 'Dostava specifikacije', 'Odluka kupca', 'Provera realizacije', 'Probna primena u pogonu']

const PROJECT_NAMES = [
  'Hala za skladištenje', 'Proširenje proizvodnog pogona', 'Poslovni objekat', 'Logistički centar', 'Stambeno-poslovni kompleks',
  'Rekonstrukcija mosta', 'Tržni centar', 'Industrijska hala', 'Garaža', 'Distributivni centar', 'Energetski objekat', 'Sportska hala',
]

export function projectNameFor(rng: Rng, customer: Customer): string {
  return `${rng.pick(PROJECT_NAMES)} „Demo ${rng.pick(['Sever', 'Jug', 'Istok', 'Zapad', 'Centar', 'Park', 'Luka'])}“ – ${customer.city} (investitor: Demo Investor ${rng.int(1, 9)})`
}

const D: Record<'D1' | 'D2' | 'D3', Record<string, string[]>> = {
  D1: {
    d1_1: ['Čelične konstrukcije hala i nadstrešnica, rezervoari i nosači za energetiku.', 'Montažne čelične hale i konstrukcije za poljoprivredu.'],
    d1_2: ['Ima sopstvenu farbaru sa peskarnikom; nanošenje airless pištoljem.', 'Pripremu radi kooperant, farbanje u sopstvenom pogonu četkom i airless sistemom.'],
    d1_3: ['Peskarenje Sa 2½, dvokomponentni epoksid + PU završni sloj.', 'Ručna priprema St 2, alkidni osnovni premaz.'],
    d1_4: ['Okvirno 1.200 l mesečno / oko 9.000 m² godišnje.', 'Oko 15 t premaza godišnje (okvirno).'],
    d1_5: ['Brzina sušenja i manji broj slojeva; traže sertifikate za C4.', 'Najvažnija je cena, zatim debljina u jednom sloju.'],
    d1_6: ['Da, na oko trećini projekata traži se R30–R60.', 'Povremeno, kada investitor to zahteva.'],
  },
  D2: {
    d2_1: ['Dva objekta u izgradnji i jedan u fazi projekta, početak radova na proleće.', 'Aktuelan stambeni kompleks; naredni objekat je logistički centar.'],
    d2_2: ['Investitor: Demo Investor; projektant: Demo Projekt biro; nadzor nije poznat.', 'Investitor i nadzor poznati; izvođač PP radova nije izabran.'],
    d2_3: ['Sistem je definisan projektom, ali postoji mogućnost predlaganja ekvivalenta.', 'Nije definisan; prostor za predlog alternative.'],
    d2_4: ['Tehničko rešenje odobrava nadzor; materijal naručuje izvođač.', 'Odobrava projektant, plaća investitor.'],
    d2_5: ['Nabavka u roku od 2 meseca; potrebna tehnička podrška na objektu.', 'Izvođenje u trećem kvartalu; podrška nije potrebna.'],
  },
  D3: {
    d3_1: ['Zastupa dva brenda građevinske hemije i jedan brend industrijskih boja.', 'Prodaje alate i boje za profesionalce.'],
    d3_2: ['Nedostaju protivpožarni premazi i zaptivni sistemi.', 'Nema ponudu antikorozivnih sistema za čelik.'],
    d3_3: ['Maloprodaja i direktna prodaja izvođačima; teritorija severna Srbija.', 'Mreža od tri prodajna objekta, kupci su manji izvođači.'],
    d3_4: ['Ima skladište i dva komercijalista, bez tehničke podrške.', 'Skladište da; tehnička podrška ograničena.'],
    d3_5: ['Početni asortiman od 15 artikala, rabat po dogovoru, plaćanje 60 dana, podrška u katalozima.', 'Manje početne količine, plaćanje 45 dana, obuka prodavaca.'],
  },
}

const CONTACT_FIRST = ['Marko', 'Jelena', 'Nikola', 'Ivana', 'Stefan', 'Milica', 'Dušan', 'Tamara', 'Vladimir', 'Ana', 'Đorđe', 'Snežana', 'Bojan', 'Maja', 'Željko', 'Katarina']
const CONTACT_LAST = ['Demić', 'Primerović', 'Testić', 'Uzorković', 'Probić', 'Demonić', 'Fiktić', 'Modelić', 'Šablonović', 'Ogledić']
export const randomContactName = (rng: Rng) => `${rng.pick(CONTACT_FIRST)} ${rng.pick(CONTACT_LAST)}`

export interface GenerateOptions {
  project: 'Da' | 'Ne' | 'Još nije utvrđeno'
  visitAt: Date
  opportunity?: {
    id?: string
    projectName: string
    stage: string
    product: string
    quantity: number | null
    unit: string | null
    quantityStatus: string | null
    valueStatus: 'Procenjeno' | 'Nije procenjeno'
    value: number | null
    currency: string | null
    valueBasis: string
    probability: string
    expectedDate: string | null
  }
}

/** Builds a complete, valid report answer set for a customer. */
export function generateAnswers(rng: Rng, customer: Customer, employee: Employee, opts: GenerateOptions): Answers {
  const profile = profileFor(customer.type)
  const a: Answers = {
    q1: opts.visitAt.toISOString(),
    q2: employee.id,
    q3: customer.id,
    q4: `${customer.city}, ${customer.address}`,
    q5: customer.type,
    q6: customer.contactName,
    q6_phone: customer.contactPhone,
    q6_email: customer.contactEmail,
    q7: customer.contactFunction,
    q8: rng.pick(O.DECISION_ROLES),
    q9: rng.pick(O.VISIT_PURPOSES.filter((p) => p !== 'Drugo' && (profile === 'distributor' || p !== 'Razvoj distributerske saradnje'))),
    q10: rng.sample(O.MEETING_TOPICS.filter((t) => t !== 'Drugo' && (profile === 'distributor' || t !== 'Distributerska saradnja')), rng.int(1, 3)),
    q11: rng.pick(NEEDS[profile]),
    q12: rng.chance(0.25) ? 'Nije poznato / nije otkriveno.' : `Koristi proizvode ${rng.pick(COMPETITORS)}; nabavlja preko lokalnog distributera.`,
    q13: rng.pick(PROBLEMS),
    q14: `${rng.pick(PRODUCTS)} – predstavljeno za primenu na ${rng.pick(['čeličnim nosačima', 'halama', 'AB konstrukcijama', 'rezervoarima', 'prodorima instalacija'])}.`,
    q15: rng.pick(O.CUSTOMER_REACTIONS.filter((r) => r !== 'Drugo')),
    q15_note: rng.pick(['Traži ponudu sa rokom isporuke.', 'Traži tehnički list i sertifikate.', 'Odluka posle sastanka sa investitorom.', '']),
    q16: rng.pick(SUMMARIES),
    q17: opts.project,
    q27: rng.chance(0.2) ? 'Nije pomenuto.' : `${rng.pick(COMPETITORS)} – ${rng.pick(['osnovni premaz', 'intumescentni premaz', 'protivpožarni malter', 'PU završni premaz'])}`,
    q28: rng.chance(0.2) ? ['Ništa konkretno nije saznato'] : rng.sample(O.COMPETITION_INFO.slice(0, 7), rng.int(1, 3)),
    q29: rng.sample(O.SELECTION_CRITERIA.slice(0, 7), rng.int(1, 3)),
    q30: rng.pick(['Konkurentna cena i rok isporuke do 10 dana.', 'Uspešna probna primena i odobrenje projektanta.', 'Kompletna dokumentacija i sertifikati.', 'Bolji uslovi plaćanja (60 dana).']),
    q31: rng.pick(O.COMPETITOR_DOCS),
    q32: rng.pick(O.MEETING_RESULTS),
    q33: rng.pick(CONCLUSIONS),
    q34: rng.pick(AGREEMENTS),
    q35_date: toISODate(addDays(opts.visitAt, rng.int(3, 30))),
    q35_goal: rng.pick(NEXT_GOALS),
    q36: rng.chance(0.65) ? ['Nije potrebna'] : rng.sample(O.SUPPORT_NEEDED.slice(1, 6), rng.int(1, 2)),
    q37: customer.potential,
    q38: rng.pick(['Godišnja potrošnja i stalni projekti.', 'Uticaj na specifikaciju više objekata.', 'Mala potrošnja, povremene nabavke.', 'Nema dovoljno podataka za procenu.']),
    q39: [],
  }
  if (a.q31 === 'Dostavio' || a.q31 === 'Obećao da dostavi') a.q31_note = 'Tehnički list konkurentskog proizvoda, kupac dostavlja e-mailom u roku od 7 dana.'
  if ((a.q36 as string[])[0] !== 'Nije potrebna') a.q36_note = 'Potrebna je provera tehničkog rešenja i kalkulacija cene u roku od 5 dana.'
  if (opts.project !== 'Ne') {
    const op = opts.opportunity
    if (op) {
      a.q18 = op.projectName
      a.q19 = op.stage
      a.q20 = op.product
      if (op.quantity !== null) {
        a.q21_qty = op.quantity
        a.q21_unit = op.unit
        a.q21_status = op.quantityStatus
      }
      a.q22 = rng.pick(['Kategorija korozivnosti C3, trajnost H (preko 15 godina).', 'Zahtevana otpornost na požar R60, podloga čelik, peskarenje Sa 2½.', 'Klasifikacija i dokumentacija za tehnički prijem.', ''])
      a.q23 = rng.pick(['Projektant i nadzor utiču, investitor odobrava.', 'Tehnolog predlaže, direktor odobrava.', 'Nabavka odlučuje uz mišljenje projektanta.'])
      if (op.expectedDate) a.q24 = op.expectedDate
      a.q25_status = op.valueStatus
      if (op.valueStatus === 'Procenjeno') {
        a.q25_value = op.value
        a.q25_currency = op.currency
        a.q25_basis = op.valueBasis
      }
      a.q26 = op.probability
      a.q26_note = 'Procena komercijaliste na osnovu razgovora.'
      if (op.id) a.opportunityLink = op.id
    }
  }
  const sub = O.CUSTOMER_TYPE_TO_D[customer.type]
  if (sub) for (const [k, v] of Object.entries(D[sub])) a[k] = rng.pick(v)
  return a
}
