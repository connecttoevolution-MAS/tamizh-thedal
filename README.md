# Tamizh Thedal (தமிழ் தேடல்)

An open-source Tamil linguistic corpus, concordance search engine, and classical literature research platform.

## Project Structure
- **web/**: Public web application featuring **Sollagam** (classical & literary Tamil concordance explorer) and **Noorpa** (interactive Tamil grammar lab).
- **local_admin/**: Corpus indexing, morphological auto-tagging (`auto_tag.py`), and grammar normalization pipelines (`build_grammar.py`, `normalize_grammar.py`).
- **books_unicode/**: Cleaned Unicode classical Sangam Tamil literary texts (*Ettuthogai* anthology and related works).

## Quick Start (Local Development)
1. Build the SQLite corpus database from the Unicode texts:
   cd local_admin && python3 index_corpus.py
2. Start the local web server:
   cd ../web && python3 dev_server.py
3. Open http://localhost:8888 in your browser.

## License
Released under the MIT License for free public, academic, and open-source use.
