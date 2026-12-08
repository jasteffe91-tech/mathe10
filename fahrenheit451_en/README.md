# Fahrenheit 451 – Teaching Materials (English)

Materials for teaching Ray Bradbury's novel *Fahrenheit 451* in the original in English lessons, Sek I (Year 10) and Sek II. There are 50 materials; 44 of them have their own answer key or expectation horizon. Every worksheet contains a word bank, useful phrases and EFL tasks with KMK operators (AFB I–III). The answer keys include language criteria, and the tests come with language assessment grids. Mediation tasks are based on German texts written for these materials.

## Opening the materials

- Open `index.html` in a browser. It is a catalogue with search, a level filter, a reader view, printing and a download for every sheet.
- `word/` holds all sheets as editable Word files, sorted by area.
- `pdf/` holds the same sheets as print-ready PDFs.
- `Fahrenheit451_EN_Complete_Teacher_Edition.pdf` is everything in one volume: cover, contents, and each worksheet followed by its key.
- `Fahrenheit451_EN_All_Worksheets.pdf` contains the student sheets only.
- `Fahrenheit451_EN_Word_all.zip` and `Fahrenheit451_EN_PDF_all.zip` are bundle downloads.

## Areas

| Folder | IDs | Content |
|---|---|---|
| 0_Teacher | L01–L06 | background analysis, summary by section, unit plans, tips, board diagrams, interpretations |
| 1_Reading_Sections | K01–K10 | one worksheet per reading section |
| 2_Characters | F01–F08 | character sheets, constellation, comparisons |
| 3_Themes_Motifs | T01–T08 | fire, symbols, media, censorship, happiness, memory, society, nature/technology |
| 4_Genre_Language_Context | S01–S06 | dystopia, narrative technique, intertextuality, author, film adaptations, language toolkit |
| 5_Methods_Projects | M01–M05 | reading log, Book People project, mock trial, creative writing, debate |
| 6_Assessment | P01–P07 | reading quizzes, class test Sek I, two Sek II exams (one with mediation), speaking test |

## Rebuilding

The content is stored as text files in `_quelle/inhalt/*.md`. After changing them, run:

```bash
cd _quelle
node build.js          # Word, PDF, complete edition, ZIPs, index.html
node build.js --nopdf  # Word and index.html only
```

Requirements: Node.js with the `docx` package, LibreOffice (`soffice`), `pdfunite` (Poppler) and `zip`.

The materials give no page references, because page numbers differ between editions. Quotations from the novel are short and were checked word for word against a British edition (spelling “parlour”); American editions may differ slightly in spelling and punctuation. All non-fictional texts and German mediation texts were written specially for these materials.
