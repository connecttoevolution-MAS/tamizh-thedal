import os, re, json, time, sqlite3, threading, urllib.request, urllib.parse, urllib.error
from concurrent.futures import ThreadPoolExecutor, as_completed

GRAMMAR_DIR = os.path.expanduser("~/Documents/TamilHub/books_unicode/Grammar")
DB_PATH = os.path.expanduser("~/Documents/TamilHub/local_admin/grammar.db")
JSON_OUT = os.path.expanduser("~/Documents/TamilHub/web/public/grammar/grammar.json")
PROJECT_ID = "project-28947184-114a-4079-9f5"
LOCATION = "us-central1"
MODEL = "gemini-2.5-flash"
WORKERS = 6

token_lock = threading.Lock()
token_state = {"token": None, "time": 0.0}

def get_adc_token(force=False):
    with token_lock:
        if not force and token_state["token"] and (time.time() - token_state["time"] < 2400):
            return token_state["token"]
        adc_path = os.path.expanduser("~/.config/gcloud/application_default_credentials.json")
        with open(adc_path, "r", encoding="utf-8") as f:
            adc = json.load(f)
        data = urllib.parse.urlencode({
            "client_id": adc["client_id"],
            "client_secret": adc["client_secret"],
            "refresh_token": adc["refresh_token"],
            "grant_type": "refresh_token",
        }).encode("utf-8")
        req = urllib.request.Request("https://oauth2.googleapis.com/token", data=data)
        with urllib.request.urlopen(req, timeout=20) as r:
            token_state["token"] = json.loads(r.read().decode("utf-8"))["access_token"]
            token_state["time"] = time.time()
        return token_state["token"]

def parse_sections(book_name, fpath):
    with open(fpath, "r", encoding="utf-8") as f:
        txt = f.read()
    parts = re.split(r"(=== .*? ===)", txt)
    chunks = []
    for i in range(1, len(parts), 2):
        sec = parts[i].strip("= ")
        body = parts[i + 1] if i + 1 < len(parts) else ""
        lines = [ln.strip() for ln in body.splitlines() if ln.strip()]
        if len(lines) < 4:
            continue
        for j in range(0, len(lines), 65):
            sub = lines[j:j + 65]
            key = f"{book_name}::{sec}::{j}"
            chunks.append((key, book_name, sec, "\n".join(sub)))
    return chunks

def call_vertex(book_name, section, text_chunk):
    url = f"https://{LOCATION}-aiplatform.googleapis.com/v1/projects/{PROJECT_ID}/locations/{LOCATION}/publishers/google/models/{MODEL}:generateContent"
    prompt = f"""You are a classical Tamil grammar scholar (Tolkappiyam & Nannool expert).
Analyze the following original text excerpt from {book_name} ({section}).
Extract every sutra / grammatical rule (நூற்பா) present in this excerpt.

Return ONLY a valid JSON array of objects, one per sutra/rule, with these exact keys:
- "adhikaram": "Ezhuthadhikaram" | "Solladhikaram" | "Poruladhikaram" | "Payiram"
- "iyal": "{section}"
- "sutra_num": string or number (as in text, or sequential estimate if unnumbered)
- "sutra_text": exact original Tamil sutra text from the excerpt
- "concept_id": short lowercase_snake_case English/Tamil-romanized topic ID (e.g. "uyirezhuthu", "sarbezhuthu", "punarchi_uyir", "vetrumai_2", "thinai_kurinji", "meyppadu", "uvamai", "yappu_asai")
- "concept_title_ta": concise Tamil topic title
- "concept_title_en": concise English topic title
- "level": "Beginner" | "Intermediate" | "Advanced" | "Ultra-Complex"
- "simple_tamil": clear, accurate modern Tamil explanation (1-2 sentences)
- "simple_english": clear, accurate English explanation (1-2 sentences)
- "examples": array of up to 2 objects {{"tamil": "...", "explanation": "..."}}
- "related_concepts": array of 1-3 related concept_ids
- "sollagam_words": array of 1-3 key Tamil nouns/terms from the rule/examples

EXCERPT:
{text_chunk}
"""
    gen_cfg = {"responseMimeType": "application/json", "temperature": 0.1, "thinkingConfig": {"thinkingBudget": 1024}}
    for attempt in range(4):
        token = get_adc_token(force=(attempt > 0))
        payload = json.dumps({"contents": [{"role": "user", "parts": [{"text": prompt}]}], "generationConfig": gen_cfg}).encode("utf-8")
        req = urllib.request.Request(url, data=payload, headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}",
            "x-goog-user-project": PROJECT_ID
        })
        try:
            with urllib.request.urlopen(req, timeout=90) as r:
                res = json.loads(r.read().decode("utf-8"))
            txt = res["candidates"][0]["content"]["parts"][0]["text"]
            m = re.search(r"\[[\s\S]*\]", txt)
            return json.loads(m.group(0) if m else txt)
        except urllib.error.HTTPError as e:
            if e.code == 400 and "thinkingConfig" in gen_cfg:
                gen_cfg.pop("thinkingConfig", None)
                continue
            time.sleep(5 + attempt * 4)
        except Exception:
            time.sleep(3 + attempt * 2)
    return []

def main():
    conn = sqlite3.connect(DB_PATH)
    conn.executescript("""
        CREATE TABLE IF NOT EXISTS processed_chunks (chunk_key TEXT PRIMARY KEY);
        CREATE TABLE IF NOT EXISTS sutras (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            chunk_key TEXT,
            book TEXT,
            adhikaram TEXT,
            iyal TEXT,
            sutra_num TEXT,
            sutra_text TEXT,
            concept_id TEXT,
            concept_title_ta TEXT,
            concept_title_en TEXT,
            level TEXT,
            simple_tamil TEXT,
            simple_english TEXT,
            examples_json TEXT,
            related_json TEXT,
            sollagam_json TEXT
        );
    """)
    done = {r[0] for r in conn.execute("SELECT chunk_key FROM processed_chunks")}
    all_chunks = parse_sections("Tolkappiyam", os.path.join(GRAMMAR_DIR, "01_Tolkappiyam_Unicode.txt")) + \
                 parse_sections("Nannool", os.path.join(GRAMMAR_DIR, "04_Nannool_Unicode.txt"))
    todo = [c for c in all_chunks if c[0] not in done]
    print(f"Total chunks: {len(all_chunks)}, Remaining: {len(todo)}. Running {WORKERS} workers...")

    if todo:
        get_adc_token()
        completed = 0
        with ThreadPoolExecutor(max_workers=WORKERS) as ex:
            futs = {ex.submit(call_vertex, c[1], c[2], c[3]): c for c in todo}
            for fut in as_completed(futs):
                key, book, sec, _ = futs[fut]
                items = fut.result()
                completed += 1
                if isinstance(items, list) and items:
                    for it in items:
                        conn.execute("""
                            INSERT INTO sutras (chunk_key, book, adhikaram, iyal, sutra_num, sutra_text, concept_id,
                                concept_title_ta, concept_title_en, level, simple_tamil, simple_english,
                                examples_json, related_json, sollagam_json)
                            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                        """, (
                            key, book, it.get("adhikaram", ""), it.get("iyal", sec), str(it.get("sutra_num", "")),
                            it.get("sutra_text", ""), it.get("concept_id", "general"),
                            it.get("concept_title_ta", ""), it.get("concept_title_en", ""),
                            it.get("level", "Intermediate"), it.get("simple_tamil", ""), it.get("simple_english", ""),
                            json.dumps(it.get("examples", []), ensure_ascii=False),
                            json.dumps(it.get("related_concepts", []), ensure_ascii=False),
                            json.dumps(it.get("sollagam_words", []), ensure_ascii=False),
                        ))
                    conn.execute("INSERT OR IGNORE INTO processed_chunks VALUES (?)", (key,))
                    conn.commit()
                print(f"[{completed}/{len(todo)}] {book} | {sec} -> {len(items) if isinstance(items, list) else 0} sutras")

    # Export standalone grammar.json for the web app
    rows = conn.execute("SELECT book, adhikaram, iyal, sutra_num, sutra_text, concept_id, concept_title_ta, concept_title_en, level, simple_tamil, simple_english, examples_json, related_json, sollagam_json FROM sutras").fetchall()
    sutras_out = []
    for r in rows:
        sutras_out.append({
            "book": r[0], "adhikaram": r[1], "iyal": r[2], "sutra_num": r[3], "sutra_text": r[4],
            "concept_id": r[5], "concept_title_ta": r[6], "concept_title_en": r[7], "level": r[8],
            "simple_tamil": r[9], "simple_english": r[10],
            "examples": json.loads(r[11] or "[]"),
            "related_concepts": json.loads(r[12] or "[]"),
            "sollagam_words": json.loads(r[13] or "[]"),
        })
    os.makedirs(os.path.dirname(JSON_OUT), exist_ok=True)
    with open(JSON_OUT, "w", encoding="utf-8") as f:
        json.dump({"sutras": sutras_out}, f, ensure_ascii=False)
    conn.close()
    print(f"Done! Exported {len(sutras_out)} structured sutras to {JSON_OUT}")

if __name__ == "__main__":
    main()
