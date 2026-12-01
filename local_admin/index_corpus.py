import os, re, glob, sqlite3, unicodedata

CORPUS_DIR = os.path.expanduser("~/Documents/TamilHub/books_unicode")
DB_PATH = os.path.expanduser("~/Documents/TamilHub/local_admin/corpus.db")

BOILERPLATE_MARKERS = (
    "மதுரைத் திட்டம்", "தகுதர", "மின்னூலாக்கம்", "பதிவாளர்கள்",
    "வலையக", "மறுவெளியீடோ", "மறுவெளியீடு", "இம்மின்னுரை", "இம்முகப்பு"
)
SPLIT_MARK_RE = re.compile(r"\s+([\u0BBE-\u0BCD\u0BD7])")
TAMIL_WORD_RE = re.compile(r"[\u0B80-\u0BFF]+")
COMBINING_RE = re.compile(r"[\u0BBE-\u0BCD\u0BD7]")

def base_letter_count(w):
    return len(COMBINING_RE.sub("", w))

DOUBLE_MARK_RE = re.compile(r"[\u0BBE-\u0BCD]{2,}")
GARBAGE_LINE_RE = re.compile(r"[\u1F00-\u1FFF]")

def is_valid_tamil_word(w):
    if not w or COMBINING_RE.match(w[0]) or DOUBLE_MARK_RE.search(w):
        return False
    return base_letter_count(w) >= 2

def build_index():
    conn = sqlite3.connect(DB_PATH)
    cur = conn.cursor()
    cur.executescript("""
        DROP TABLE IF EXISTS occurrences;
        DROP TABLE IF EXISTS word_stats;
        DROP TABLE IF EXISTS books;
        CREATE TABLE books (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            collection TEXT,
            filename TEXT,
            title TEXT,
            line_count INTEGER,
            word_count INTEGER
        );
        CREATE TABLE occurrences (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            word TEXT NOT NULL,
            book_id INTEGER NOT NULL,
            line_num INTEGER NOT NULL,
            line_text TEXT NOT NULL
        );
        CREATE TABLE word_stats (
            word TEXT PRIMARY KEY,
            total_count INTEGER NOT NULL,
            book_count INTEGER NOT NULL
        );
        CREATE TABLE IF NOT EXISTS tags (
            word TEXT PRIMARY KEY,
            category TEXT NOT NULL,
            notes TEXT DEFAULT '',
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    """)

    txt_files = sorted(glob.glob(os.path.join(CORPUS_DIR, "**", "*.txt"), recursive=True))
    print(f"Found {len(txt_files)} text files. Indexing...")

    occ_batch = []
    for fpath in txt_files:
        rel = os.path.relpath(fpath, CORPUS_DIR)
        parts = rel.split(os.sep)
        collection = parts[0] if len(parts) > 1 else "General"
        fname = os.path.basename(fpath)
        title = fname.replace("_Unicode.txt", "").replace("_", " ")

        cur.execute(
            "INSERT INTO books (collection, filename, title, line_count, word_count) VALUES (?, ?, ?, 0, 0)",
            (collection, fname, title)
        )
        book_id = cur.lastrowid

        line_count = 0
        word_count = 0
        with open(fpath, "r", encoding="utf-8", errors="ignore") as f:
            for idx, raw_line in enumerate(f, start=1):
                line = unicodedata.normalize("NFC", raw_line.strip())
                if not line or GARBAGE_LINE_RE.search(line) or any(m in line for m in BOILERPLATE_MARKERS):
                    continue
                line = SPLIT_MARK_RE.sub(r"\1", line)
                words = [w for w in TAMIL_WORD_RE.findall(line) if is_valid_tamil_word(w)]
                if not words:
                    continue
                line_count += 1
                for w in words:
                    word_count += 1
                    occ_batch.append((w, book_id, idx, line))

        cur.execute("UPDATE books SET line_count = ?, word_count = ? WHERE id = ?", (line_count, word_count, book_id))
        if len(occ_batch) >= 50000:
            cur.executemany("INSERT INTO occurrences (word, book_id, line_num, line_text) VALUES (?, ?, ?, ?)", occ_batch)
            occ_batch.clear()

    if occ_batch:
        cur.executemany("INSERT INTO occurrences (word, book_id, line_num, line_text) VALUES (?, ?, ?, ?)", occ_batch)

    print("Building indexes & word frequency table...")
    cur.execute("CREATE INDEX idx_occ_word ON occurrences(word)")
    cur.execute("CREATE INDEX idx_occ_book ON occurrences(book_id)")
    cur.execute("""
        INSERT INTO word_stats (word, total_count, book_count)
        SELECT word, COUNT(*) AS total_count, COUNT(DISTINCT book_id) AS book_count
        FROM occurrences
        GROUP BY word
    """)
    cur.execute("CREATE INDEX idx_ws_count ON word_stats(total_count)")
    conn.commit()

    total_words = cur.execute("SELECT SUM(total_count) FROM word_stats").fetchone()[0] or 0
    unique_words = cur.execute("SELECT COUNT(*) FROM word_stats").fetchone()[0] or 0
    conn.close()
    print(f"Done! Indexed {len(txt_files)} books, {total_words:,} total words, {unique_words:,} unique words.")

if __name__ == "__main__":
    build_index()
