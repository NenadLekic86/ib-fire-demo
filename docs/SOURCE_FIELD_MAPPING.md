# Source Field Mapping — IB-FIRE Interactive Client Preview

This document maps every question in the two original client documents to the prototype
report schema (`src/features/report/schema.ts`). The original Serbian wording is preserved.

## Sources analysed

| Source | Role | How it was read |
|---|---|---|
| `references/Forma_izvestaj_obilaska_komercijalista.docx` | **Primary business specification** | python-docx: every paragraph (with style), list item, header/footer; checked XML for text boxes, content controls, comments and tracked changes (none present). |
| `references/Izveštaj sastanka.xlsx` | Supplementary requirements / visual guidance | openpyxl: both worksheets (`CRM OBRAZAC`, `DODATNA PITANJA`), all cells incl. hidden column `AA` and helper lists in `AA:AL`, every data-validation rule, merged ranges, fills, number formats; raw `sharedStrings.xml` and row XML inspected for removed values. |

The original documents are **not** part of the repository (`/references/` is git-ignored) and are
never copied into `public/` or the production build.

## Document intent (Word, verbatim)

> Cilj forme: da osoba koja nije prisustvovala sastanku može jasno da utvrdi ko je posećen, šta je
> kupcu potrebno, koja poslovna prilika postoji, šta je dogovoreno i ko preuzima sledeći korak.

Subtitle: *Komercijalna forma | Industrijski premazi, antikorozivna i protivpožarna zaštita*.
Excel title: *INTERNACIONAL / IZVEŠTAJ O OBILASKU KUPCA*.

## Legend

- **Obavezno** = `OBAVEZNO` in Word → required in the prototype.
- **Uslovno** = `USLOVNO` in Word → shown/required only under the stated condition.
- Field types reproduce Word's `[STATUS | tip]` annotation.
- "Excel" column: the Excel label and the Excel dropdown (helper column) where it exists.

---

## A. PODACI O POSETI — *Obavezno za svaki obilazak*

| # | Original question (Word) | Type (Word) | Required | Answer options (Word) | Instruction (Word) | Excel differences |
|---|---|---|---|---|---|---|
| 1 | Datum i vreme posete | datum/vreme | Da | — | — | `G8` formatted `dd.mm.yyyy` (date only). |
| 2 | Komercijalista | izbor iz baze | Da | Employee master data | — | Same label. |
| 3 | Firma / kupac | izbor iz baze ili unos novog kupca | Da | Customer master data + "novi kupac" | — | Same label. |
| 4 | Lokacija sastanka ili objekta | kratak tekst | Da | — | Grad i, kada je važno, adresa ili naziv gradilišta/pogona. | Same label. |
| 5 | Tip kupca | jedan izbor | Da | Građevinska firma / izvođač • Čeličara / proizvođač čeličnih konstrukcija • Izvođač AKZ / farbarski pogon • Izvođač PP zaštite • Distributer / trgovina • Projektant / konsultant • Investitor / vlasnik objekta • Drugo | — | Dropdown `AA1:AA6` (hidden column) contains only 5 values: Građevinska firma / izvođač, Čeličara…, Izvođač AKZ…, *(empty)*, Investitor / vlasnik objekta, Drugo. **Missing:** Izvođač PP zaštite, Distributer / trgovina, Projektant / konsultant. |
| 6 | Sagovornik – ime i prezime | kratak tekst | Da | — | Ako nije poznato, upisati „nije identifikovano“ i navesti razlog u napomeni. | Excel label: **„Sagovornik – ime, prezime i kontakt“** → adds contact details. |
| 7 | Funkcija sagovornika | jedan izbor + dopuna | Da | Vlasnik / direktor • Nabavka • Tehnolog / inženjer • Rukovodilac proizvodnje • Rukovodilac gradilišta / projekta • Projektant / nadzor • Komercijala / prodaja • Drugo | — | Dropdown `AB1:AB6`: Vlasnik / direktor, Nabavka, Tehnolog / inženjer, *(empty)*, Komercijala / prodaja, Drugo. **Missing:** Rukovodilac proizvodnje, Rukovodilac gradilišta / projekta, Projektant / nadzor. |
| 8 | Uloga sagovornika u odluci | jedan izbor | Da | Donosi / odobrava odluku • Tehnički utiče na izbor • Sprovodi nabavku • Krajnji korisnik / izvođač • Posrednik / preporučilac • Uloga nije utvrđena | — | Dropdown `AC1:AC4`: first 3 values + *(empty)*. **Missing:** Krajnji korisnik / izvođač, Posrednik / preporučilac, Uloga nije utvrđena. |
| 9 | Primarna svrha posete | jedan izbor | Da | Prvi kontakt / upoznavanje • Predstavljanje firme ili proizvoda • Utvrđivanje potreba • Konkretan projekat / specifikacija • Ponuda i komercijalni uslovi • Pregovori / zaključenje posla • Praćenje ponude ili prethodnog dogovora • Probna primena / tehnička podrška • Reklamacija / problem • Razvoj distributerske saradnje • Drugo | — | Dropdown `AD1:AD9`. **Missing:** Konkretan projekat / specifikacija, Ponuda i komercijalni uslovi, Pregovori / zaključenje posla. |

Supplementary (Excel Q6): **Telefon sagovornika**, **E-mail sagovornika** — optional, prototype only.
Supplementary (Word Q7 "jedan izbor + dopuna"): **Dopuna (funkcija)** — optional free text.

## B. SADRŽAJ SASTANKA I POTREBE KUPCA — *Obavezno za svaki obilazak*

Section instruction (Word): *Odgovori treba da budu konkretni; izbegavati samo „predstavljeni proizvodi“ ili „kupac zainteresovan“.*
Excel section title: *TEMA I SADRŽAJ SASTANKA*.

| # | Original question | Type | Required | Answer options (Word) | Instruction (Word) | Excel differences |
|---|---|---|---|---|---|---|
| 10 | Glavna tema sastanka | više izbora | Da | Antikorozivni premazi za čelik • Protivpožarni premazi / malteri / prodori • Cene i komercijalni uslovi • Tehnička specifikacija / dokumentacija • Probna primena • Konkurencija / postojeći dobavljač • Reklamacija / tehnički problem • Distributerska saradnja • Drugo | — | Inline validation on `G28:M28` (single-select in Excel): Antikorozivni premazi za čelik, Protivpožarni premazi/malteri/prodori, Cene i komercijalni uslovi, Tehnička specifikacija/dokumentacija, Probna primena, Konkurencija/dobavljač, **Tehnička podrška** *(not in Word)*, Distributerska saradnja, drugo. **Missing:** Reklamacija / tehnički problem. Unused helper list `AE1:AE9` contains a third variant incl. **„Protivpožarni premazi / malteri / obloge“** and **„Epoksidni / poliuretanski sistemi“**. |
| 11 | Šta je kupcu trenutno potrebno? | kratak tekst | Da | — | Navedite primenu, proizvod/sistem ili problem koji kupac želi da reši. Ako potreba nije utvrđena, napišite šta treba proveriti. | Same. |
| 12 | Šta kupac trenutno koristi i od koga nabavlja? | kratak tekst | Da | — | Navesti poznate proizvođače, proizvode ili dobavljače. Ako kupac nije otkrio podatke, upisati „nije poznato / nije otkriveno“. | Same. |
| 13 | Koji problem, zahtev ili razlog za promenu je kupac naveo? | kratak tekst | Da | — | Zabeležiti izjavu kupca što vernije: cena, kvalitet, rok isporuke, tehnička podrška, dokumentacija, dostupnost ili drugo. Ako problema nema, navesti. | Same. |
| 14 | Koji naši proizvodi/sistemi su predstavljeni ili razmatrani? | kratak tekst | Da | — | Navesti tačan naziv proizvoda ili grupu proizvoda i za koju primenu je razmatran. Ako ništa nije predstavljeno, upisati razlog. | Same. |
| 15 | Reakcija / odgovor kupca | jedan izbor + dopuna | Da | Zatražio ponudu • Zatražio tehničku dokumentaciju • Zatražio uzorak / probnu primenu • Dogovoren tehnički sastanak • Pokazao interesovanje, bez konkretnog zahteva • Nema trenutnu potrebu • Ostaje pri postojećem dobavljaču • Odbio saradnju • Odluka odložena • Drugo | U dopuni navesti šta je kupac tačno tražio ili zbog čega nije zainteresovan. | Dropdown `AF1:AF8`. **Missing:** Dogovoren tehnički sastanak, Pokazao interesovanje…, Nema trenutnu potrebu. |
| 16 | Najvažnije informacije sa sastanka | duži tekst | Da | — | Sažmite razgovor u 3–6 rečenica: šta je kupac rekao, šta smo mi ponudili, koje činjenice su utvrđene i šta ostaje nepoznato. Odvojiti činjenice od lične procene. | Same. |

Supplementary: **Dopuna (reakcija kupca)** — the "+ dopuna" part of Q15 (optional text).

## C. KONKRETNA POSLOVNA PRILIKA / PROJEKAT — *Uslovno*

Section instruction (Word): *Uslovno: popuniti kada postoji imenovani projekat, planirana nabavka ili prepoznatljiva potreba. Ako prilike nema, označiti „Ne“ i preći na celinu F.*
Excel section title: *PROJEKAT I POSLOVNA PRILIKA*.

| # | Original question | Type | Required in prototype | Answer options (Word) | Instruction (Word) | Excel differences |
|---|---|---|---|---|---|---|
| 17 | Da li postoji konkretan projekat ili planirana nabavka? | da/ne/neutvrđeno | Da (gate question) | Da • Ne • Još nije utvrđeno | — | Dropdown `AG1:AG3` identical. |
| 18 | Naziv projekta, investitor i lokacija | kratak tekst | If Q17 = Da | — | Uneti sve poznate podatke; nepoznato ostaviti prazno ili označiti „nije poznato“. | Same. |
| 19 | Faza projekta | jedan izbor | If Q17 = Da | Projektovanje / specifikacija • Tender / prikupljanje ponuda • Ugovaranje • Priprema nabavke • Proizvodnja u pogonu • Izvođenje na gradilištu • Završna faza • Redovna / ponavljajuća potrošnja • Drugo / nije poznato | — | Dropdown `AH1:AH7`. **Missing:** Priprema nabavke, Proizvodnja u pogonu, Izvođenje na gradilištu. |
| 20 | Traženi proizvod, sistem i namena | kratak tekst | If Q17 = Da | — | Npr. epoksidni osnovni + PU završni premaz; intumescentni premaz za čelične profile; protivpožarni malter za AB/čeličnu konstrukciju. | Same. |
| 21 | Procena količine / površine | broj + jedinica | Optional | Units: l, kg, t, m², kom + potvrđena/okvirna | Uneti samo ako postoji osnov za procenu: l, kg, t, m² ili kom. Označiti da li je količina potvrđena ili okvirna. | Excel label: **„Procena količine / kg čelika /m2“** (steel-weight terminology; yellow input fill `FFF3D8`). |
| 22 | Poznati tehnički zahtevi | kratak tekst | Optional | — | Uneti samo ono što je kupac/projektant dostavio … Nepoznato nije potrebno nagađati. | Same. |
| 23 | Ko utiče na specifikaciju i ko odobrava izbor? | kratak tekst | Optional | — | Imena/funkcije investitora, projektanta, nadzora, izvođača, tehnologa i nabavke, ako su poznati. | Same. |
| 24 | Očekivani termin nabavke / primene | datum ili period | Optional | — | — | Same. |
| 25 | Procena vrednosti prilike i valuta | broj + valuta | Optional (status required if Q17 = Da) | Currency: RSD / EUR; "nije procenjeno" | Navesti osnov procene. Ako vrednost nije poznata, označiti „nije procenjeno“; ne izmišljati iznos. | Same label; yellow input fill. |
| 26 | Verovatnoća realizacije | jedan izbor | If Q17 = Da | <25% • 25–50% • 51–75% • >75% • Nije moguće proceniti | Procena komercijaliste, ne potvrđena činjenica. Kratko obrazložiti. | Dropdown `AI1:AI3`. **Missing:** >75%, Nije moguće proceniti. |

Prototype sub-fields (needed to avoid inventing numbers): Q21 → `količina`, `jedinica`, `status procene (potvrđena/okvirna)`;
Q25 → `status (procenjeno / nije procenjeno)`, `iznos`, `valuta`, `osnov procene`; Q26 → `obrazloženje`.
Plus: **Povezivanje sa postojećom poslovnom prilikom** (prototype-only, prevents duplicate opportunities).

## D. PITANJA PREMA TIPU KUPCA — *Uslovno*

Section instruction (Word): *Uslovno: popuniti samo relevantan pododeljak. Nije potrebno odgovoriti na sva tri.*
Word marks none of the D questions `OBAVEZNO`; the prototype treats them as **optional** (see decision P4).

| ID | D1. Čeličara / proizvođač čeličnih konstrukcija / AKZ pogon (Word) | Excel `DODATNA PITANJA` (ČELIČAR / PROIZVOĐAČI KONSTRUKCIJA) |
|---|---|---|
| D1.1 | Koje vrste konstrukcija/proizvoda obrađuje i za koje namene? | Koje konstrukcije i proizvode izrađuje kupac? |
| D1.2 | Da li ima sopstveni pogon za pripremu i farbanje? Koja oprema i način nanošenja se koriste, ako su poznati? | Da li ima sopstveni pogon za pripremu i farbanje i koju opremu koristi? |
| D1.3 | Koju pripremu površine i postojeći sistem premaza koristi? | Koju pripremu podloge i postojeći sistem premaza koristi? |
| D1.4 | Kolika je približna mesečna/godišnja potrošnja ili površina koja se štiti? | Kolika je približna mesečna/godišnja potrošnja ? *(without "površina")* |
| D1.5 | Koji su najvažniji zahtevi: brzina sušenja, broj slojeva, debljina, otpornost, izgled, sertifikati ili cena? | **Not present in Excel** |
| D1.6 | Da li postoji potreba za PP zaštitom čelika na njihovim projektima? | Da li postoji potreba za protivpožarnom zaštitom čelika? |

| ID | D2. Građevinska firma / izvođač / investitor (Word) | Excel (GRAĐEVINSKE FIRME / IZVOĐAČI) |
|---|---|---|
| D2.1 | Koji su aktuelni i naredni objekti na kojima može postojati potreba za našim proizvodima? | Koji su aktuelni i budući projekti? |
| D2.2 | Ko je investitor, projektant, izvođač specijalističkih radova i nadzor, ako su poznati? | Ko su investitor, projektant, izvođač i nadzor? |
| D2.3 | Da li je proizvod/sistem već definisan projektom ili postoji mogućnost predlaganja alternative? | Da li je sistem već definisan projektom? |
| D2.4 | Ko odobrava tehničko rešenje, a ko naručuje i plaća materijal? | Ko odobrava tehničko rešenje i ko kupuje materijal? |
| D2.5 | Koji su rokovi nabavke i izvođenja i da li postoji potreba za tehničkom podrškom na objektu? | Koji su rokovi nabavke i izvođenja? |

| ID | D3. Distributer / trgovina (Word) | Excel (DISTRIBUTERI) |
|---|---|---|
| D3.1 | Koje brendove i kategorije proizvoda trenutno zastupa/prodaje? | Koje brendove i kategorije već zastupaju? |
| D3.2 | Koje kategorije ili proizvodi nedostaju u asortimanu? | Koji proizvodi nedostaju u asortimanu? |
| D3.3 | Koji su prodajni kanali, teritorija i tipični kupci? | Koja je teritorija, prodajni kanal i tip kupaca? |
| D3.4 | Da li ima skladište, prodajno osoblje i mogućnost tehničke podrške? | Da li imaju skladište i tehničku podršku? |
| D3.5 | Koje količine, početni asortiman, rabate, rokove plaćanja i marketinšku podršku očekuje? | Koje količine, rabate i rokove plaćanja očekuju? |

The prototype uses the fuller **Word** wording for all D questions.

**Customer type → subsection** (prototype mapping, see P3):

| Tip kupca (Q5) | Subsection |
|---|---|
| Čeličara / proizvođač čeličnih konstrukcija | D1 |
| Izvođač AKZ / farbarski pogon | D1 |
| Građevinska firma / izvođač | D2 |
| Investitor / vlasnik objekta | D2 |
| Distributer / trgovina | D3 |
| Izvođač PP zaštite, Projektant / konsultant, Drugo | none by default — the user may optionally pick D1/D2/D3 |

## E. KONKURENCIJA I KOMERCIJALNI USLOVI — *Obavezno*

Section instruction (Word): *Obavezno je evidentirati šta je poznato; ako podaci nisu dostupni, to jasno označiti.*
Excel section title: *KONKURENCIJA I USLOVI*.

| # | Original question | Type | Required | Answer options (Word) | Instruction (Word) | Excel differences |
|---|---|---|---|---|---|---|
| 27 | Koji konkurentski proizvođači/proizvodi su pomenuti? | kratak tekst | Da | — | Naziv brenda/proizvoda i primena, ako su poznati. | Same. |
| 28 | Koje informacije o konkurenciji imamo? | više izbora | Da | Cena • Tehničke karakteristike • Rok isporuke • Uslovi plaćanja • Garancija • Tehnička podrška • Sertifikati/dokumentacija • Ništa konkretno nije saznato | — | Free-text area in Excel (no list). |
| 29 | Šta je glavni kriterijum kupca pri izboru? | više izbora | Da | Cena • Kvalitet / performanse • Tehnička usklađenost / odobrenje projektanta • Rok i dostupnost • Uslovi plaćanja • Podrška i servis • Postojeći odnos / navika • Drugo / nije utvrđeno | — | Free-text area in Excel (no list). |
| 30 | Šta je potrebno da bismo bili izabrani umesto postojećeg dobavljača? | kratak tekst | Da | — | Navedite konkretan uslov ili prepreku: cena, uzorak, dokumentacija, test, odobrenje, rok, uslovi plaćanja itd. | Same. |
| 31 | Da li je kupac dostavio ili obećao dokumentaciju / podatke konkurencije? | da/ne/nije primenljivo | Da | Dostavio • Obećao da dostavi • Nije dostavio • Nije primenljivo | Navesti šta tačno, ko dostavlja i do kog datuma. Ne tražiti niti koristiti poverljive podatke bez ovlašćenja. | Dropdown `AJ1:AJ3`. **Missing:** Nije primenljivo. |

Supplementary: **Dopuna (Q28/Q29 explanation)** and **Šta, ko i do kada (Q31)** — optional text.

## F. ZAKLJUČAK I DOGOVOR — *Obavezno*

Section instruction (Word): *Obavezno za svaki obilazak. Ovo je najvažniji deo za kontrolora.*

| # | Original question | Type | Required | Answer options (Word) | Instruction (Word) | Excel differences |
|---|---|---|---|---|---|---|
| 32 | Glavni rezultat sastanka | jedan izbor | Da | Utvrđene potrebe kupca • Predstavljen proizvod/sistem • Identifikovana konkretna poslovna prilika • Zatražena ponuda • Dogovorena probna primena • Dogovoren tehnički sastanak • Postignut komercijalni dogovor / porudžbina • Rešen problem / reklamacija • Dogovoren naredni kontakt bez konkretnog pomaka • Nije ostvaren napredak | — | Dropdown `AK1:AK8`. **Missing:** Zatražena ponuda, Dogovorena probna primena, Dogovoren tehnički sastanak. |
| 33 | Zaključak komercijaliste – šta smo saznali i kakav je potencijal? | kratak tekst | Da | — | Do 3–5 rečenica. Razdvojiti činjenice od procene. Navesti zašto je kupac važan ili zašto trenutno nema potencijala. | Same. |
| 34 | Šta je tačno dogovoreno sa kupcem? | kratak tekst | Da | — | Navesti ko će šta uraditi i do kada. Ako ništa nije dogovoreno, napisati to i objasniti zašto. | Same. |
| 35 | Sledeći kontakt – datum i cilj | datum + kratak tekst | Da | — | Uneti konkretan datum i šta treba postići: ponuda, odgovor, sastanak, specifikacija, odluka ili provera realizacije. | Same. |
| 36 | Da li je potrebna podrška druge službe ili rukovodioca? | više izbora | Da | Nije potrebna • Direktor / rukovodilac prodaje • Tehnička služba • Nabavka / logistika • Finansije • Marketing / dokumentacija • Drugo | Ako je podrška potrebna, opisati tačno šta se traži i do kada. | Excel label: **„…podrška druge službe ili direktora prodaje?“** (an older Excel string used "rukovodioca"). Free text in Excel. |

Prototype: Q35 is split into `datum` + `cilj`; Q36 has a support description required whenever any option other than "Nije potrebna" is chosen. "Nije potrebna" is mutually exclusive with the other options.

## G. PROCENA KUPCA I PRILOZI

Excel section title: *POTENCIJAL I PRILOZI*.

| # | Original question | Type | Required | Answer options (Word) | Instruction (Word) | Excel differences |
|---|---|---|---|---|---|---|
| 37 | Ukupan potencijal kupca | jedan izbor | Da | A – strateški / visok • B – srednji • C – nizak • D – još nije procenjen | Procena dugoročnog potencijala kupca, ne samo vrednosti jednog projekta. | Dropdown `AL1:AL3`. **Missing:** D – još nije procenjen. |
| 38 | Obrazloženje procene potencijala | kratak tekst | Da | — | Npr. godišnja potrošnja, broj projekata, uticaj na specifikaciju, mogućnost ponavljajuće prodaje ili prepreke. | Same. |
| 39 | Prilozi uz izveštaj | upload / link | Uslovno (optional) | Fotografije (uz dozvolu) • Specifikacija / predmer • Zahtev za ponudom • Tehnički list / crtež • Zapisnik / druga dokumentacija | Dodati samo relevantne i dozvoljene materijale; paziti da se ne dele poverljivi podaci bez ovlašćenja. | Same label. |

Prototype: attachments are **metadata only** (type, file name, note). No file is uploaded anywhere.

---

## Summary of differences found during inspection

1. **Excel dropdown lists are incomplete.** Every helper list in `AA:AL` has an empty row 4 (the row XML
   contains only styled empty cells) and many lists stop early. Values present only in Word: see the
   "Missing" notes for Q5, Q7, Q8, Q9, Q15, Q19, Q26, Q31, Q32, Q37.
2. **Contact person** — Excel Q6 "ime, prezime i kontakt" vs Word Q6 "ime i prezime".
3. **Customer type options** — Excel lacks Izvođač PP zaštite, Distributer / trgovina, Projektant / konsultant.
4. **Meeting topic options (Q10)** — three variants: Word list; Excel inline validation (adds *Tehnička podrška*, lacks *Reklamacija / tehnički problem*, shorter wording); unused Excel list `AE` (adds *Protivpožarni premazi / malteri / obloge*, *Epoksidni / poliuretanski sistemi*). Excel allows a single choice; Word specifies multiple choice.
5. **Project stage options (Q19)** — Excel lacks Priprema nabavke, Proizvodnja u pogonu, Izvođenje na gradilištu.
6. **Quantity / surface terminology (Q21)** — Word "Procena količine / površine" with units l, kg, t, m², kom; Excel "Procena količine / kg čelika /m2".
7. **Steel manufacturer questions (D1)** — Word has 6; Excel has 5 (no question on drying speed / coats / thickness / resistance / appearance / certificates / price). Excel D1.4 omits "površina koja se štiti". Excel D2/D3 wording is shorter and omits several Word details.
8. **Customer potential (Q37)** — Excel lacks "D – još nije procenjen".
9. **Commercial outcomes (Q32)** — Excel lacks Zatražena ponuda, Dogovorena probna primena, Dogovoren tehnički sastanak.
10. **Supporting instructions** — present only in Word ("Uputstvo" texts). Excel has none (an older
    version of the workbook marked questions with "● OBAVEZNO" / "○ USLOVNO", still visible in
    `sharedStrings.xml`; this matches the Word required status).
11. **Q36 wording** — Excel "direktora prodaje" vs Word "rukovodioca".
12. **Section headings** — Excel uses shorter section names (TEMA I SADRŽAJ SASTANKA, PROJEKAT I POSLOVNA
    PRILIKA, KONKURENCIJA I USLOVI, POTENCIJAL I PRILOZI) and has no explicit section D (it is a separate sheet).
13. **Q1** — Excel cell is formatted as date only; Word requires date and time.
14. **Visual guidance taken from Excel** — dark navy title band (`#142C4C`), blue section bands (`#235B8E`),
    numbered question labels ("01 …"), pale yellow fill (`#FFF3D8`) for numeric estimate fields (Q21, Q25).
    The prototype's report view reuses these cues.

## Provisional business decisions (require client confirmation)

| ID | Decision |
|---|---|
| P1 | **Word is the baseline** for wording, options and required status. Excel-only values are not added to option lists, except where listed below. |
| P2 | **Q17 = „Ne“**: questions 18–26 are hidden; section D (customer-type questions), section E (competition) and sections F/G remain. This deviates from Word's "preći na celinu F" because Word also describes section E as mandatory. |
| P3 | **Q17 = „Još nije utvrđeno“**: questions 18–26 are shown but optional; no invented estimates are required. **Q17 = „Da“**: Q18, Q19, Q20, Q26 and the Q25 status are required; quantities and value remain optional because Word says to enter them only when a basis exists. |
| P4 | **Section D** questions are optional (Word does not mark them OBAVEZNO). Only the subsection matching the customer type is shown. For Izvođač PP zaštite, Projektant / konsultant and Drugo no subsection is shown by default; the employee may optionally choose one. |
| P5 | **Contact details** (telefon, e-mail) from Excel Q6 are added as optional fields. |
| P6 | **Q10** uses the Word list (multiple choice). Excel-only topics (Tehnička podrška, Epoksidni / poliuretanski sistemi) are not added; "Drugo" + dopuna covers them. |
| P7 | **Q21 units** follow Word (l, kg, t, m², kom); Excel's "kg čelika" is supported by the `kg` unit plus the free-text basis. |
| P8 | **Q35** always creates a follow-up obligation on submission. |
| P9 | **Opportunities**: when Q17 = „Da“ the employee either links an existing open opportunity of that customer or a new one is created; repeated reports on one project link to one opportunity and are never double-counted. Internal opportunity *status* (Otvorena / Dobijena / Izgubljena / Odložena) is a prototype addition, kept separate from the original **Faza projekta**. |
| P10 | **Q36** support description becomes required when support other than "Nije potrebna" is selected; such reports count as "Zahtevi za internu podršku". |
| P11 | **Q1** captures date and time (Word), not only date (Excel). |
| P12 | **Q6** "nije identifikovano" is accepted; the instruction to explain the reason is shown as help text. |
