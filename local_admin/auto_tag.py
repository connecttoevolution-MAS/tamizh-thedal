import os, re, sys, json, time, sqlite3, threading, urllib.request, urllib.parse, urllib.error
from concurrent.futures import ThreadPoolExecutor, as_completed

DB_PATH = os.path.expanduser("~/Documents/TamilHub/local_admin/corpus.db")
PROJECT_ID = os.environ.get("GOOGLE_CLOUD_PROJECT", "your-gcp-project-id")
LOCATION = "us-central1"
MODEL = "gemini-2.5-flash"
BATCH_SIZE = 100
WORKERS = 16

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

def build_prompt(batch):
    lines = [
        "Classify each classical Tamil word below using its sample context line into exactly ONE category:",
        "- Flora (plants, flowers, trees, grains, creepers)",
        "- Fauna (animals, birds, fish, insects)",
        "- Place (cities, kingdoms, hills, rivers, ports, landscapes/thinai)",
        "- Person/Ruler (kings, chieftains, poets, deities, characters)",
        "- Culture/Object (instruments, weapons, food, clothing, rituals, gems, meters/genres)",
        "- Grammar/Verb (verbs, pronouns, particles, adjectives, common words)",
        "- Ignore (modern/header/fragment)",
        "",
        'Return ONLY a valid JSON array: [{"word": "...", "category": "...", "notes": "short English meaning"}].',
        ""
    ]
    for w, ctx in batch:
        lines.append(f"- {w} | {ctx[:110]}")
    return "\n".join(lines)

def process_batch(batch):
    url = f"https://{LOCATION}-aiplatform.googleapis.com/v1/projects/{PROJECT_ID}/locations/{LOCATION}/publishers/google/models/{MODEL}:generateContent"
    prompt = build_prompt(batch)
    gen_cfg = {"responseMimeType": "application/json", "temperature": 0.1, "thinkingConfig": {"thinkingBudget": 512}}

    for attempt in range(4):
        token = get_adc_token(force=(attempt > 0))
        payload = json.dumps({"contents": [{"role": "user", "parts": [{"text": prompt}]}], "generationConfig": gen_cfg}).encode("utf-8")
        req = urllib.request.Request(url, data=payload, headers={
            "Content-Type": "application/json",
            "Authorization": f"Bearer {token}",
            "x-goog-user-project": PROJECT_ID
        })
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                res = json.loads(r.read().decode("utf-8"))
            txt = res["candidates"][0]["content"]["parts"][0]["text"]
            m = re.search(r"\[[\s\S]*\]", txt)
            return json.loads(m.group(0) if m else txt)
        except urllib.error.HTTPError as e:
            err = e.read().decode("utf-8", "ignore")
            if e.code == 400 and "thinkingConfig" in gen_cfg:
                gen_cfg.pop("thinkingConfig", None)
                continue
            if e.code == 429:
                time.sleep(6 + attempt * 3)
            elif e.code == 401:
                get_adc_token(force=True)
            else:
                print(f"HTTP {e.code}: {err[:180]}")
                time.sleep(3)
        except Exception:
            time.sleep(2 + attempt * 2)
    return []

def main():
    min_count = int(sys.argv[1]) if len(sys.argv) > 1 else 2
    max_words = int(sys.argv[2]) if len(sys.argv) > 2 else 20000

    conn = sqlite3.connect(DB_PATH)
    rows = conn.execute("""
        SELECT ws.word
        FROM word_stats ws
        LEFT JOIN tags t ON ws.word = t.word
        WHERE (t.category IS NULL OR t.category = '')
          AND ws.total_count >= ?
        ORDER BY ws.total_count DESC
        LIMIT ?
    """, (min_count, max_words)).fetchall()

    total_todo = len(rows)
    print(f"Found {total_todo:,} untagged words (freq >= {min_count}). Running {WORKERS} parallel workers...")
    if not total_todo:
        return

    batches = []
    for i in range(0, total_todo, BATCH_SIZE):
        chunk = rows[i:i + BATCH_SIZE]
        b = []
        for (w,) in chunk:
            occ = conn.execute(
                "SELECT b.title, o.line_num, o.line_text FROM occurrences o JOIN books b ON o.book_id = b.id WHERE o.word = ? LIMIT 1",
                (w,)
            ).fetchone()
            b.append((w, f"{occ[0]} L{occ[1]}: {occ[2]}" if occ else ""))
        batches.append(b)

    get_adc_token()
    total_saved = 0
    done_batches = 0

    with ThreadPoolExecutor(max_workers=WORKERS) as ex:
        futures = [ex.submit(process_batch, b) for b in batches]
        for fut in as_completed(futures):
            items = fut.result()
            done_batches += 1
            saved = 0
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
                    saved += 1
            conn.commit()
            total_saved += saved
            print(f"[{done_batches}/{len(batches)} batches] +{saved} tagged (total saved: {total_saved:,})")

    conn.close()
    print(f"Finished! {total_saved:,} words permanently saved into {DB_PATH}.")

if __name__ == "__main__":
    main()
