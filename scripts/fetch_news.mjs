import fs from "node:fs";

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
  return "ニュース";
}

function decodeEntities(str) {
  if (!str) return "";
  return str
    .replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1")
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
  if (!raw) return null;
  try {
    const u = new URL(raw.trim());
    if (u.protocol === "http:" || u.protocol === "https:") return u.href;
  } catch (_) {}
  return null;
}

function parseSafeDate(rawStr) {
  const fallbackOld = Date.now() - 24 * 3600 * 1000;
  if (!rawStr) return fallbackOld;
  const cleaned = rawStr.trim();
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

function extractTag(block, tagRegex) {
  const m = block.match(new RegExp(`<(${tagRegex})(?:\\s[^>]*)?>([\\s\\S]*?)<\\/\\1>`, "i"));
  return m ? decodeEntities(m[2]) : "";
}

function parseRssXml(xml, feedUrl) {
  const blocks = xml.match(/<(item|entry)(?:\s[^>]*)?>[\s\S]*?<\/\1>/gi) || [];
  const fallbackSource = getSourceLabel(feedUrl);
  const articles = [];

  for (const block of blocks.slice(0, 40)) {
    const rawTitle = extractTag(block, "title");
    if (!rawTitle || rawTitle.includes("[PR]") || rawTitle.includes("【PR】") || rawTitle.startsWith("PR:")) continue;

    let rawLink = extractTag(block, "link");
    if (!rawLink) {
      const hrefMatch = block.match(/<link[^>]+href=["']([^"']+)["']/i);
      if (hrefMatch) rawLink = decodeEntities(hrefMatch[1]);
    }
    const safeLink = sanitizeHttpUrl(rawLink);
    if (!safeLink) continue;

    const dateStr = extractTag(block, "pubDate|dc:date|date|updated|published");
    const explicitSource = extractTag(block, "source|news:source|dc:publisher");
    const descRaw = extractTag(block, "description|summary|content|content:encoded");
    const descSnippet = stripHtml(descRaw).slice(0, 120);

    let imageUrl = null;
    const mediaMatch = block.match(/<(?:enclosure|media:thumbnail|media:content|thumbnail)[^>]+url=["']([^"']+)["']/i);
    if (mediaMatch) imageUrl = sanitizeHttpUrl(decodeEntities(mediaMatch[1]));
    if (!imageUrl) {
      const imgTag = extractTag(block, "hatena:imageurl|image");
      if (imgTag) imageUrl = sanitizeHttpUrl(imgTag);
    }
    if (!imageUrl && descRaw.includes("<img")) {
      const m = descRaw.match(/<img[^>]+src=["']([^"']+)["']/i);
      if (m) imageUrl = sanitizeHttpUrl(decodeEntities(m[1]));
    }

    const resolved = resolveRealPublisher(rawTitle, explicitSource, fallbackSource, feedUrl);
    articles.push({
      title: resolved.title,
      desc: descSnippet,
      link: safeLink,
      sourceName: resolved.sourceName,
      pubDateMillis: parseSafeDate(dateStr),
      imageUrl
    });
  }
  return articles;
}

async function fetchOneWithRetry(url, retries = 1) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(url, {
        signal: AbortSignal.timeout(9000),
        headers: {
          "User-Agent": "Mozilla/5.0 (compatible; SmarterNewsBot/1.2)",
          "Accept": "application/rss+xml, application/xml, text/xml, */*"
        }
      });
      if (res.ok) {
        const text = await res.text();
        const parsed = parseRssXml(text, url);
        if (parsed.length > 0) return parsed;
      }
    } catch (_) {}
    if (attempt < retries) {
      await new Promise(r => setTimeout(r, 800));
    }
  }
  return [];
}

async function main() {
  let prevFeeds = {};
  try {
    if (fs.existsSync("news.json")) {
      prevFeeds = JSON.parse(fs.readFileSync("news.json", "utf8")).feeds || {};
    }
  } catch (_) {}

  const feeds = {};
  const failedUrls = [];
  let successCount = 0;

  const queue = [...FEED_URLS];
  const workers = Array.from({ length: 8 }, async () => {
    while (queue.length > 0) {
      const url = queue.shift();
      const articles = await fetchOneWithRetry(url, 1);
      if (articles.length > 0) {
        feeds[url] = articles;
        successCount++;
      } else {
        failedUrls.push(url);
        if (prevFeeds[url]?.length > 0) {
          feeds[url] = prevFeeds[url];
        }
      }
    }
  });
  await Promise.all(workers);

  const output = {
    updatedAt: Date.now(),
    successCount,
    totalFeeds: FEED_URLS.length,
    failedUrls,
    feeds
  };

  fs.writeFileSync("news.json", JSON.stringify(output), "utf8");
  console.log(`Updated news.json: ${successCount}/${FEED_URLS.length} feeds fetched. Failed: ${failedUrls.length}`);
}

main();
