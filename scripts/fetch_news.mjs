import fs from "node:fs";
import { XMLParser } from "fast-xml-parser";

const MAX_ARTICLES_PER_FEED = 40;
const GLOBAL_CONCURRENCY = 6;
const MAX_PER_DOMAIN = 1;

const FEED_URLS = [
  // Yahoo!ニュース カテゴリ別RSS（記事数が多く更新頻度が高い）
  "https://news.yahoo.co.jp/rss/categories/domestic.xml",
  "https://news.yahoo.co.jp/rss/categories/world.xml",
  "https://news.yahoo.co.jp/rss/categories/business.xml",
  "https://news.yahoo.co.jp/rss/categories/entertainment.xml",
  "https://news.yahoo.co.jp/rss/categories/sports.xml",
  "https://news.yahoo.co.jp/rss/categories/it.xml",
  "https://news.yahoo.co.jp/rss/categories/science.xml",
  // Yahoo!ニュース トピックスRSS
  "https://news.yahoo.co.jp/rss/topics/top-picks.xml",
  "https://news.yahoo.co.jp/rss/topics/domestic.xml",
  "https://news.yahoo.co.jp/rss/topics/world.xml",
  "https://news.yahoo.co.jp/rss/topics/business.xml",
  "https://news.yahoo.co.jp/rss/topics/entertainment.xml",
  "https://news.yahoo.co.jp/rss/topics/sports.xml",
  "https://news.yahoo.co.jp/rss/topics/it.xml",
  "https://news.yahoo.co.jp/rss/topics/science.xml",
  // 政治・総合の無料高頻度ソース
  "https://assets.wor.jp/rss/rdf/sankei/politics.rdf",
  "https://www.fnn.jp/list/feed/rss",
  "https://assets.wor.jp/rss/rdf/ynnews/news.rdf",
  // livedoor ニュース
  "https://news.livedoor.com/topics/rss/top.xml",
  "https://news.livedoor.com/topics/rss/dom.xml",
  "https://news.livedoor.com/topics/rss/int.xml",
  "https://news.livedoor.com/topics/rss/eco.xml",
  "https://news.livedoor.com/topics/rss/ent.xml",
  "https://news.livedoor.com/topics/rss/spo.xml",
  // IT・経済・総合専門メディア
  "https://rss.itmedia.co.jp/rss/2.0/news_bursts.xml",
  "https://rss.itmedia.co.jp/rss/2.0/business.xml",
  "https://rss.itmedia.co.jp/rss/2.0/aiplus.xml",
  "https://rss.itmedia.co.jp/rss/2.0/netlab.xml",
  "https://toyokeizai.net/list/feed/rss",
  "https://jp.investing.com/rss/news.rss",
  "https://jp.investing.com/rss/news_95.rss",
  "https://jp.investing.com/rss/news_1062.rss",
  "https://manetatsu.com/rss20/index.rdf",
  "https://zai.diamond.jp/list/feed/rssfxnews",
  "https://bg-mania.jp/index.xml",
  "https://www.traicy.com/feed",
  "https://www.j-cast.com/index.xml",
  "https://b.hatena.ne.jp/hotentry/all.rss",
  "https://b.hatena.ne.jp/hotentry/social.rss",
  "https://b.hatena.ne.jp/hotentry/economics.rss",
  "https://b.hatena.ne.jp/hotentry/it.rss",
  "https://b.hatena.ne.jp/hotentry/entertainment.rss",
  "https://b.hatena.ne.jp/hotentry/game.rss",
  "https://b.hatena.ne.jp/hotentry/life.rss",
  "https://pc.watch.impress.co.jp/data/rss/1.0/pcw/feed.rdf",
  "https://internet.watch.impress.co.jp/data/rss/1.0/iw/feed.rdf",
  "https://forest.watch.impress.co.jp/data/rss/1.0/wf/feed.rdf",
  "https://game.watch.impress.co.jp/data/rss/1.0/gmw/feed.rdf",
  "https://gourmet.watch.impress.co.jp/data/rss/1.0/grw/feed.rdf",
  "https://travel.watch.impress.co.jp/data/rss/1.0/trw/feed.rdf",
  "https://car.watch.impress.co.jp/data/rss/1.0/car/feed.rdf",
  "https://kaden.watch.impress.co.jp/data/rss/1.0/kdw/feed.rdf",
  "https://www.watch.impress.co.jp/data/rss/1.0/ipw/feed.rdf",
  "https://www.gizmodo.jp/index.xml",
  "https://www.lifehacker.jp/feed/index.xml",
  "https://ascii.jp/rss.xml",
  "https://gigazine.net/news/rss_2.0/",
  "https://feeds.bbci.co.uk/japanese/rss.xml",
  "https://www.cnn.co.jp/rss/cnn/cnn.rdf",
  "https://www.4gamer.net/rss/index.xml",
  "https://automaton-media.com/feed/",
  "https://natalie.mu/comic/feed/news",
  "https://natalie.mu/eiga/feed/news",
  "https://natalie.mu/music/feed/news",
  "https://response.jp/rss/index.rdf",
  // 補助：Googleニュース検索RSS（政治・AI）
  "https://news.google.com/rss/search?q=%E6%94%BF%E6%B2%BB+OR+%E5%9B%BD%E4%BC%9A+OR+%E5%86%85%E9%96%A3+OR+%E9%81%B8%E6%8C%99&hl=ja&gl=JP&ceid=JP:ja",
  "https://news.google.com/rss/search?q=%E7%94%9F%E6%88%90AI+OR+ChatGPT+OR+Gemini+OR+Claude&hl=ja&gl=JP&ceid=JP:ja"
];

const xmlParser = new XMLParser({
  ignoreAttributes: false,
  attributeNamePrefix: "@_",
  textNodeName: "#text",
  trimValues: true,
  parseTagValue: false,
  isArray: (tagName) =>
    ["item", "entry", "link", "enclosure", "media:content", "media:thumbnail"].includes(
      String(tagName).toLowerCase()
    )
});

function getSourceLabel(url) {
  const map = [
    ["assets.wor.jp/rss/rdf/sankei", "産経ニュース"],
    ["assets.wor.jp/rss/rdf/ynnews", "47NEWS"],
    ["www.fnn.jp", "FNNプライムオンライン"],
    ["news.google.com", "Googleニュース"],
    ["bbci.co.uk", "BBC News 日本語"], ["cnn.co.jp", "CNN.co.jp"], ["j-cast.com", "J-CASTニュース"],
    ["netlab.xml", "ねとらぼ"], ["game.watch.impress", "GAME Watch"], ["automaton-media", "AUTOMATON"],
    ["forest.watch.impress", "窓の杜"], ["gourmet.watch.impress", "グルメ Watch"], ["travel.watch.impress", "トラベル Watch"],
    ["car.watch.impress", "Car Watch"], ["bg-mania.jp", "東京バーゲンマニア"], ["manetatsu.com", "マネーの達人"],
    ["investing.com", "Investing.com"], ["zai.diamond.jp", "ザイFX！"], ["toyokeizai.net", "東洋経済オンライン"],
    ["traicy.com", "TRAICY"], ["pc.watch.impress", "PC Watch"], ["internet.watch.impress", "INTERNET Watch"],
    ["kaden.watch.impress", "家電 Watch"], ["watch.impress", "Impress Watch"], ["lifehacker.jp", "ライフハッカー"],
    ["gizmodo.jp", "ギズモード"], ["ascii.jp", "ASCII.jp"], ["livedoor.com", "livedoor ニュース"],
    ["4gamer.net", "4Gamer.net"], ["natalie.mu/comic", "コミックナタリー"], ["natalie.mu/eiga", "映画ナタリー"],
    ["natalie.mu/music", "音楽ナタリー"], ["response.jp", "レスポンス"], ["aiplus", "ITmedia AI+"],
    ["itmedia.co.jp/rss/2.0/business", "ITmedia ビジネス"], ["itmedia", "ITmedia NEWS"],
    ["gigazine", "GIGAZINE"], ["hatena", "はてなニュース"], ["yahoo", "Yahoo!ニュース"]
  ];
  for (const [k, v] of map) if (url.includes(k)) return v;
  try { return new URL(url).hostname.replace(/^www\./, ""); } catch (_) { return "ニュース"; }
}

function getText(val) {
  if (val == null) return "";
  if (typeof val === "string" || typeof val === "number") return String(val).trim();
  if (Array.isArray(val)) return getText(val[0]);
  if (typeof val === "object") {
    if ("#text" in val) return String(val["#text"]).trim();
    if ("__cdata" in val) return String(val["__cdata"]).trim();
  }
  return "";
}

function decodeEntities(str) {
  if (!str) return "";
  return String(str)
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, "\"")
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&#x([0-9a-fA-F]+);/g, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .trim();
}

function stripHtml(str) {
  return decodeEntities(str).replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
}

function sanitizeHttpUrl(raw) {
  if (!raw || typeof raw !== "string") return null;
  try {
    const u = new URL(raw.trim());
    if (u.protocol === "http:" || u.protocol === "https:") return u.href;
  } catch (_) {}
  return null;
}

function parseSafeDate(rawStr) {
  const fallbackOld = Date.now() - 24 * 3600 * 1000;
  if (!rawStr) return fallbackOld;
  const cleaned = String(rawStr).trim();
  let ms = Date.parse(cleaned);
  if (Number.isNaN(ms)) {
    ms = Date.parse(cleaned.replace(" ", "T") + (cleaned.includes("+") || cleaned.endsWith("Z") ? "" : "+09:00"));
  }
  if (Number.isNaN(ms)) return fallbackOld;
  return Math.min(ms, Date.now());
}

function resolveRealPublisher(rawTitle, explicitSource, fallbackSource, feedUrl) {
  let cleanTitle = rawTitle.trim();
  let source = (explicitSource || "").trim();
  const isAggregator =
    feedUrl.includes("yahoo.co.jp") ||
    feedUrl.includes("hatena.ne.jp") ||
    feedUrl.includes("livedoor.com") ||
    feedUrl.includes("news.google.com");

  if (!source && isAggregator) {
    const parenMatch = cleanTitle.match(/[（(]([^（）()]{2,20})[）)]\s*$/);
    if (parenMatch) {
      source = parenMatch[1].trim();
      cleanTitle = cleanTitle.slice(0, parenMatch.index).trim();
    } else {
      const dashIdx = cleanTitle.lastIndexOf(" - ");
      if (dashIdx > 6 && cleanTitle.length - dashIdx <= 28) {
        source = cleanTitle.slice(dashIdx + 3).trim();
        cleanTitle = cleanTitle.slice(0, dashIdx).trim();
      }
    }
  }
  return { title: cleanTitle || rawTitle.trim(), sourceName: source || fallbackSource };
}

// Atom形式の複数<link>（rel="self" 等）を誤読しないように記事URLを抽出
function extractArticleLink(item) {
  const links = Array.isArray(item.link) ? item.link : item.link ? [item.link] : [];

  // 1. Atom: rel="alternate" または rel未指定の href を最優先
  for (const l of links) {
    if (l && typeof l === "object" && l["@_href"]) {
      const rel = String(l["@_rel"] || "").toLowerCase();
      if (!rel || rel === "alternate") {
        const safe = sanitizeHttpUrl(l["@_href"]);
        if (safe) return safe;
      }
    }
  }

  // 2. RSS 1.0 / 2.0: テキスト形式の <link>URL</link>
  for (const l of links) {
    const txt = getText(l);
    const safe = sanitizeHttpUrl(txt);
    if (safe) return safe;
  }

  // 3. その他の href（self / replies / edit / hub / enclosure は除外）
  const ignoredRels = new Set(["self", "replies", "edit", "hub", "enclosure", "via"]);
  for (const l of links) {
    if (l && typeof l === "object" && l["@_href"]) {
      const rel = String(l["@_rel"] || "").toLowerCase();
      if (!ignoredRels.has(rel)) {
        const safe = sanitizeHttpUrl(l["@_href"]);
        if (safe) return safe;
      }
    }
  }

  // 4. フォールバック: guid / id がURLの場合
  return sanitizeHttpUrl(getText(item.guid)) || sanitizeHttpUrl(getText(item.id)) || null;
}

function extractImageUrl(item, descRaw) {
  const mediaArrays = [item["media:thumbnail"], item["media:content"], item.enclosure];
  for (const arr of mediaArrays) {
    if (!arr) continue;
    const list = Array.isArray(arr) ? arr : [arr];
    for (const m of list) {
      if (m && typeof m === "object" && m["@_url"]) {
        const safe = sanitizeHttpUrl(m["@_url"]);
        if (safe) return safe;
      }
    }
  }
  const direct = sanitizeHttpUrl(getText(item["hatena:imageurl"])) || sanitizeHttpUrl(getText(item.image));
  if (direct) return direct;

  if (descRaw && descRaw.includes("<img")) {
    const m = descRaw.match(/<img[^>]+src=["']([^"']+)["']/i);
    if (m) return sanitizeHttpUrl(decodeEntities(m[1]));
  }
  return null;
}

function parseRssXml(xml, feedUrl) {
  const parsed = xmlParser.parse(xml);
  const rawItems =
    parsed?.rss?.channel?.item ||
    parsed?.["rdf:RDF"]?.item ||
    parsed?.RDF?.item ||
    parsed?.feed?.entry ||
    [];

  const items = Array.isArray(rawItems) ? rawItems : [rawItems];
  const fallbackSource = getSourceLabel(feedUrl);
  const articles = [];

  for (const item of items.slice(0, MAX_ARTICLES_PER_FEED)) {
    if (!item || typeof item !== "object") continue;

    const rawTitle = decodeEntities(getText(item.title));
    if (!rawTitle || rawTitle.includes("[PR]") || rawTitle.includes("【PR】") || rawTitle.startsWith("PR:")) {
      continue;
    }

    const safeLink = extractArticleLink(item);
    if (!safeLink) continue;

    const dateStr =
      getText(item.pubDate) ||
      getText(item["dc:date"]) ||
      getText(item.published) ||
      getText(item.updated) ||
      getText(item.date);

    const explicitSource = decodeEntities(
      getText(item.source) || getText(item["news:source"]) || getText(item["dc:publisher"])
    );

    const descRaw =
      getText(item.description) ||
      getText(item.summary) ||
      getText(item.content) ||
      getText(item["content:encoded"]);

    const resolved = resolveRealPublisher(rawTitle, explicitSource, fallbackSource, feedUrl);

    articles.push({
      title: resolved.title,
      desc: stripHtml(descRaw).slice(0, 120),
      link: safeLink,
      sourceName: resolved.sourceName,
      pubDateMillis: parseSafeDate(dateStr),
      imageUrl: extractImageUrl(item, descRaw)
    });
  }

  return articles;
}

function mergeArticles(newArticles, prevArticles) {
  const byLink = new Map();
  for (const a of newArticles) {
    if (a?.link && !byLink.has(a.link)) byLink.set(a.link, a);
  }
  for (const a of prevArticles) {
    if (a?.link && !byLink.has(a.link)) byLink.set(a.link, a);
  }
  return Array.from(byLink.values())
    .sort((a, b) => (b.pubDateMillis || 0) - (a.pubDateMillis || 0))
    .slice(0, MAX_ARTICLES_PER_FEED);
}

async function fetchOneWithRetry(url, retries = 1) {
  let lastStatus = null;
  let lastError = null;

  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(9000),
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; SmarterNewsBot/2.0)",
          "Accept": "application/rss+xml, application/atom+xml, application/xml, text/xml, */*"
        }
      });
      lastStatus = res.status;

      if (!res.ok) {
        lastError = `HTTP ${res.status}`;
      } else {
        const text = await res.text();
        try {
          const parsed = parseRssXml(text, url);
          if (parsed.length > 0) {
            return { ok: true, status: res.status, articles: parsed, error: null };
          }
          lastError = "Parsed 0 articles";
        } catch (parseErr) {
          lastError = `XML parse error: ${parseErr.message}`;
        }
      }
    } catch (err) {
      lastError = err.name === "TimeoutError" ? "Timeout" : String(err.message || err);
    }

    if (attempt < retries) {
      await new Promise((r) => setTimeout(r, 800));
    }
  }

  return { ok: false, status: lastStatus, articles: [], error: lastError };
}

function getHostname(url) {
  try { return new URL(url).hostname; } catch (_) { return "unknown"; }
}

async function main() {
  let prevData = {};
  try {
    if (fs.existsSync("news.json")) {
      prevData = JSON.parse(fs.readFileSync("news.json", "utf8")) || {};
    }
  } catch (_) {}

  const prevFeeds = prevData.feeds || {};
  const prevStatus = prevData.feedStatus || {};

  const feeds = {};
  const feedStatus = {};
  const failedUrls = [];

  let freshSuccessCount = 0;
  let availableFeedCount = 0;
  let staleFeedCount = 0;

  const queue = [...FEED_URLS];
  const domainInFlight = new Map();

  // 同一ドメインへの同時アクセスを制限しつつ並列取得
  const workers = Array.from({ length: GLOBAL_CONCURRENCY }, async () => {
    while (queue.length > 0) {
      let pickedIdx = -1;
      for (let i = 0; i < queue.length; i++) {
        const host = getHostname(queue[i]);
        if ((domainInFlight.get(host) || 0) < MAX_PER_DOMAIN) {
          pickedIdx = i;
          break;
        }
      }

      if (pickedIdx === -1) {
        await new Promise((r) => setTimeout(r, 150));
        continue;
      }

      const [url] = queue.splice(pickedIdx, 1);
      const host = getHostname(url);
      domainInFlight.set(host, (domainInFlight.get(host) || 0) + 1);

      try {
        const result = await fetchOneWithRetry(url, 1);
        const prevList = Array.isArray(prevFeeds[url]) ? prevFeeds[url] : [];

        if (result.ok && result.articles.length > 0) {
          const merged = mergeArticles(result.articles, prevList);
          feeds[url] = merged;
          freshSuccessCount++;
          availableFeedCount++;
          feedStatus[url] = {
            httpStatus: result.status,
            fetchedCount: result.articles.length,
            savedCount: merged.length,
            reusedPrev: false,
            error: null,
            lastSuccessAt: Date.now()
          };
        } else {
          failedUrls.push(url);
          if (prevList.length > 0) {
            feeds[url] = prevList.slice(0, MAX_ARTICLES_PER_FEED);
            staleFeedCount++;
            availableFeedCount++;
            feedStatus[url] = {
              httpStatus: result.status,
              fetchedCount: 0,
              savedCount: feeds[url].length,
              reusedPrev: true,
              error: result.error,
              lastSuccessAt: prevStatus[url]?.lastSuccessAt || prevData.updatedAt || null
            };
          } else {
            feedStatus[url] = {
              httpStatus: result.status,
              fetchedCount: 0,
              savedCount: 0,
              reusedPrev: false,
              error: result.error,
              lastSuccessAt: null
            };
          }
        }
      } finally {
        domainInFlight.set(host, Math.max(0, (domainInFlight.get(host) || 1) - 1));
      }
    }
  });

  await Promise.all(workers);

  const totalArticles = Object.values(feeds).reduce((sum, list) => sum + list.length, 0);

  const output = {
    updatedAt: Date.now(),
    successCount: freshSuccessCount, // 後方互換用
    freshSuccessCount,
    availableFeedCount,
    staleFeedCount,
    totalFeeds: FEED_URLS.length,
    totalArticles,
    failedUrls,
    feedStatus,
    feeds
  };

  fs.writeFileSync("news.json", JSON.stringify(output), "utf8");
  console.log(
    `Updated news.json: fresh=${freshSuccessCount}, stale=${staleFeedCount}, available=${availableFeedCount}/${FEED_URLS.length}, totalArticles=${totalArticles}`
  );
}

main();
