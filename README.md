# Tamizh Thedal (தமிழ் தேடல்)

**கிரியேட்டிவ் கூடம் முன்னெடுப்பு · An initiative by Creative Koodam**

An open-source Tamil linguistic corpus, concordance search engine, classical grammar laboratory, and paleographic script evolution explorer.

- **Live Web App:** [https://tamizh-thedal.pages.dev](https://tamizh-thedal.pages.dev)
- **Sollagam (சொல்லகம் · Corpus & Concordance):** [https://tamizh-thedal.pages.dev/corpus/](https://tamizh-thedal.pages.dev/corpus/) — 65 classical Tamil texts (754,545 words), multi-book concordance filtering, proximity search, and full-text pagination.
- **Noorpa (நூற்பா · Classical Grammar Lab):** [https://tamizh-thedal.pages.dev/grammar/](https://tamizh-thedal.pages.dev/grammar/) — 2,009 sutras across *Tolkappiyam* and *Nannool* with 8 interactive kinetic labs.
- **Ancient Scripts (எழுத்து · Paleography Explorer):** [https://tamizh-thedal.pages.dev/scripts/](https://tamizh-thedal.pages.dev/scripts/) — Epigraphy inscriptions, Tamil-Brahmi matrix, transliterator, quiz, and 6-stage Bezier stroke-morph evolution (*Tamili → Vatteluttu → Pallava-Grantha → Modern Tamil*).

## Project Structure
- **web/**: Public static frontend (`web/public/`) for **Sollagam**, **Noorpa**, and **Ancient Scripts**.
- **functions/**: Cloudflare Pages Functions (`functions/api/[[path]].js`) powering `/api/meta`, `/api/words`, `/api/concordance`, `/api/proximity`, and `/api/book` over edge-cached JSON shards.
- **local_admin/**: Corpus indexing, morphological auto-tagging (`auto_tag.py`), and grammar normalization pipelines (`build_grammar.py`, `normalize_grammar.py`).
- **books_unicode/**: Cleaned Unicode classical Sangam Tamil literary texts (*Ettuthogai* anthology and related works).

## Quick Start (Local Development)
1. Build the SQLite corpus database from the Unicode texts:
   `cd local_admin && python3 index_corpus.py`
2. Start the local web server:
   `cd ../web && python3 dev_server.py`
3. Open `http://localhost:8888` in your browser.

## License & Citation
Released under the MIT License for free public, academic, and open-source use by **Creative Koodam (Sathish K)**. See `CITATION.cff` for academic citation metadata.
