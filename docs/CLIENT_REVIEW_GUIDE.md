# Vodič za pregled demo verzije (oko 5 minuta)

**Komercijalni CRM – DEMO VERZIJA.** Svi podaci su izmišljeni. Promene se čuvaju samo u vašem pregledaču
i ne šalju se nikome. U bilo kom trenutku možete vratiti početno stanje: *Podešavanja → Vrati početne demo podatke*.

## Brzi pregled

1. **Kontrolna tabla administratora.** Aplikacija se otvara u *Prikazu administratora*. Pogledajte kartice
   sa pokazateljima (posete, kupci, prilike, obaveze, zahtevi za podršku). Zapamtite broj u kartici
   *Ukupan broj poseta*.
2. **Aktivnost i statistika.** Promenite period ili komercijalistu u filterima, pogledajte grafikone
   i tabelu *Pregled aktivnosti zaposlenih* na dnu strane. Vrednosti u EUR i RSD prikazuju se odvojeno.
3. **Prikaz komercijaliste.** U zaglavlju kliknite *Prikaz komercijaliste* i po želji izaberite drugog
   zaposlenog. Meni i kontrolna tabla se menjaju.
4. **Novi izveštaj.** Kliknite *+ Novi izveštaj*.
5. **Izbor kupca.** U pitanju 3 otvorite pretragu i ukucajte naziv, šifru (npr. `DEMO-1001`) ili grad.
   Posle izbora automatski se popunjavaju lokacija, tip kupca i sagovornik. Opcija *+ Novi kupac*
   kreira zahtev za novog kupca.
6. **Demo podaci.** Kliknite *Popuni demo podacima* – svi odgovori se popunjavaju izmišljenim, ali
   realnim sadržajem i ostaju izmenljivi.
7. **Uslovna pitanja.** Kliknite *Sledeće* do celine C i promenite odgovor na pitanje 17
   (*Da / Ne / Još nije utvrđeno*) – pitanja 18–26 se prikazuju ili skrivaju. U celini D prikazuju se samo
   pitanja koja odgovaraju tipu kupca (D1, D2 ili D3).
8. **Slanje.** Nastavite do koraka *Pregled i slanje*, proverite izveštaj (dugme *Izmeni* vraća na celinu)
   i kliknite *Pošalji izveštaj*.
9. **Generisani izveštaj.** Na ekranu potvrde izaberite *Pregled izveštaja* ili *Preuzmi PDF*.
10. **Nazad na administratora.** U zaglavlju izaberite *Prikaz administratora*.
11. **Provera ažuriranja.** Broj u kartici *Ukupan broj poseta* je veći za 1; izveštaj je na vrhu liste
    *Poslednje posete kupcima*, u *Svi izveštaji*, kod kupca, u *Obavezama* (sledeći kontakt) i u
    *Evidenciji aktivnosti*.

## Šta još možete probati
- *Obaveze* → *Označi kao završeno*.
- *Kupci* (administrator) → odobrite ili odbijte zahtev za novog kupca.
- *Poslovne prilike* → prikaz *Kanban* i promena internog statusa.
- *Izveštaj* → *Ispravka* (razlog ispravke i prethodne vrednosti se čuvaju).
- *Zaposleni* → simulirana deaktivacija i reset lozinke (e-mail se ne šalje).
- Otvorite aplikaciju na mobilnom telefonu i popunite izveštaj.

## Vaši komentari
Kliknite **Predlozi i komentari** u zaglavlju, upišite primedbu i sačuvajte. Na kartici *Sačuvani*
izvezite komentare (JSON ili TXT) i pošaljite fajl timu za razvoj – komentari se **ne šalju automatski**.

## Pitanja za potvrdu klijenta
Pogledajte odeljak *Provisional business decisions* u `docs/SOURCE_FIELD_MAPPING.md` (npr. ponašanje kada
na pitanje 17 odgovorite „Ne“, obaveznost pitanja iz celine D, dodatni kontakt podaci iz Excel obrasca).
