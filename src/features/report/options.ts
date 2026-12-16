// Answer options copied verbatim from the Word specification
// (references/Forma_izvestaj_obilaska_komercijalista.docx). See docs/SOURCE_FIELD_MAPPING.md.

export const CUSTOMER_TYPES = [
  'Građevinska firma / izvođač',
  'Čeličara / proizvođač čeličnih konstrukcija',
  'Izvođač AKZ / farbarski pogon',
  'Izvođač PP zaštite',
  'Distributer / trgovina',
  'Projektant / konsultant',
  'Investitor / vlasnik objekta',
  'Drugo',
] as const

export const CONTACT_FUNCTIONS = [
  'Vlasnik / direktor',
  'Nabavka',
  'Tehnolog / inženjer',
  'Rukovodilac proizvodnje',
  'Rukovodilac gradilišta / projekta',
  'Projektant / nadzor',
  'Komercijala / prodaja',
  'Drugo',
] as const

export const DECISION_ROLES = [
  'Donosi / odobrava odluku',
  'Tehnički utiče na izbor',
  'Sprovodi nabavku',
  'Krajnji korisnik / izvođač',
  'Posrednik / preporučilac',
  'Uloga nije utvrđena',
] as const

export const VISIT_PURPOSES = [
  'Prvi kontakt / upoznavanje',
  'Predstavljanje firme ili proizvoda',
  'Utvrđivanje potreba',
  'Konkretan projekat / specifikacija',
  'Ponuda i komercijalni uslovi',
  'Pregovori / zaključenje posla',
  'Praćenje ponude ili prethodnog dogovora',
  'Probna primena / tehnička podrška',
  'Reklamacija / problem',
  'Razvoj distributerske saradnje',
  'Drugo',
] as const

export const MEETING_TOPICS = [
  'Antikorozivni premazi za čelik',
  'Protivpožarni premazi / malteri / prodori',
  'Cene i komercijalni uslovi',
  'Tehnička specifikacija / dokumentacija',
  'Probna primena',
  'Konkurencija / postojeći dobavljač',
  'Reklamacija / tehnički problem',
  'Distributerska saradnja',
  'Drugo',
] as const

export const CUSTOMER_REACTIONS = [
  'Zatražio ponudu',
  'Zatražio tehničku dokumentaciju',
  'Zatražio uzorak / probnu primenu',
  'Dogovoren tehnički sastanak',
  'Pokazao interesovanje, bez konkretnog zahteva',
  'Nema trenutnu potrebu',
  'Ostaje pri postojećem dobavljaču',
  'Odbio saradnju',
  'Odluka odložena',
  'Drugo',
] as const

export const PROJECT_EXISTS = ['Da', 'Ne', 'Još nije utvrđeno'] as const

export const PROJECT_STAGES = [
  'Projektovanje / specifikacija',
  'Tender / prikupljanje ponuda',
  'Ugovaranje',
  'Priprema nabavke',
  'Proizvodnja u pogonu',
  'Izvođenje na gradilištu',
  'Završna faza',
  'Redovna / ponavljajuća potrošnja',
  'Drugo / nije poznato',
] as const

export const QUANTITY_UNITS = ['l', 'kg', 't', 'm²', 'kom'] as const
export const QUANTITY_STATUS = ['Potvrđena', 'Okvirna'] as const
export const VALUE_STATUS = ['Procenjeno', 'Nije procenjeno'] as const
export const CURRENCIES = ['RSD', 'EUR'] as const

export const PROBABILITIES = ['<25%', '25–50%', '51–75%', '>75%', 'Nije moguće proceniti'] as const

export const COMPETITION_INFO = [
  'Cena',
  'Tehničke karakteristike',
  'Rok isporuke',
  'Uslovi plaćanja',
  'Garancija',
  'Tehnička podrška',
  'Sertifikati/dokumentacija',
  'Ništa konkretno nije saznato',
] as const

export const SELECTION_CRITERIA = [
  'Cena',
  'Kvalitet / performanse',
  'Tehnička usklađenost / odobrenje projektanta',
  'Rok i dostupnost',
  'Uslovi plaćanja',
  'Podrška i servis',
  'Postojeći odnos / navika',
  'Drugo / nije utvrđeno',
] as const

export const COMPETITOR_DOCS = ['Dostavio', 'Obećao da dostavi', 'Nije dostavio', 'Nije primenljivo'] as const

export const MEETING_RESULTS = [
  'Utvrđene potrebe kupca',
  'Predstavljen proizvod/sistem',
  'Identifikovana konkretna poslovna prilika',
  'Zatražena ponuda',
  'Dogovorena probna primena',
  'Dogovoren tehnički sastanak',
  'Postignut komercijalni dogovor / porudžbina',
  'Rešen problem / reklamacija',
  'Dogovoren naredni kontakt bez konkretnog pomaka',
  'Nije ostvaren napredak',
] as const

export const SUPPORT_NEEDED = [
  'Nije potrebna',
  'Direktor / rukovodilac prodaje',
  'Tehnička služba',
  'Nabavka / logistika',
  'Finansije',
  'Marketing / dokumentacija',
  'Drugo',
] as const

export const POTENTIALS = ['A – strateški / visok', 'B – srednji', 'C – nizak', 'D – još nije procenjen'] as const

export const ATTACHMENT_TYPES = [
  'Fotografije (uz dozvolu)',
  'Specifikacija / predmer',
  'Zahtev za ponudom',
  'Tehnički list / crtež',
  'Zapisnik / druga dokumentacija',
] as const

export type DSubsection = 'D1' | 'D2' | 'D3'

/** Provisional mapping (decision P4 in docs/SOURCE_FIELD_MAPPING.md). */
export const CUSTOMER_TYPE_TO_D: Record<string, DSubsection | null> = {
  'Čeličara / proizvođač čeličnih konstrukcija': 'D1',
  'Izvođač AKZ / farbarski pogon': 'D1',
  'Građevinska firma / izvođač': 'D2',
  'Investitor / vlasnik objekta': 'D2',
  'Distributer / trgovina': 'D3',
  'Izvođač PP zaštite': null,
  'Projektant / konsultant': null,
  Drugo: null,
}

export const D_TITLES: Record<DSubsection, string> = {
  D1: 'D1. Čeličara / proizvođač čeličnih konstrukcija / AKZ pogon',
  D2: 'D2. Građevinska firma / izvođač / investitor',
  D3: 'D3. Distributer / trgovina',
}

export const POTENTIAL_SHORT: Record<string, string> = {
  'A – strateški / visok': 'A',
  'B – srednji': 'B',
  'C – nizak': 'C',
  'D – još nije procenjen': 'D',
}
