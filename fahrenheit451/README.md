# Fahrenheit 451 – Begleitmaterial für Lehrkräfte

Unterrichtsmaterial zu Ray Bradburys Roman *Fahrenheit 451* für Sek I und Sek II: 50 Materialien, davon 44 mit eigener Lösung bzw. eigenem Erwartungshorizont.

## Öffnen

- `index.html` im Browser öffnen: Katalog mit Suche, Niveau-Filter, Leseansicht, Druckfunktion und Download jedes Blattes.
- `word/` – alle Blätter als bearbeitbare Word-Dateien, nach Bereichen sortiert.
- `pdf/` – dieselben Blätter als druckfertige PDFs.
- `Fahrenheit451_Gesamtband_Lehrkraft.pdf` – alles in einem Band (Deckblatt, Inhaltsverzeichnis, jedes Arbeitsblatt gefolgt von seiner Lösung).
- `Fahrenheit451_Alle_Arbeitsblaetter_ohne_Loesungen.pdf` – nur die Schülerblätter.
- `Fahrenheit451_Word_alle.zip`, `Fahrenheit451_PDF_alle.zip` – Sammel-Downloads.

## Bereiche

| Ordner | IDs | Inhalt |
|---|---|---|
| 0_Lehrkraft | L01–L06 | Sachanalyse, Inhaltsübersicht, Unterrichtsreihen, Tipps, Tafelbilder, Deutungsansätze |
| 1_Kapitel | K01–K10 | ein Arbeitsblatt pro Leseabschnitt |
| 2_Figuren | F01–F08 | Figurenblätter, Konstellation, Vergleiche |
| 3_Themen_Motive | T01–T08 | Feuer, Symbole, Medien, Zensur, Glück, Erinnerung, Gesellschaft, Natur/Technik |
| 4_Gattung_Sprache_Kontext | S01–S06 | Dystopie, Erzähltechnik, Intertextualität, Autor, Verfilmungen, Englischunterricht |
| 5_Methoden_Projekte | M01–M05 | Lesetagebuch, Buchmenschen-Projekt, Gerichtsverhandlung, Kreatives Schreiben, Debatte |
| 6_Leistungsueberpruefung | P01–P07 | Lesequizze, Klassenarbeit, Oberstufenklausuren, mündliche Prüfung |

## Neu erzeugen

Die Inhalte stehen als Textdateien in `_quelle/inhalt/*.md`. Nach Änderungen dort:

```bash
cd _quelle
node build.js          # Word, PDF, Gesamtband, ZIPs, index.html
node build.js --nopdf  # nur Word und index.html
```

Benötigt: Node.js mit dem Paket `docx`, LibreOffice (`soffice`), `pdfunite` (Poppler) und `zip`.

Seitenangaben zum Roman sind bewusst vermieden, weil sie je nach Ausgabe und Übersetzung abweichen. Zitate aus dem Roman beschränken sich auf wenige Wörter; Sachtexte in den Materialien sind eigens verfasst.
