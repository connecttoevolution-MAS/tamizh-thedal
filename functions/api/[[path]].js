const EN_CONCEPTS = {
  horse: ["குதிரை", "புரவி", "பரி", "துரகம்", "பாய்மா", "மா"],
  elephant: ["யானை", "களிறு", "பிடி", "வேழம்", "கரி", "மதமா", "கைம்மா"],
  tiger: ["புலி", "உழுவை", "வேங்கை"],
  lion: ["சிங்கம்", "அரி", "மடங்கல்", "கேசரி"],
  deer: ["மான்", "கலை", "மரை", "பிணை", "இரலை", "உழை"],
  peacock: ["மயில்", "மஞ்ஞை", "தோகை"],
  parrot: ["கிளி", "கிள்ளை", "தத்தை"],
  swan: ["அன்னம்", "அனம்"],
  bee: ["வண்டு", "சுரும்பு", "தும்பி", "அளி", "ஞிமிறு"],
  fish: ["மீன்", "கயல்", "வாளை", "வரால்", "அயிரை", "சுறா"],
  snake: ["பாம்பு", "அரவு", "நாகம்", "உரகம்", "பணி"],
  monkey: ["குரங்கு", "மந்தி", "கடுவன்", "முசு", "ஊகம்"],
  crow: ["காக்கை", "காகம்"],
  crab: ["நண்டு", "அலவன்", "ஞெண்டு"],
  bird: ["பறவை", "புள்", "குருவி", "பட்சி"],
  lotus: ["தாமரை", "கமலம்", "முளரி", "பங்கயம்", "அரவிந்தம்"],
  jasmine: ["முல்லை", "மல்லிகை", "மௌவல்", "அதிரல்", "தளவம்", "பித்திகம்"],
  waterlily: ["ஆம்பல்", "குவளை", "நெய்தல்", "கழுநீர்"],
  bamboo: ["மூங்கில்", "வேய்", "அமை", "வேரல்", "கழை"],
  sandalwood: ["சந்தனம்", "ஆரம்", "சாந்தம்"],
  mango: ["மா", "தேமா", "மாமரம்"],
  neem: ["வேம்பு", "வேப்ப"],
  palm: ["பனை", "தெங்கு", "தாழை", "கமுகு"],
  banyan: ["ஆல்", "ஆலமரம்"],
  cave: ["குகை", "முழை", "முழஞ்சு", "அளை", "பிலம்", "பொந்து"],
  mountain: ["மலை", "குன்று", "வரை", "வெற்பு", "சிலம்பு", "கிரி", "அடுக்கம்"],
  river: ["ஆறு", "யாறு", "நதி", "புனல்", "காவிரி", "வையை", "பொருநை"],
  sea: ["கடல்", "ஆழி", "முந்நீர்", "பரவை", "புணரி", "வாரணம்"],
  forest: ["காடு", "கானம்", "அடவி", "புறவு", "வனம்"],
  desert: ["பாலை", "சுரம்", "அத்தம்", "கடறு"],
  city: ["நகர்", "ஊர்", "பட்டினம்", "மூதூர்", "மாநகர்"],
  kanchipuram: ["கச்சி", "காஞ்சி", "ஏகம்பம்"],
  madurai: ["மதுரை", "கூடல்", "ஆலவாய்"],
  temple: ["கோயில்", "கோட்டம்", "ஆலயம்", "நகர்"],
  port: ["துறை", "பட்டினம்", "புகார்", "கொற்கை", "முசிறி", "தொண்டி"],
  rain: ["மழை", "மாரி", "கார்", "துளி", "பெயல்"],
  cloud: ["முகில்", "மேகம்", "கொண்டல்", "எழிலி", "மஞ்சு"],
  sun: ["ஞாயிறு", "கதிரவன்", "பரிதி", "சூரியன்", "அருக்கன்", "வெய்யோன்"],
  moon: ["திங்கள்", "மதி", "நிலா", "சந்திரன்", "அம்புலி"],
  star: ["மீன்", "நாள்மீன்", "விண்மீன்", "உடு", "தாரகை"],
  king: ["அரசன்", "மன்னன்", "வேந்தன்", "கோன்", "இறை", "பூபதி"],
  poet: ["புலவர்", "பாணர்", "கவிஞர்", "பாவலர்"],
  chariot: ["தேர்", "இரதம்", "வையம்"],
  ship: ["கப்பல்", "நாவாய்", "தோணி", "படகு", "திமில்", "கலம்"],
  sword: ["வாள்", "எஃகு", "கத்தி"],
  bow: ["வில்", "சிலை", "சாபம்"],
  spear: ["வேல்", "எஃகு", "குந்தம்", "சூலம்"],
  drum: ["முரசு", "பறை", "மத்தளம்", "தண்ணுமை", "துடி", "பேரி"],
  music: ["யாழ்", "குழல்", "இசை", "பண்", "கீதம்"],
  gold: ["பொன்", "தங்கம்", "ஆடகம்", "கனகம்", "செம்பொன்"],
  pearl: ["முத்து", "முத்தம்", "தரளம்"],
  gem: ["மணி", "மாணிக்கம்", "வயிரம்", "பவளம்", "நீலம்"],
  fire: ["தீ", "நெருப்பு", "அழல்", "தழல்", "எரி", "அனல்"],
  water: ["நீர்", "புனல்", "சலம்", "தண்ணீர்", "அம்பு"]
};

let cachedMeta = null;
let cachedWords = null;
let cachedTagMap = null;
const cachedBooks = new Map();
let allBundlesLoaded = false;

function jsonRes(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8" }
  });
}

async function fetchAssetJson(env, origin, assetPath) {
  const res = await env.ASSETS.fetch(new URL(assetPath, origin));
  if (!res.ok) throw new Error(`Missing asset ${assetPath}: ${res.status}`);
  return res.json();
}

async function getMeta(env, origin) {
  if (!cachedMeta) cachedMeta = await fetchAssetJson(env, origin, "/data/meta.json");
  return cachedMeta;
}

async function getWords(env, origin) {
  if (!cachedWords) {
    cachedWords = await fetchAssetJson(env, origin, "/data/words.json");
    cachedTagMap = new Map();
    for (const row of cachedWords) {
      if (row[3] || row[4]) cachedTagMap.set(row[0], { category: row[3], notes: row[4] });
    }
  }
  return { words: cachedWords, tagMap: cachedTagMap };
}

async function ensureAllBooks(env, origin) {
  if (allBundlesLoaded) return;
  const bundles = await Promise.all([
    fetchAssetJson(env, origin, "/data/bundles/b0.json"),
    fetchAssetJson(env, origin, "/data/bundles/b1.json"),
    fetchAssetJson(env, origin, "/data/bundles/b2.json"),
    fetchAssetJson(env, origin, "/data/bundles/b3.json")
  ]);
  for (const bObj of bundles) {
    for (const [k, v] of Object.entries(bObj)) {
      cachedBooks.set(Number(k), v);
    }
  }
  allBundlesLoaded = true;
}

async function getBook(env, origin, bookId) {
  const id = Number(bookId);
  if (!cachedBooks.has(id)) {
    const book = await fetchAssetJson(env, origin, `/data/books/${id}.json`);
    cachedBooks.set(id, book);
  }
  return cachedBooks.get(id);
}

function expandEnglishTerms(rawQ) {
  const terms = rawQ.split(",").map(t => t.trim()).filter(Boolean);
  const out = [];
  for (const t of terms) {
    const low = t.toLowerCase();
    if (EN_CONCEPTS[low]) out.push(...EN_CONCEPTS[low]);
    else out.push(t);
  }
  return [...new Set(out)];
}

function tokenizeLine(line) {
  return line.match(/[\u0B80-\u0BFF]+/g) || [];
}

export async function onRequest(context) {
  const { request, env } = context;
  const url = new URL(request.url);
  const path = url.pathname;
  const qs = url.searchParams;

  if (request.method === "POST" && path === "/api/feedback") {
    return jsonRes({ ok: true });
  }

  try {
    if (path === "/api/meta") {
      return jsonRes(await getMeta(env, url.origin));
    }

    if (path === "/api/words") {
      const mode = qs.get("mode") || "most";
      const searchMode = qs.get("search_mode") || "tanglish";
      const q = (qs.get("q") || "").trim().normalize("NFC");
      const collection = qs.get("collection") || "";
      const bookId = qs.get("book_id") || "";
      const category = qs.get("category") || "";
      const minLen = Number(qs.get("min_len") || 2);
      const minCount = Number(qs.get("min_count") || 1);
      const maxCountStr = qs.get("max_count") || "";
      const maxCount = maxCountStr ? Number(maxCountStr) : Infinity;
      const limit = Math.min(Number(qs.get("limit") || 100), 500);
      const offset = Number(qs.get("offset") || 0);

      const { words, tagMap } = await getWords(env, url.origin);
      let sourceRows = words;

      if (bookId || collection) {
        const meta = await getMeta(env, url.origin);
        if (!bookId) await ensureAllBooks(env, url.origin);
        const targetBooks = meta.books.filter(b =>
          bookId ? b.id === Number(bookId) : b.collection === collection
        );
        const counts = new Map();
        for (const bMeta of targetBooks) {
          const bData = await getBook(env, url.origin, bMeta.id);
          const seenInBook = new Set();
          for (const line of bData.lines) {
            for (const tok of tokenizeLine(line)) {
              let entry = counts.get(tok);
              if (!entry) {
                entry = { total: 0, books: 0 };
                counts.set(tok, entry);
              }
              entry.total += 1;
              if (!seenInBook.has(tok)) {
                entry.books += 1;
                seenInBook.add(tok);
              }
            }
          }
        }
        sourceRows = [];
        for (const [w, stat] of counts.entries()) {
          const t = tagMap.get(w) || { category: "", notes: "" };
          sourceRows.push([w, stat.total, stat.books, t.category, t.notes]);
        }
        sourceRows.sort((a, b) => (b[1] - a[1]) || a[0].localeCompare(b[0]));
      }

      const qLow = q.toLowerCase();
      const syns = (q && searchMode === "english") ? (EN_CONCEPTS[qLow] || []) : [];

      const filtered = [];
      for (const row of sourceRows) {
        const [w, totalCount, bookCount, cat, notes] = row;
        if ([...w].length < minLen) continue;
        if (totalCount < minCount || totalCount > maxCount) continue;

        if (category === "__UNTAGGED__") {
          if (cat) continue;
        } else if (category === "__ANY_TAG__" || mode === "tagged") {
          if (!cat || cat === "Ignore") continue;
        } else if (category) {
          if (cat !== category) continue;
        }

        if (q) {
          if (searchMode === "english") {
            const noteMatch = notes && notes.toLowerCase().includes(qLow);
            const synMatch = syns.some(s => w.includes(s));
            if (!noteMatch && !synMatch) continue;
          } else {
            if (!w.includes(q)) continue;
          }
        }
        filtered.push({ word: w, total_count: totalCount, book_count: bookCount, category: cat, notes });
      }

      if (mode === "least" || mode === "asc") {
        filtered.sort((a, b) => (a.total_count - b.total_count) || a.word.localeCompare(b.word));
      }

      return jsonRes({
        words: filtered.slice(offset, offset + limit),
        matched_terms: syns
      });
    }

    if (path === "/api/concordance") {
      const word = (qs.get("word") || "").normalize("NFC");
      const collection = qs.get("collection") || "";
      const bookId = qs.get("book_id") || "";
      const limit = Math.min(Number(qs.get("limit") || 2000), 5000);

      const meta = await getMeta(env, url.origin);
      const { tagMap } = await getWords(env, url.origin);
      const tagRow = tagMap.get(word) || { category: "", notes: "" };

      if (!bookId) await ensureAllBooks(env, url.origin);
      const targetBooks = meta.books.filter(b => {
        if (bookId) return b.id === Number(bookId);
        if (collection) return b.collection === collection;
        return true;
      });

      const occurrences = [];
      for (const bMeta of targetBooks) {
        if (occurrences.length >= limit) break;
        const bData = await getBook(env, url.origin, bMeta.id);
        for (let i = 0; i < bData.lines.length; i++) {
          const lineText = bData.lines[i];
          if (!lineText.includes(word)) continue;
          const tokens = tokenizeLine(lineText);
          if (!tokens.includes(word)) continue;
          occurrences.push({
            book_id: bMeta.id,
            collection: bMeta.collection,
            book_title: bMeta.title,
            filename: bMeta.filename,
            line_num: i + 1,
            line_text: lineText
          });
          if (occurrences.length >= limit) break;
        }
      }

      return jsonRes({
        word,
        category: tagRow.category,
        notes: tagRow.notes,
        occurrences
      });
    }

    if (path === "/api/book") {
      const bookId = Number(qs.get("book_id") || 0);
      const targetLine = Number(qs.get("line") || 0);
      const pageSize = Math.max(20, Math.min(Number(qs.get("page_size") || 120), 300));
      const bData = await getBook(env, url.origin, bookId);
      const totalLines = bData.lines.length;
      const totalPages = Math.max(1, Math.ceil(totalLines / pageSize));
      let page = targetLine > 0 ? Math.floor((targetLine - 1) / pageSize) + 1 : Number(qs.get("page") || 1);
      page = Math.max(1, Math.min(page, totalPages));
      const startIdx = (page - 1) * pageSize;
      const endIdx = Math.min(totalLines, startIdx + pageSize);
      const lines = [];
      for (let i = startIdx; i < endIdx; i++) {
        lines.push({ line_num: i + 1, text: bData.lines[i] });
      }
      return jsonRes({
        book_id: bookId,
        collection: bData.collection,
        title: bData.title,
        page,
        total_pages: totalPages,
        total_lines: totalLines,
        target_line: targetLine,
        lines
      });
    }

    if (path === "/api/proximity") {
      const rawA = (qs.get("group_a") || "").normalize("NFC");
      const rawB = (qs.get("group_b") || "").normalize("NFC");
      const termsA = expandEnglishTerms(rawA);
      const termsB = expandEnglishTerms(rawB);
      const window = Math.max(0, Math.min(Number(qs.get("window") || 10), 100));
      const collection = qs.get("collection") || "";
      const bookId = qs.get("book_id") || "";

      if (!termsA.length || !termsB.length) {
        return jsonRes({ matches: [], error: "Enter at least one term in both Group A and Group B." });
      }

      const meta = await getMeta(env, url.origin);
      if (!bookId) await ensureAllBooks(env, url.origin);
      const targetBooks = meta.books.filter(b => {
        if (bookId) return b.id === Number(bookId);
        if (collection) return b.collection === collection;
        return true;
      });

      let countA = 0;
      let countB = 0;
      const matches = [];
      const seenWindows = new Set();

      for (const bMeta of targetBooks) {
        const bData = await getBook(env, url.origin, bMeta.id);
        const linesA = [];
        const linesB = [];
        for (let i = 0; i < bData.lines.length; i++) {
          const txt = bData.lines[i];
          if (termsA.some(t => txt.includes(t))) linesA.push(i + 1);
          if (termsB.some(t => txt.includes(t))) linesB.push(i + 1);
        }
        countA += linesA.length;
        countB += linesB.length;

        if (matches.length >= 100 || !linesA.length || !linesB.length) continue;

        for (const la of linesA) {
          for (const lb of linesB) {
            if (Math.abs(la - lb) <= window) {
              const lo = Math.max(1, Math.min(la, lb) - 1);
              const hi = Math.min(bData.lines.length, Math.max(la, lb) + 1);
              const sig = `${bMeta.id}:${Math.floor(lo / 5)}`;
              if (seenWindows.has(sig)) continue;
              seenWindows.add(sig);
              const ctx = [];
              for (let ln = lo; ln <= hi; ln++) {
                ctx.push({ line_num: ln, line_text: bData.lines[ln - 1] });
              }
              matches.push({
                book_id: bMeta.id,
                collection: bMeta.collection,
                book_title: bMeta.title,
                line_a: la,
                line_b: lb,
                distance: Math.abs(la - lb),
                lines: ctx
              });
              if (matches.length >= 100) break;
            }
          }
          if (matches.length >= 100) break;
        }
      }

      return jsonRes({
        matches,
        count_a: countA,
        count_b: countB,
        terms_a: termsA,
        terms_b: termsB
      });
    }

    return jsonRes({ error: "Not found" }, 404);
  } catch (err) {
    return jsonRes({ error: String(err) }, 500);
  }
}
