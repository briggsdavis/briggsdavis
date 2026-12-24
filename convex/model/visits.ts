// Works out where a visit came from and what it was made with.

type Campaign = { source?: string; medium?: string; campaign?: string }

// Matched against the end of a hostname, or the whole name when it has no dot.
const sites: Record<string, { name: string; channel: string }> = {}
const addSites = (channel: string, names: Record<string, string[]>) => {
  for (const [name, hosts] of Object.entries(names))
    for (const host of hosts) sites[host] = { name, channel }
}

addSites("Search", {
  Bing: ["bing.com", "bing"],
  DuckDuckGo: ["duckduckgo.com", "duckduckgo"],
  Yahoo: ["search.yahoo.com", "yahoo"],
  Ecosia: ["ecosia.org", "ecosia"],
  Brave: ["search.brave.com"],
  Baidu: ["baidu.com", "baidu"],
  Yandex: ["yandex.com", "yandex.ru", "ya.ru", "yandex"],
  Startpage: ["startpage.com"],
  Qwant: ["qwant.com"],
  Kagi: ["kagi.com"],
  Google: ["google", "com.google.android.googlequicksearchbox"],
})
addSites("AI assistants", {
  ChatGPT: ["chatgpt.com", "chat.openai.com", "chatgpt", "openai"],
  Claude: ["claude.ai", "claude"],
  Perplexity: ["perplexity.ai", "perplexity"],
  Gemini: ["gemini.google.com", "gemini"],
  Copilot: ["copilot.microsoft.com", "copilot"],
  DeepSeek: ["chat.deepseek.com"],
  Grok: ["grok.com"],
  "Meta AI": ["meta.ai"],
  Mistral: ["chat.mistral.ai"],
})
addSites("Social", {
  Instagram: ["instagram.com", "instagram", "ig", "com.instagram.android"],
  Facebook: ["facebook.com", "fb.com", "fb.me", "facebook", "fb", "com.facebook.katana"],
  LinkedIn: ["linkedin.com", "lnkd.in", "linkedin", "com.linkedin.android"],
  X: ["x.com", "twitter.com", "t.co", "twitter", "x"],
  TikTok: ["tiktok.com", "tiktok"],
  YouTube: ["youtube.com", "youtu.be", "youtube"],
  Reddit: ["reddit.com", "reddit", "com.reddit.frontpage"],
  Pinterest: ["pinterest.com", "pin.it", "pinterest"],
  Threads: ["threads.net", "threads.com", "threads"],
  Bluesky: ["bsky.app", "bluesky"],
  WhatsApp: ["whatsapp.com", "wa.me", "whatsapp", "com.whatsapp"],
  Telegram: ["telegram.org", "t.me", "telegram", "org.telegram.messenger"],
  Snapchat: ["snapchat.com", "snapchat"],
  Discord: ["discord.com", "discord"],
  Slack: ["slack.com", "slack", "com.slack"],
  "Hacker News": ["news.ycombinator.com"],
  Behance: ["behance.net"],
  Dribbble: ["dribbble.com"],
})
addSites("Email", {
  Gmail: ["mail.google.com", "com.google.android.gm"],
  Outlook: ["outlook.live.com", "outlook.office.com", "outlook.office365.com"],
  "Yahoo Mail": ["mail.yahoo.com"],
  "Proton Mail": ["mail.proton.me"],
})

function knownSite(name: string) {
  const parts = name
    .toLowerCase()
    .replace(/^www\./, "")
    .split(".")
  // The most specific name wins, so mail.google.com is not taken for Google search.
  for (let start = 0; start < parts.length; start++) {
    const candidate = parts.slice(start).join(".")
    if (parts.length > 1 && !candidate.includes(".")) break
    if (Object.hasOwn(sites, candidate)) return sites[candidate]
  }
  // Google search runs on a domain per country, such as google.co.uk. Its other products,
  // such as docs.google.com, are ordinary links.
  if (/^google\.(com|[a-z]{2}|com?\.[a-z]{2})$/.test(parts.join("."))) return sites.google
  return undefined
}

const paidMediums = /^(cpc|ppc|cpm|cpv|cpa|display|banner|retargeting|ads?|paid.*|.*[-_]paid)$/

export function classifySource(
  referrer: string | undefined,
  { source, medium, campaign }: Campaign,
  click: "google" | "facebook" | "bing" | undefined,
) {
  const site = source ? knownSite(source) : referrer ? knownSite(referrer) : undefined
  const clicked = click ? knownSite(click) : undefined
  const name = site?.name ?? source ?? clicked?.name ?? referrer?.replace(/^www\./, "")
  const kind = medium?.toLowerCase() ?? ""

  // Facebook adds its click ID to ordinary links too, so that one does not mean an ad.
  if (paidMediums.test(kind) || click === "google" || click === "bing")
    return { channel: "Paid ads", source: name ?? "Unknown ad" }
  if (/^e-?mail|^newsletter/.test(kind) || /^(newsletter|e-?mail)$/i.test(source ?? ""))
    return { channel: "Email", source: name ?? "Email" }
  if (site) return { channel: site.channel, source: site.name }
  if (kind.startsWith("social")) return { channel: "Social", source: name ?? "Social" }
  if (source || medium || campaign)
    return { channel: "Campaigns", source: name ?? "Unnamed campaign" }
  if (clicked) return { channel: clicked.channel, source: clicked.name }
  if (name) return { channel: "Other websites", source: name }
  // Typed addresses and bookmarks, but also apps and links that hide where they came from.
  return { channel: "Direct or unknown", source: "Direct or unknown" }
}

/** Whether a page belongs to the public site. The studio and its login pages never count. */
export const isPublicPath = (path: string) => !/^\/(admin|login|signup)(\/|$)/i.test(path)

export const isBot = (userAgent: string) =>
  userAgent.length < 20 ||
  // Chrome on an iPhone calls itself CriOS. Only a computer posing as one says Chrome.
  (/iPhone|iPod/.test(userAgent) && /Chrom(e|ium)\//.test(userAgent)) ||
  // The phone that Google's speed test poses as.
  userAgent.includes("moto g power (2022)) AppleWebKit") ||
  // Cubot is a phone brand.
  /(?<!cu)bot\b|(?<!cu)bot[/;]|crawl|spider|slurp|headless|lighthouse|pagespeed|gtmetrix|pingdom|uptime|monitor|preview|facebookexternalhit|embedly|curl|wget|python|java\/|go-http|axios|node-fetch|undici|okhttp|phantom|selenium|puppeteer|playwright|scrap|archiver|validator/i.test(
    userAgent,
  )

const firstMatch = (value: string, options: [RegExp, string][]) =>
  options.find(([pattern]) => pattern.test(value))?.[1] ?? "Other"

export function describeClient(userAgent: string, touch: boolean) {
  // iPads present themselves as Macs, but no Mac has a touch screen.
  const iPad = /iPad/.test(userAgent) || (touch && /Macintosh/.test(userAgent))
  const tablet = iPad || (/Android/.test(userAgent) && !/Mobile/.test(userAgent))

  return {
    device: tablet ? "Tablet" : /Mobi|iPhone|iPod|Android/.test(userAgent) ? "Phone" : "Computer",
    browser: firstMatch(userAgent, [
      [/Instagram/, "Instagram app"],
      [/FBAN|FBAV|FB_IAB/, "Facebook app"],
      [/LinkedInApp/, "LinkedIn app"],
      [/TikTok|musical_ly|Bytedance/i, "TikTok app"],
      [/Edg(e|A|iOS)?\//, "Edge"],
      [/OPR\/|OPT\/|Opera/, "Opera"],
      [/SamsungBrowser/, "Samsung Internet"],
      [/Firefox|FxiOS/, "Firefox"],
      [/DuckDuckGo|Ddg\//, "DuckDuckGo"],
      [/Chrome|CriOS|Chromium/, "Chrome"],
      [/Safari|AppleWebKit/, "Safari"],
    ]),
    system: iPad
      ? "iPadOS"
      : firstMatch(userAgent, [
          [/iPhone|iPod/, "iOS"],
          [/Android/, "Android"],
          [/Windows/, "Windows"],
          [/CrOS/, "ChromeOS"],
          [/Macintosh|Mac OS X/, "macOS"],
          [/Linux|X11/, "Linux"],
        ]),
  }
}
