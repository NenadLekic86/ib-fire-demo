// Schema-driven definition of the original "IZVEŠTAJ O OBILASKU KUPCA" form.
// Wording, options and instructions follow the Word document verbatim.
// Rendering lives in src/components/forms; validation in ./validation.ts.

import type { Answers } from '@/types'
import * as O from './options'

export type InputKind =
  | 'datetime'
  | 'date'
  | 'employee'
  | 'customer'
  | 'text'
  | 'textarea'
  | 'single'
  | 'multi'
  | 'number'
  | 'opportunity'
  | 'attachments'
  | 'dsubsection'

export interface InputDef {
  id: string
  kind: InputKind
  label?: string
  options?: readonly string[]
  placeholder?: string
  required: boolean | ((a: Answers) => boolean)
  visible?: (a: Answers) => boolean
  /** When set, selecting this option clears all others (multi select). */
  exclusive?: string[]
  readOnly?: boolean
  layout?: 'chips' | 'radio' | 'select'
  width?: 'full' | 'half' | 'third'
}

export interface QuestionDef {
  /** Original question number (1–39) or D-code such as "D1.3". */
  number: string
  id: string
  label: string
  status: 'OBAVEZNO' | 'USLOVNO'
  typeHint: string
  help?: string
  source?: string
  visible?: (a: Answers) => boolean
  inputs: InputDef[]
}

export interface SectionDef {
  id: 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G'
  title: string
  shortTitle: string
  intro: string
  visible?: (a: Answers) => boolean
  questions: QuestionDef[]
}

// ---- helpers ---------------------------------------------------------------

export const str = (a: Answers, id: string): string => {
  const v = a[id]
  return typeof v === 'string' ? v : typeof v === 'number' ? String(v) : ''
}
export const arr = (a: Answers, id: string): string[] => {
  const v = a[id]
  return Array.isArray(v) ? (v as unknown[]).filter((x): x is string => typeof x === 'string') : []
}

export const projectAnswer = (a: Answers) => str(a, 'q17')
export const hasProject = (a: Answers) => projectAnswer(a) === 'Da'
export const projectDetailsVisible = (a: Answers) => projectAnswer(a) === 'Da' || projectAnswer(a) === 'Još nije utvrđeno'

export function activeDSubsection(a: Answers): O.DSubsection | null {
  const mapped = O.CUSTOMER_TYPE_TO_D[str(a, 'q5')]
  if (mapped) return mapped
  const manual = str(a, 'd_manual')
  return manual === 'D1' || manual === 'D2' || manual === 'D3' ? manual : null
}
const dVisible = (sub: O.DSubsection) => (a: Answers) => activeDSubsection(a) === sub
const valueEstimated = (a: Answers) => str(a, 'q25_status') === 'Procenjeno'
const supportRequested = (a: Answers) => arr(a, 'q36').some((x) => x !== 'Nije potrebna')

// ---- sections --------------------------------------------------------------

export const REPORT_SECTIONS: SectionDef[] = [
  {
    id: 'A',
    title: 'A. PODACI O POSETI',
    shortTitle: 'Podaci o poseti',
    intro: 'Obavezno za svaki obilazak.',
    questions: [
      {
        number: '1', id: 'q1', label: 'Datum i vreme posete', status: 'OBAVEZNO', typeHint: 'datum/vreme',
        inputs: [{ id: 'q1', kind: 'datetime', required: true, width: 'half' }],
      },
      {
        number: '2', id: 'q2', label: 'Komercijalista', status: 'OBAVEZNO', typeHint: 'izbor iz baze',
        help: 'Popunjava se automatski prema izabranom demo zaposlenom.',
        inputs: [{ id: 'q2', kind: 'employee', required: true, readOnly: true, width: 'half' }],
      },
      {
        number: '3', id: 'q3', label: 'Firma / kupac', status: 'OBAVEZNO', typeHint: 'izbor iz baze ili unos novog kupca',
        help: 'Pretraga po nazivu firme, šifri kupca ili gradu. Podaci poznatog kupca popunjavaju se automatski.',
        inputs: [{ id: 'q3', kind: 'customer', required: true }],
      },
      {
        number: '4', id: 'q4', label: 'Lokacija sastanka ili objekta', status: 'OBAVEZNO', typeHint: 'kratak tekst',
        help: 'Grad i, kada je važno, adresa ili naziv gradilišta/pogona.',
        inputs: [{ id: 'q4', kind: 'text', required: true }],
      },
      {
        number: '5', id: 'q5', label: 'Tip kupca', status: 'OBAVEZNO', typeHint: 'jedan izbor',
        help: 'Tip kupca određuje koja dodatna pitanja (celina D) se prikazuju.',
        inputs: [{ id: 'q5', kind: 'single', options: O.CUSTOMER_TYPES, required: true, layout: 'select' }],
      },
      {
        number: '6', id: 'q6', label: 'Sagovornik – ime i prezime', status: 'OBAVEZNO', typeHint: 'kratak tekst',
        help: 'Ako nije poznato, upisati „nije identifikovano“ i navesti razlog u napomeni.',
        source: 'Excel dodaje kontakt podatke sagovornika (opciono).',
        inputs: [
          { id: 'q6', kind: 'text', required: true, label: 'Ime i prezime' },
          { id: 'q6_phone', kind: 'text', required: false, label: 'Telefon (opciono)', width: 'half' },
          { id: 'q6_email', kind: 'text', required: false, label: 'E-mail (opciono)', width: 'half' },
        ],
      },
      {
        number: '7', id: 'q7', label: 'Funkcija sagovornika', status: 'OBAVEZNO', typeHint: 'jedan izbor + dopuna',
        inputs: [
          { id: 'q7', kind: 'single', options: O.CONTACT_FUNCTIONS, required: true, layout: 'select', width: 'half' },
          { id: 'q7_note', kind: 'text', required: (a) => str(a, 'q7') === 'Drugo', label: 'Dopuna', width: 'half' },
        ],
      },
      {
        number: '8', id: 'q8', label: 'Uloga sagovornika u odluci', status: 'OBAVEZNO', typeHint: 'jedan izbor',
        inputs: [{ id: 'q8', kind: 'single', options: O.DECISION_ROLES, required: true, layout: 'radio' }],
      },
      {
        number: '9', id: 'q9', label: 'Primarna svrha posete', status: 'OBAVEZNO', typeHint: 'jedan izbor',
        inputs: [{ id: 'q9', kind: 'single', options: O.VISIT_PURPOSES, required: true, layout: 'radio' }],
      },
    ],
  },
  {
    id: 'B',
    title: 'B. SADRŽAJ SASTANKA I POTREBE KUPCA',
    shortTitle: 'Sadržaj i potrebe',
    intro: 'Obavezno za svaki obilazak. Odgovori treba da budu konkretni; izbegavati samo „predstavljeni proizvodi“ ili „kupac zainteresovan“.',
    questions: [
      {
        number: '10', id: 'q10', label: 'Glavna tema sastanka', status: 'OBAVEZNO', typeHint: 'više izbora',
        inputs: [
          { id: 'q10', kind: 'multi', options: O.MEETING_TOPICS, required: true, layout: 'chips' },
          { id: 'q10_note', kind: 'text', required: (a) => arr(a, 'q10').includes('Drugo'), label: 'Dopuna (Drugo)', visible: (a) => arr(a, 'q10').includes('Drugo') },
        ],
      },
      {
        number: '11', id: 'q11', label: 'Šta je kupcu trenutno potrebno?', status: 'OBAVEZNO', typeHint: 'kratak tekst',
        help: 'Navedite primenu, proizvod/sistem ili problem koji kupac želi da reši. Ako potreba nije utvrđena, napišite šta treba proveriti.',
        inputs: [{ id: 'q11', kind: 'textarea', required: true }],
      },
      {
        number: '12', id: 'q12', label: 'Šta kupac trenutno koristi i od koga nabavlja?', status: 'OBAVEZNO', typeHint: 'kratak tekst',
        help: 'Navesti poznate proizvođače, proizvode ili dobavljače. Ako kupac nije otkrio podatke, upisati „nije poznato / nije otkriveno“.',
        inputs: [{ id: 'q12', kind: 'textarea', required: true }],
      },
      {
        number: '13', id: 'q13', label: 'Koji problem, zahtev ili razlog za promenu je kupac naveo?', status: 'OBAVEZNO', typeHint: 'kratak tekst',
        help: 'Zabeležiti izjavu kupca što vernije: cena, kvalitet, rok isporuke, tehnička podrška, dokumentacija, dostupnost ili drugo. Ako problema nema, navesti.',
        inputs: [{ id: 'q13', kind: 'textarea', required: true }],
      },
      {
        number: '14', id: 'q14', label: 'Koji naši proizvodi/sistemi su predstavljeni ili razmatrani?', status: 'OBAVEZNO', typeHint: 'kratak tekst',
        help: 'Navesti tačan naziv proizvoda ili grupu proizvoda i za koju primenu je razmatran. Ako ništa nije predstavljeno, upisati razlog.',
        inputs: [{ id: 'q14', kind: 'textarea', required: true }],
      },
      {
        number: '15', id: 'q15', label: 'Reakcija / odgovor kupca', status: 'OBAVEZNO', typeHint: 'jedan izbor + dopuna',
        help: 'U dopuni navesti šta je kupac tačno tražio ili zbog čega nije zainteresovan.',
        inputs: [
          { id: 'q15', kind: 'single', options: O.CUSTOMER_REACTIONS, required: true, layout: 'radio' },
          { id: 'q15_note', kind: 'text', required: (a) => str(a, 'q15') === 'Drugo', label: 'Dopuna' },
        ],
      },
      {
        number: '16', id: 'q16', label: 'Najvažnije informacije sa sastanka', status: 'OBAVEZNO', typeHint: 'duži tekst',
        help: 'Sažmite razgovor u 3–6 rečenica: šta je kupac rekao, šta smo mi ponudili, koje činjenice su utvrđene i šta ostaje nepoznato. Odvojiti činjenice od lične procene.',
        inputs: [{ id: 'q16', kind: 'textarea', required: true }],
      },
    ],
  },
  {
    id: 'C',
    title: 'C. KONKRETNA POSLOVNA PRILIKA / PROJEKAT',
    shortTitle: 'Poslovna prilika',
    intro: 'Uslovno: popuniti kada postoji imenovani projekat, planirana nabavka ili prepoznatljiva potreba. Ako prilike nema, označiti „Ne“ — detaljna pitanja o projektu se tada preskaču.',
    questions: [
      {
        number: '17', id: 'q17', label: 'Da li postoji konkretan projekat ili planirana nabavka?', status: 'USLOVNO', typeHint: 'da/ne/neutvrđeno',
        help: 'Ako izaberete „Ne“, pitanja 18–26 se preskaču. Ako izaberete „Još nije utvrđeno“, unesite samo poznate podatke – procene nisu obavezne.',
        inputs: [
          { id: 'q17', kind: 'single', options: O.PROJECT_EXISTS, required: true, layout: 'radio' },
          { id: 'opportunityLink', kind: 'opportunity', required: false, visible: hasProject, label: 'Povezivanje sa poslovnom prilikom' },
        ],
      },
      {
        number: '18', id: 'q18', label: 'Naziv projekta, investitor i lokacija', status: 'USLOVNO', typeHint: 'kratak tekst',
        help: 'Uneti sve poznate podatke; nepoznato ostaviti prazno ili označiti „nije poznato“.',
        visible: projectDetailsVisible,
        inputs: [{ id: 'q18', kind: 'text', required: hasProject }],
      },
      {
        number: '19', id: 'q19', label: 'Faza projekta', status: 'USLOVNO', typeHint: 'jedan izbor',
        visible: projectDetailsVisible,
        inputs: [{ id: 'q19', kind: 'single', options: O.PROJECT_STAGES, required: hasProject, layout: 'select' }],
      },
      {
        number: '20', id: 'q20', label: 'Traženi proizvod, sistem i namena', status: 'USLOVNO', typeHint: 'kratak tekst',
        help: 'Npr. epoksidni osnovni + PU završni premaz; intumescentni premaz za čelične profile; protivpožarni malter za AB/čeličnu konstrukciju.',
        visible: projectDetailsVisible,
        inputs: [{ id: 'q20', kind: 'text', required: hasProject }],
      },
      {
        number: '21', id: 'q21', label: 'Procena količine / površine', status: 'USLOVNO', typeHint: 'broj + jedinica',
        help: 'Uneti samo ako postoji osnov za procenu: l, kg, t, m² ili kom. Označiti da li je količina potvrđena ili okvirna.',
        source: 'Excel: „Procena količine / kg čelika /m2“.',
        visible: projectDetailsVisible,
        inputs: [
          { id: 'q21_qty', kind: 'number', required: false, label: 'Količina', width: 'third' },
          { id: 'q21_unit', kind: 'single', options: O.QUANTITY_UNITS, required: (a) => str(a, 'q21_qty') !== '', label: 'Jedinica', layout: 'select', width: 'third' },
          { id: 'q21_status', kind: 'single', options: O.QUANTITY_STATUS, required: (a) => str(a, 'q21_qty') !== '', label: 'Status procene', layout: 'select', width: 'third' },
        ],
      },
      {
        number: '22', id: 'q22', label: 'Poznati tehnički zahtevi', status: 'USLOVNO', typeHint: 'kratak tekst',
        help: 'Uneti samo ono što je kupac/projektant dostavio: npr. kategorija korozivnosti i trajnost, priprema podloge, zahtevana otpornost na požar, podloga, klasifikacija ili dokumentacija. Nepoznato nije potrebno nagađati.',
        visible: projectDetailsVisible,
        inputs: [{ id: 'q22', kind: 'textarea', required: false }],
      },
      {
        number: '23', id: 'q23', label: 'Ko utiče na specifikaciju i ko odobrava izbor?', status: 'USLOVNO', typeHint: 'kratak tekst',
        help: 'Imena/funkcije investitora, projektanta, nadzora, izvođača, tehnologa i nabavke, ako su poznati.',
        visible: projectDetailsVisible,
        inputs: [{ id: 'q23', kind: 'text', required: false }],
      },
      {
        number: '24', id: 'q24', label: 'Očekivani termin nabavke / primene', status: 'USLOVNO', typeHint: 'datum ili period',
        visible: projectDetailsVisible,
        inputs: [
          { id: 'q24', kind: 'date', required: false, label: 'Datum (opciono)', width: 'half' },
          { id: 'q24_period', kind: 'text', required: false, label: 'ili period (npr. „II kvartal 2027.“)', width: 'half' },
        ],
      },
      {
        number: '25', id: 'q25', label: 'Procena vrednosti prilike i valuta', status: 'USLOVNO', typeHint: 'broj + valuta',
        help: 'Navesti osnov procene. Ako vrednost nije poznata, označiti „nije procenjeno“; ne izmišljati iznos.',
        visible: projectDetailsVisible,
        inputs: [
          { id: 'q25_status', kind: 'single', options: O.VALUE_STATUS, required: hasProject, layout: 'radio' },
          { id: 'q25_value', kind: 'number', required: valueEstimated, visible: valueEstimated, label: 'Iznos', width: 'half' },
          { id: 'q25_currency', kind: 'single', options: O.CURRENCIES, required: valueEstimated, visible: valueEstimated, label: 'Valuta', layout: 'select', width: 'half' },
          { id: 'q25_basis', kind: 'text', required: valueEstimated, visible: valueEstimated, label: 'Osnov procene' },
        ],
      },
      {
        number: '26', id: 'q26', label: 'Verovatnoća realizacije', status: 'USLOVNO', typeHint: 'jedan izbor',
        help: 'Procena komercijaliste, ne potvrđena činjenica. Kratko obrazložiti.',
        visible: projectDetailsVisible,
        inputs: [
          { id: 'q26', kind: 'single', options: O.PROBABILITIES, required: hasProject, layout: 'chips' },
          { id: 'q26_note', kind: 'text', required: false, label: 'Kratko obrazloženje' },
        ],
      },
    ],
  },
  {
    id: 'D',
    title: 'D. PITANJA PREMA TIPU KUPCA',
    shortTitle: 'Pitanja prema tipu',
    intro: 'Uslovno: popuniti samo relevantan pododeljak. Nije potrebno odgovoriti na sva tri.',
    questions: [
      {
        number: 'D', id: 'd_manual', label: 'Relevantan pododeljak', status: 'USLOVNO', typeHint: 'jedan izbor',
        help: 'Za ovaj tip kupca izvorni dokument ne definiše dodatna pitanja. Po potrebi izaberite relevantan pododeljak (opciono).',
        visible: (a) => !O.CUSTOMER_TYPE_TO_D[str(a, 'q5')],
        inputs: [{ id: 'd_manual', kind: 'dsubsection', required: false }],
      },
      // D1
      { number: 'D1.1', id: 'd1_1', label: 'Koje vrste konstrukcija/proizvoda obrađuje i za koje namene?', status: 'USLOVNO', typeHint: 'kratak tekst', visible: dVisible('D1'), inputs: [{ id: 'd1_1', kind: 'textarea', required: false }] },
      { number: 'D1.2', id: 'd1_2', label: 'Da li ima sopstveni pogon za pripremu i farbanje? Koja oprema i način nanošenja se koriste, ako su poznati?', status: 'USLOVNO', typeHint: 'kratak tekst', visible: dVisible('D1'), inputs: [{ id: 'd1_2', kind: 'textarea', required: false }] },
      { number: 'D1.3', id: 'd1_3', label: 'Koju pripremu površine i postojeći sistem premaza koristi?', status: 'USLOVNO', typeHint: 'kratak tekst', visible: dVisible('D1'), inputs: [{ id: 'd1_3', kind: 'textarea', required: false }] },
      { number: 'D1.4', id: 'd1_4', label: 'Kolika je približna mesečna/godišnja potrošnja ili površina koja se štiti?', status: 'USLOVNO', typeHint: 'kratak tekst', visible: dVisible('D1'), inputs: [{ id: 'd1_4', kind: 'text', required: false }] },
      { number: 'D1.5', id: 'd1_5', label: 'Koji su najvažniji zahtevi: brzina sušenja, broj slojeva, debljina, otpornost, izgled, sertifikati ili cena?', status: 'USLOVNO', typeHint: 'kratak tekst', source: 'Samo u Word dokumentu (nije u Excel listu DODATNA PITANJA).', visible: dVisible('D1'), inputs: [{ id: 'd1_5', kind: 'textarea', required: false }] },
      { number: 'D1.6', id: 'd1_6', label: 'Da li postoji potreba za PP zaštitom čelika na njihovim projektima?', status: 'USLOVNO', typeHint: 'kratak tekst', visible: dVisible('D1'), inputs: [{ id: 'd1_6', kind: 'text', required: false }] },
      // D2
      { number: 'D2.1', id: 'd2_1', label: 'Koji su aktuelni i naredni objekti na kojima može postojati potreba za našim proizvodima?', status: 'USLOVNO', typeHint: 'kratak tekst', visible: dVisible('D2'), inputs: [{ id: 'd2_1', kind: 'textarea', required: false }] },
      { number: 'D2.2', id: 'd2_2', label: 'Ko je investitor, projektant, izvođač specijalističkih radova i nadzor, ako su poznati?', status: 'USLOVNO', typeHint: 'kratak tekst', visible: dVisible('D2'), inputs: [{ id: 'd2_2', kind: 'textarea', required: false }] },
      { number: 'D2.3', id: 'd2_3', label: 'Da li je proizvod/sistem već definisan projektom ili postoji mogućnost predlaganja alternative?', status: 'USLOVNO', typeHint: 'kratak tekst', visible: dVisible('D2'), inputs: [{ id: 'd2_3', kind: 'text', required: false }] },
      { number: 'D2.4', id: 'd2_4', label: 'Ko odobrava tehničko rešenje, a ko naručuje i plaća materijal?', status: 'USLOVNO', typeHint: 'kratak tekst', visible: dVisible('D2'), inputs: [{ id: 'd2_4', kind: 'text', required: false }] },
      { number: 'D2.5', id: 'd2_5', label: 'Koji su rokovi nabavke i izvođenja i da li postoji potreba za tehničkom podrškom na objektu?', status: 'USLOVNO', typeHint: 'kratak tekst', visible: dVisible('D2'), inputs: [{ id: 'd2_5', kind: 'text', required: false }] },
      // D3
      { number: 'D3.1', id: 'd3_1', label: 'Koje brendove i kategorije proizvoda trenutno zastupa/prodaje?', status: 'USLOVNO', typeHint: 'kratak tekst', visible: dVisible('D3'), inputs: [{ id: 'd3_1', kind: 'textarea', required: false }] },
      { number: 'D3.2', id: 'd3_2', label: 'Koje kategorije ili proizvodi nedostaju u asortimanu?', status: 'USLOVNO', typeHint: 'kratak tekst', visible: dVisible('D3'), inputs: [{ id: 'd3_2', kind: 'text', required: false }] },
      { number: 'D3.3', id: 'd3_3', label: 'Koji su prodajni kanali, teritorija i tipični kupci?', status: 'USLOVNO', typeHint: 'kratak tekst', visible: dVisible('D3'), inputs: [{ id: 'd3_3', kind: 'text', required: false }] },
      { number: 'D3.4', id: 'd3_4', label: 'Da li ima skladište, prodajno osoblje i mogućnost tehničke podrške?', status: 'USLOVNO', typeHint: 'kratak tekst', visible: dVisible('D3'), inputs: [{ id: 'd3_4', kind: 'text', required: false }] },
      { number: 'D3.5', id: 'd3_5', label: 'Koje količine, početni asortiman, rabate, rokove plaćanja i marketinšku podršku očekuje?', status: 'USLOVNO', typeHint: 'kratak tekst', visible: dVisible('D3'), inputs: [{ id: 'd3_5', kind: 'textarea', required: false }] },
    ],
  },
  {
    id: 'E',
    title: 'E. KONKURENCIJA I KOMERCIJALNI USLOVI',
    shortTitle: 'Konkurencija',
    intro: 'Obavezno je evidentirati šta je poznato; ako podaci nisu dostupni, to jasno označiti.',
    questions: [
      {
        number: '27', id: 'q27', label: 'Koji konkurentski proizvođači/proizvodi su pomenuti?', status: 'OBAVEZNO', typeHint: 'kratak tekst',
        help: 'Naziv brenda/proizvoda i primena, ako su poznati.',
        inputs: [{ id: 'q27', kind: 'text', required: true }],
      },
      {
        number: '28', id: 'q28', label: 'Koje informacije o konkurenciji imamo?', status: 'OBAVEZNO', typeHint: 'više izbora',
        inputs: [
          { id: 'q28', kind: 'multi', options: O.COMPETITION_INFO, required: true, layout: 'chips', exclusive: ['Ništa konkretno nije saznato'] },
          { id: 'q28_note', kind: 'text', required: false, label: 'Dopuna (opciono)' },
        ],
      },
      {
        number: '29', id: 'q29', label: 'Šta je glavni kriterijum kupca pri izboru?', status: 'OBAVEZNO', typeHint: 'više izbora',
        inputs: [
          { id: 'q29', kind: 'multi', options: O.SELECTION_CRITERIA, required: true, layout: 'chips' },
          { id: 'q29_note', kind: 'text', required: false, label: 'Dopuna (opciono)' },
        ],
      },
      {
        number: '30', id: 'q30', label: 'Šta je potrebno da bismo bili izabrani umesto postojećeg dobavljača?', status: 'OBAVEZNO', typeHint: 'kratak tekst',
        help: 'Navedite konkretan uslov ili prepreku: cena, uzorak, dokumentacija, test, odobrenje, rok, uslovi plaćanja itd.',
        inputs: [{ id: 'q30', kind: 'textarea', required: true }],
      },
      {
        number: '31', id: 'q31', label: 'Da li je kupac dostavio ili obećao dokumentaciju / podatke konkurencije?', status: 'OBAVEZNO', typeHint: 'da/ne/nije primenljivo',
        help: 'Navesti šta tačno, ko dostavlja i do kog datuma. Ne tražiti niti koristiti poverljive podatke bez ovlašćenja.',
        inputs: [
          { id: 'q31', kind: 'single', options: O.COMPETITOR_DOCS, required: true, layout: 'chips' },
          { id: 'q31_note', kind: 'text', required: (a) => ['Dostavio', 'Obećao da dostavi'].includes(str(a, 'q31')), visible: (a) => ['Dostavio', 'Obećao da dostavi'].includes(str(a, 'q31')), label: 'Šta tačno, ko dostavlja i do kog datuma' },
        ],
      },
    ],
  },
  {
    id: 'F',
    title: 'F. ZAKLJUČAK I DOGOVOR',
    shortTitle: 'Zaključak i dogovor',
    intro: 'Obavezno za svaki obilazak. Ovo je najvažniji deo za kontrolora.',
    questions: [
      {
        number: '32', id: 'q32', label: 'Glavni rezultat sastanka', status: 'OBAVEZNO', typeHint: 'jedan izbor',
        inputs: [{ id: 'q32', kind: 'single', options: O.MEETING_RESULTS, required: true, layout: 'radio' }],
      },
      {
        number: '33', id: 'q33', label: 'Zaključak komercijaliste – šta smo saznali i kakav je potencijal?', status: 'OBAVEZNO', typeHint: 'kratak tekst',
        help: 'Do 3–5 rečenica. Razdvojiti činjenice od procene. Navesti zašto je kupac važan ili zašto trenutno nema potencijala.',
        inputs: [{ id: 'q33', kind: 'textarea', required: true }],
      },
      {
        number: '34', id: 'q34', label: 'Šta je tačno dogovoreno sa kupcem?', status: 'OBAVEZNO', typeHint: 'kratak tekst',
        help: 'Navesti ko će šta uraditi i do kada. Ako ništa nije dogovoreno, napisati to i objasniti zašto.',
        inputs: [{ id: 'q34', kind: 'textarea', required: true }],
      },
      {
        number: '35', id: 'q35', label: 'Sledeći kontakt – datum i cilj', status: 'OBAVEZNO', typeHint: 'datum + kratak tekst',
        help: 'Uneti konkretan datum i šta treba postići: ponuda, odgovor, sastanak, specifikacija, odluka ili provera realizacije. Nakon slanja automatski se kreira obaveza.',
        inputs: [
          { id: 'q35_date', kind: 'date', required: true, label: 'Datum', width: 'third' },
          { id: 'q35_goal', kind: 'text', required: true, label: 'Cilj sledećeg kontakta' },
        ],
      },
      {
        number: '36', id: 'q36', label: 'Da li je potrebna podrška druge službe ili rukovodioca?', status: 'OBAVEZNO', typeHint: 'više izbora',
        help: 'Ako je podrška potrebna, opisati tačno šta se traži i do kada.',
        source: 'Excel: „…podrška druge službe ili direktora prodaje?“',
        inputs: [
          { id: 'q36', kind: 'multi', options: O.SUPPORT_NEEDED, required: true, layout: 'chips', exclusive: ['Nije potrebna'] },
          { id: 'q36_note', kind: 'text', required: supportRequested, visible: supportRequested, label: 'Šta se tačno traži i do kada' },
        ],
      },
    ],
  },
  {
    id: 'G',
    title: 'G. PROCENA KUPCA I PRILOZI',
    shortTitle: 'Procena i prilozi',
    intro: 'Procena dugoročnog potencijala kupca i relevantni prilozi.',
    questions: [
      {
        number: '37', id: 'q37', label: 'Ukupan potencijal kupca', status: 'OBAVEZNO', typeHint: 'jedan izbor',
        help: 'Procena dugoročnog potencijala kupca, ne samo vrednosti jednog projekta.',
        inputs: [{ id: 'q37', kind: 'single', options: O.POTENTIALS, required: true, layout: 'chips' }],
      },
      {
        number: '38', id: 'q38', label: 'Obrazloženje procene potencijala', status: 'OBAVEZNO', typeHint: 'kratak tekst',
        help: 'Npr. godišnja potrošnja, broj projekata, uticaj na specifikaciju, mogućnost ponavljajuće prodaje ili prepreke.',
        inputs: [{ id: 'q38', kind: 'textarea', required: true }],
      },
      {
        number: '39', id: 'q39', label: 'Prilozi uz izveštaj', status: 'USLOVNO', typeHint: 'upload / link',
        help: 'Dodati samo relevantne i dozvoljene materijale; paziti da se ne dele poverljivi podaci bez ovlašćenja. U demo verziji se beleže samo podaci o prilogu – fajlovi se ne otpremaju.',
        inputs: [{ id: 'q39', kind: 'attachments', options: O.ATTACHMENT_TYPES, required: false }],
      },
    ],
  },
]

export const ALL_QUESTIONS = REPORT_SECTIONS.flatMap((s) => s.questions)
export const NUMBERED_QUESTIONS = ALL_QUESTIONS.filter((q) => /^\d+$/.test(q.number))

export function isSectionVisible(section: SectionDef, a: Answers): boolean {
  return section.visible ? section.visible(a) : true
}
export function isQuestionVisible(q: QuestionDef, a: Answers): boolean {
  return q.visible ? q.visible(a) : true
}
export function isInputVisible(q: QuestionDef, input: InputDef, a: Answers): boolean {
  return isQuestionVisible(q, a) && (input.visible ? input.visible(a) : true)
}
export function isInputRequired(input: InputDef, a: Answers): boolean {
  return typeof input.required === 'function' ? input.required(a) : input.required
}

/** Inputs that are currently visible; hidden answers are dropped on submission. */
export function visibleInputIds(a: Answers): Set<string> {
  const ids = new Set<string>()
  for (const s of REPORT_SECTIONS) {
    if (!isSectionVisible(s, a)) continue
    for (const q of s.questions) for (const i of q.inputs) if (isInputVisible(q, i, a)) ids.add(i.id)
  }
  return ids
}
