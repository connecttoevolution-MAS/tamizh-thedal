import os, json, csv, io, sqlite3, threading, webbrowser
from collections import defaultdict
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import urlparse, parse_qs

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DB_PATH = os.path.join(BASE_DIR, "corpus.db")
HTML_PATH = os.path.join(BASE_DIR, "index.html")
CORPUS_DIR = os.path.expanduser("~/Documents/TamilHub/books_unicode")
PORT = 8765

EN_CONCEPTS = {
    "horse": ["குதிரை", "புரவி", "பரி", "துரகம்", "பாய்மா", "மா"],
    "elephant": ["யானை", "களிறு", "பிடி", "வேழம்", "கரி", "மதமா", "கைம்மா"],
    "tiger": ["புலி", "உழுவை", "வேங்கை"],
    "lion": ["சிங்கம்", "அரி", "மடங்கல்", "கேசரி"],
    "deer": ["மான்", "கலை", "மரை", "பிணை", "இரலை", "உழை"],
    "peacock": ["மயில்", "மஞ்ஞை", "தோகை"],
    "parrot": ["கிளி", "கிள்ளை", "தத்தை"],
    "swan": ["அன்னம்", "அனம்"],
    "bee": ["வண்டு", "சுரும்பு", "தும்பி", "அளி", "ஞிமிறு"],
    "fish": ["மீன்", "கயல்", "வாளை", "வரால்", "அயிரை", "சுறா"],
    "snake": ["பாம்பு", "அரவு", "நாகம்", "உரகம்", "பணி"],
    "monkey": ["குரங்கு", "மந்தி", "கடுவன்", "முசு", "ஊகம்"],
    "crow": ["காக்கை", "காகம்"],
    "crab": ["நண்டு", "அலவன்", "ஞெண்டு"],
    "bird": ["பறவை", "புள்", "குருவி", "பட்சி"],
    "lotus": ["தாமரை", "கமலம்", "முளரி", "பங்கயம்", "அரவிந்தம்"],
    "jasmine": ["முல்லை", "மல்லிகை", "மௌவல்", "அதிரல்", "தளவம்", "பித்திகம்"],
    "waterlily": ["ஆம்பல்", "குவளை", "நெய்தல்", "கழுநீர்"],
    "bamboo": ["மூங்கில்", "வேய்", "அமை", "வேரல்", "கழை"],
    "sandalwood": ["சந்தனம்", "ஆரம்", "சாந்தம்"],
    "mango": ["மா", "தேமா", "மாமரம்"],
    "neem": ["வேம்பு", "வேப்ப"],
    "palm": ["பனை", "தெங்கு", "தாழை", "கமுகு"],
    "banyan": ["ஆல்", "ஆலமரம்"],
    "cave": ["குகை", "முழை", "முழஞ்சு", "அளை", "பிலம்", "பொந்து"],
    "mountain": ["மலை", "குன்று", "வரை", "வெற்பு", "சிலம்பு", "கிரி", "அடுக்கம்"],
    "river": ["ஆறு", "யாறு", "நதி", "புனல்", "காவிரி", "வையை", "பொருநை"],
    "sea": ["கடல்", "ஆழி", "முந்நீர்", "பரவை", "புணரி", "வாரணம்"],
    "forest": ["காடு", "கானம்", "அடவி", "புறவு", "வனம்"],
    "desert": ["பாலை", "சுரம்", "அத்தம்", "கடறு"],
    "city": ["நகர்", "ஊர்", "பட்டினம்", "மூதூர்", "மாநகர்"],
    "kanchipuram": ["கச்சி", "காஞ்சி", "ஏகம்பம்"],
    "madurai": ["மதுரை", "கூடல்", "ஆலவாய்"],
    "temple": ["கோயில்", "கோட்டம்", "ஆலயம்", "நகர்"],
    "port": ["துறை", "பட்டினம்", "புகார்", "கொற்கை", "முசிறி", "தொண்டி"],
    "rain": ["மழை", "மாரி", "கார்", "துளி", "பெயல்"],
    "cloud": ["முகில்", "மேகம்", "கொண்டல்", "எழிலி", "மஞ்சு"],
    "sun": ["ஞாயிறு", "கதிரவன்", "பரிதி", "சூரியன்", "அருக்கன்", "வெய்யோன்"],
    "moon": ["திங்கள்", "மதி", "நிலா", "சந்திரன்", "அம்புலி"],
    "star": ["மீன்", "நாள்மீன்", "விண்மீன்", "உடு", "தாரகை"],
    "king": ["அரசன்", "மன்னன்", "வேந்தன்", "கோன்", "இறை", "பூபதி"],
    "poet": ["புலவர்", "பாணர்", "கவிஞர்", "பாவலர்"],
    "chariot": ["தேர்", "இரதம்", "வையம்"],
    "ship": ["கப்பல்", "நாவாய்", "தோணி", "படகு", "திமில்", "கலம்"],
    "sword": ["வாள்", "எஃகு", "கத்தி"],
    "bow": ["வில்", "சிலை", "சாபம்"],
    "spear": ["வேல்", "எஃகு", "குந்தம்", "சூலம்"],
    "drum": ["முரசு", "பறை", "மத்தளம்", "தண்ணுமை", "துடி", "பேரி"],
    "music": ["யாழ்", "குழல்", "இசை", "பண்", "கீதம்"],
    "gold": ["பொன்", "தங்கம்", "ஆடகம்", "கனகம்", "செம்பொன்"],
    "pearl": ["முத்து", "முத்தம்", "தரளம்"],
    "gem": ["மணி", "மாணிக்கம்", "வயிரம்", "பவளம்", "நீலம்"],
    "fire": ["தீ", "நெருப்பு", "அழல்", "தழல்", "எரி", "அனல்"],
    "water": ["நீர்", "புனல்", "சலம்", "தண்ணீர்", "அம்பு"]
}

def expand_english_terms(raw_q):
    terms = [t.strip() for t in raw_q.split(",") if t.strip()]
    expanded = []
    for t in terms:
        low = t.lower()
        if low in EN_CONCEPTS:
            expanded.extend(EN_CONCEPTS[low])
        else:
            expanded.append(t)
    return list(dict.fromkeys(expanded))

def get_db():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def get_sample_lines(conn, words):
    samples = {}
    for w in words:
        row = conn.execute(
            "SELECT b.title, o.line_num, o.line_text FROM occurrences o JOIN books b ON o.book_id = b.id WHERE o.word = ? LIMIT 1",
            (w,)
        ).fetchone()
        samples[w] = f"{row['title']} L{row['line_num']}: {row['line_text']}" if row else ""
    return samples

def build_ai_prompt(words, samples):
    lines = [
        "Classify each classical Tamil word below using its sample context line into exactly ONE category:",
        "- Flora (plants, flowers, trees, grains, creepers)",
        "- Fauna (animals, birds, fish, insects)",
        "- Place (cities, kingdoms, hills, rivers, ports, landscapes/thinai)",
        "- Person/Ruler (kings, chieftains, poets, deities, characters)",
        "- Culture/Object (instruments, weapons, food, clothing, rituals, gems)",
        "- Grammar/Verb (verbs, pronouns, particles, adjectives, common words)",
        "- Ignore (modern/header/fragment)",
        "",
        "Return ONLY a valid JSON array with objects: {\"word\": \"...\", \"category\": \"...\", \"notes\": \"short English meaning / root word\"}.",
        ""
    ]
    for w in words:
        lines.append(f"- {w} | {samples.get(w, '')[:140]}")
    return "\n".join(lines)

class Handler(BaseHTTPRequestHandler):
    def log_message(self, format, *args):
        pass

    def send_json(self, data, status=200):
        body = json.dumps(data, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        parsed = urlparse(self.path)
        qs = parse_qs(parsed.query)

        if parsed.path == "/":
            with open(HTML_PATH, "rb") as f:
                data = f.read()
            self.send_response(200)
            self.send_header("Content-Type", "text/html; charset=utf-8")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return

        conn = get_db()
        try:
            if parsed.path == "/api/meta":
                books = [dict(r) for r in conn.execute("SELECT * FROM books ORDER BY collection, title")]
                collections = sorted(list({b["collection"] for b in books}))
                stats = conn.execute("SELECT COALESCE(SUM(total_count),0) AS total, COUNT(*) AS uniq FROM word_stats").fetchone()
                tagged = [dict(r) for r in conn.execute("SELECT category, COUNT(*) AS cnt FROM tags WHERE category != '' GROUP BY category")]
                self.send_json({
                    "books": books,
                    "collections": collections,
                    "total_words": stats["total"],
                    "unique_words": stats["uniq"],
                    "tagged_counts": {r["category"]: r["cnt"] for r in tagged}
                })
                return

            if parsed.path == "/api/words":
                mode = qs.get("mode", ["most"])[0]
                search_mode = qs.get("search_mode", ["tanglish"])[0]
                q = qs.get("q", [""])[0].strip()
                collection = qs.get("collection", [""])[0]
                book_id = qs.get("book_id", [""])[0]
                category = qs.get("category", [""])[0]
                min_len = int(qs.get("min_len", ["2"])[0] or 2)
                min_count = int(qs.get("min_count", ["1"])[0] or 1)
                max_count_str = qs.get("max_count", [""])[0]
                limit = min(int(qs.get("limit", ["100"])[0] or 100), 500)
                offset = int(qs.get("offset", ["0"])[0] or 0)

                params = []
                if book_id or collection:
                    where_occ = []
                    if book_id:
                        where_occ.append("o.book_id = ?")
                        params.append(int(book_id))
                    elif collection:
                        where_occ.append("b.collection = ?")
                        params.append(collection)
                    base_cte = f"""
                        WITH scoped AS (
                            SELECT o.word, COUNT(*) AS total_count, COUNT(DISTINCT o.book_id) AS book_count
                            FROM occurrences o
                            JOIN books b ON o.book_id = b.id
                            WHERE {' AND '.join(where_occ)}
                            GROUP BY o.word
                        )
                    """
                    table_name = "scoped"
                else:
                    base_cte = ""
                    table_name = "word_stats"

                filters = ["LENGTH(w.word) >= ?", "w.total_count >= ?"]
                params.extend([min_len, min_count])
                if max_count_str:
                    filters.append("w.total_count <= ?")
                    params.append(int(max_count_str))

                matched_terms = []
                if q:
                    if search_mode == "english":
                        syns = EN_CONCEPTS.get(q.lower(), [])
                        matched_terms = syns
                        or_parts = ["LOWER(COALESCE(t.notes, '')) LIKE ?"]
                        params.append(f"%{q.lower()}%")
                        for s in syns:
                            or_parts.append("w.word LIKE ?")
                            params.append(f"%{s}%")
                        filters.append("(" + " OR ".join(or_parts) + ")")
                    else:
                        filters.append("w.word LIKE ?")
                        params.append(f"%{q}%")

                if category == "__UNTAGGED__":
                    filters.append("(t.category IS NULL OR t.category = '')")
                elif category == "__ANY_TAG__":
                    filters.append("(t.category IS NOT NULL AND t.category != '')")
                elif category:
                    filters.append("t.category = ?")
                    params.append(category)

                order = "w.total_count ASC, w.word ASC" if mode == "least" else "w.total_count DESC, w.word ASC"
                sql = f"""
                    {base_cte}
                    SELECT w.word, w.total_count, w.book_count, COALESCE(t.category, '') AS category, COALESCE(t.notes, '') AS notes
                    FROM {table_name} w
                    LEFT JOIN tags t ON w.word = t.word
                    WHERE {' AND '.join(filters)}
                    ORDER BY {order}
                    LIMIT ? OFFSET ?
                """
                params.extend([limit, offset])
                rows = [dict(r) for r in conn.execute(sql, params)]
                self.send_json({"words": rows, "matched_terms": matched_terms})
                return

            if parsed.path == "/api/concordance":
                word = qs.get("word", [""])[0]
                collection = qs.get("collection", [""])[0]
                book_id = qs.get("book_id", [""])[0]
                limit = min(int(qs.get("limit", ["300"])[0] or 300), 1000)

                filters = ["o.word = ?"]
                params = [word]
                if book_id:
                    filters.append("o.book_id = ?")
                    params.append(int(book_id))
                elif collection:
                    filters.append("b.collection = ?")
                    params.append(collection)

                sql = f"""
                    SELECT o.book_id, b.collection, b.title AS book_title, b.filename, o.line_num, o.line_text
                    FROM occurrences o
                    JOIN books b ON o.book_id = b.id
                    WHERE {' AND '.join(filters)}
                    ORDER BY b.collection, b.title, o.line_num
                    LIMIT ?
                """
                params.append(limit)
                rows = [dict(r) for r in conn.execute(sql, params)]
                tag_row = conn.execute("SELECT category, notes FROM tags WHERE word = ?", (word,)).fetchone()
                self.send_json({
                    "word": word,
                    "category": tag_row["category"] if tag_row else "",
                    "notes": tag_row["notes"] if tag_row else "",
                    "occurrences": rows
                })
                return

            if parsed.path == "/api/book":
                book_id = int(qs.get("book_id", ["0"])[0] or 0)
                target_line = int(qs.get("line", ["0"])[0] or 0)
                page_size = max(20, min(int(qs.get("page_size", ["120"])[0] or 120), 300))
                book = conn.execute("SELECT * FROM books WHERE id = ?", (book_id,)).fetchone()
                if not book:
                    self.send_json({"error": "Book not found"}, 404)
                    return

                fpath = os.path.join(CORPUS_DIR, book["filename"]) if book["collection"] == "General" else os.path.join(CORPUS_DIR, book["collection"], book["filename"])
                if not os.path.exists(fpath):
                    self.send_json({"error": f"File missing: {fpath}"}, 404)
                    return

                with open(fpath, "r", encoding="utf-8", errors="ignore") as f:
                    all_lines = f.read().splitlines()

                total_lines = len(all_lines)
                total_pages = max(1, (total_lines + page_size - 1) // page_size)
                if target_line > 0:
                    page = ((target_line - 1) // page_size) + 1
                else:
                    page = int(qs.get("page", ["1"])[0] or 1)
                page = max(1, min(page, total_pages))

                start_idx = (page - 1) * page_size
                end_idx = min(total_lines, start_idx + page_size)
                page_lines = [{"line_num": i + 1, "text": all_lines[i]} for i in range(start_idx, end_idx)]
                self.send_json({
                    "book_id": book_id,
                    "collection": book["collection"],
                    "title": book["title"],
                    "page": page,
                    "total_pages": total_pages,
                    "total_lines": total_lines,
                    "target_line": target_line,
                    "lines": page_lines
                })
                return

            if parsed.path == "/api/proximity":
                raw_a = qs.get("group_a", [""])[0]
                raw_b = qs.get("group_b", [""])[0]
                terms_a = expand_english_terms(raw_a)
                terms_b = expand_english_terms(raw_b)
                window = max(0, min(int(qs.get("window", ["10"])[0] or 10), 100))
                collection = qs.get("collection", [""])[0]
                book_id = qs.get("book_id", [""])[0]
                if not terms_a or not terms_b:
                    self.send_json({"matches": [], "error": "Enter at least one term in both Group A and Group B."})
                    return

                def find_lines(terms):
                    conds = ["(" + " OR ".join("o.line_text LIKE ?" for _ in terms) + ")"]
                    params = [f"%{t}%" for t in terms]
                    if book_id:
                        conds.append("o.book_id = ?")
                        params.append(int(book_id))
                    elif collection:
                        conds.append("b.collection = ?")
                        params.append(collection)
                    sql = f"""
                        SELECT DISTINCT o.book_id, b.collection, b.title AS book_title, o.line_num, o.line_text
                        FROM occurrences o
                        JOIN books b ON o.book_id = b.id
                        WHERE {' AND '.join(conds)}
                        ORDER BY o.book_id, o.line_num
                    """
                    return [dict(r) for r in conn.execute(sql, params)]

                rows_a = find_lines(terms_a)
                rows_b = find_lines(terms_b)
                b_by_book = defaultdict(list)
                for r in rows_b:
                    b_by_book[r["book_id"]].append(r)

                matches = []
                seen_windows = set()
                for ra in rows_a:
                    for rb in b_by_book.get(ra["book_id"], []):
                        if abs(ra["line_num"] - rb["line_num"]) <= window:
                            lo = max(1, min(ra["line_num"], rb["line_num"]) - 1)
                            hi = max(ra["line_num"], rb["line_num"]) + 1
                            sig = (ra["book_id"], lo // 5)
                            if sig in seen_windows:
                                continue
                            seen_windows.add(sig)
                            ctx = [dict(x) for x in conn.execute("""
                                SELECT DISTINCT line_num, line_text
                                FROM occurrences
                                WHERE book_id = ? AND line_num BETWEEN ? AND ?
                                ORDER BY line_num
                            """, (ra["book_id"], lo, hi))]
                            matches.append({
                                "book_id": ra["book_id"],
                                "collection": ra["collection"],
                                "book_title": ra["book_title"],
                                "line_a": ra["line_num"],
                                "line_b": rb["line_num"],
                                "distance": abs(ra["line_num"] - rb["line_num"]),
                                "lines": ctx
                            })
                            if len(matches) >= 100:
                                break
                    if len(matches) >= 100:
                        break

                self.send_json({
                    "matches": matches,
                    "count_a": len(rows_a),
                    "count_b": len(rows_b),
                    "terms_a": terms_a,
                    "terms_b": terms_b
                })
                return

            if parsed.path == "/api/export":
                fmt = qs.get("format", ["json"])[0]
                cat = qs.get("category", [""])[0]
                sql = """
                    SELECT t.word, t.category, t.notes, ws.total_count, ws.book_count
                    FROM tags t
                    LEFT JOIN word_stats ws ON t.word = ws.word
                    WHERE t.category != '' AND t.category != 'Ignore'
                """
                params = []
                if cat:
                    sql += " AND t.category = ?"
                    params.append(cat)
                sql += " ORDER BY t.category, ws.total_count DESC"
                tagged_rows = [dict(r) for r in conn.execute(sql, params)]

                for r in tagged_rows:
                    refs = conn.execute("""
                        SELECT b.collection, b.title, o.line_num, o.line_text
                        FROM occurrences o JOIN books b ON o.book_id = b.id
                        WHERE o.word = ? ORDER BY b.title, o.line_num LIMIT 100
                    """, (r["word"],)).fetchall()
                    r["references"] = [dict(x) for x in refs]

                if fmt == "csv":
                    buf = io.StringIO()
                    writer = csv.writer(buf)
                    writer.writerow(["word", "category", "total_count", "book_count", "notes", "sample_references"])
                    for r in tagged_rows:
                        ref_str = " | ".join(f"{x['title']} (L{x['line_num']}): {x['line_text']}" for x in r["references"][:10])
                        writer.writerow([r["word"], r["category"], r["total_count"], r["book_count"], r["notes"], ref_str])
                    data = buf.getvalue().encode("utf-8-sig")
                    self.send_response(200)
                    self.send_header("Content-Type", "text/csv; charset=utf-8")
                    self.send_header("Content-Disposition", "attachment; filename=tamil_research_export.csv")
                    self.send_header("Content-Length", str(len(data)))
                    self.end_headers()
                    self.wfile.write(data)
                else:
                    data = json.dumps(tagged_rows, ensure_ascii=False, indent=2).encode("utf-8")
                    self.send_response(200)
                    self.send_header("Content-Type", "application/json; charset=utf-8")
                    self.send_header("Content-Disposition", "attachment; filename=tamil_research_export.json")
                    self.send_header("Content-Length", str(len(data)))
                    self.end_headers()
                    self.wfile.write(data)
                return

            self.send_json({"error": "Not found"}, 404)
        finally:
            conn.close()

    def do_POST(self):
        parsed = urlparse(self.path)
        length = int(self.headers.get("Content-Length", 0))
        body = json.loads(self.rfile.read(length).decode("utf-8"))
        conn = get_db()
        try:
            if parsed.path == "/api/tag":
                word = body.get("word", "")
                category = body.get("category", "")
                notes = body.get("notes", "")
                if not category and not notes:
                    conn.execute("DELETE FROM tags WHERE word = ?", (word,))
                else:
                    conn.execute("""
                        INSERT INTO tags (word, category, notes, updated_at)
                        VALUES (?, ?, ?, CURRENT_TIMESTAMP)
                        ON CONFLICT(word) DO UPDATE SET
                            category = excluded.category,
                            notes = excluded.notes,
                            updated_at = CURRENT_TIMESTAMP
                    """, (word, category, notes))
                conn.commit()
                self.send_json({"ok": True})
                return

            if parsed.path == "/api/copy-prompt":
                words = body.get("words", [])[:100]
                samples = get_sample_lines(conn, words)
                self.send_json({"prompt": build_ai_prompt(words, samples)})
                return

            if parsed.path == "/api/import-tags":
                items = body.get("items", [])
                count = 0
                for item in items:
                    w = (item.get("word") or "").strip()
                    c = (item.get("category") or "").strip()
                    n = (item.get("notes") or "").strip()
                    if w and c:
                        conn.execute("""
                            INSERT INTO tags (word, category, notes, updated_at)
                            VALUES (?, ?, ?, CURRENT_TIMESTAMP)
                            ON CONFLICT(word) DO UPDATE SET
                                category = excluded.category,
                                notes = excluded.notes,
                                updated_at = CURRENT_TIMESTAMP
                        """, (w, c, n))
                        count += 1
                conn.commit()
                self.send_json({"imported": count})
                return

            self.send_json({"error": "Not found"}, 404)
        finally:
            conn.close()

if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", PORT), Handler)
    url = f"http://127.0.0.1:{PORT}"
    print(f"Tamil Research Dashboard running at {url} (Press Ctrl+C to stop)")
    threading.Timer(0.6, lambda: webbrowser.open(url)).start()
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\nStopped.")
