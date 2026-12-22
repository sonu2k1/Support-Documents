/**
 * Safe, lightweight, zero-cost website content fetcher for A2P 10DLC research.
 * Used server-side only to give AI real context about a company's services
 * before generating Business Use-cases, Opt-In text, and Sample Messages.
 */

function isPrivateOrLocalHostname(hostname: string): boolean {
  const h = hostname.toLowerCase().trim();
  if (
    h === "localhost" ||
    h === "127.0.0.1" ||
    h === "0.0.0.0" ||
    h === "::1" ||
    h.endsWith(".local") ||
    h.endsWith(".internal")
  ) {
    return true;
  }

  // Block private IPv4 ranges
  const ipv4Match = h.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (ipv4Match) {
    const a = Number(ipv4Match[1]);
    const b = Number(ipv4Match[2]);
    if (a === 10 || a === 127 || a === 0) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
  }

  return false;
}

function decodeEntities(input: string): string {
  return input
    .replace(/&nbsp;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_, code) => {
      const n = Number(code);
      return Number.isFinite(n) && n >= 32 && n <= 126
        ? String.fromCharCode(n)
        : " ";
    });
}

function cleanText(htmlFragment: string): string {
  return decodeEntities(htmlFragment.replace(/<[^>]+>/g, " "))
    .replace(/\s+/g, " ")
    .trim();
}

export interface WebsiteResearchResult {
  url: string;
  summary: string;
}

export async function fetchWebsiteSummary(
  rawUrl?: string,
  timeoutMs: number = 4500
): Promise<WebsiteResearchResult | null> {
  if (!rawUrl || !rawUrl.trim()) return null;

  let normalized = rawUrl.trim();
  if (!/^https?:\/\//i.test(normalized)) {
    normalized = `https://${normalized}`;
  }

  let parsed: URL;
  try {
    parsed = new URL(normalized);
  } catch {
    return null;
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    return null;
  }
  if (isPrivateOrLocalHostname(parsed.hostname)) {
    return null;
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const res = await fetch(parsed.toString(), {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent":
          "Mozilla/5.0 (compatible; EmitrrComplianceBot/1.0; +https://emitrr.com)",
        Accept: "text/html,application/xhtml+xml;q=0.9,*/*;q=0.5",
        "Accept-Language": "en-US,en;q=0.9",
      },
    });

    if (!res.ok) return null;

    const contentType = res.headers.get("content-type") || "";
    if (!/text\/html|application\/xhtml\+xml/i.test(contentType)) {
      return null;
    }

    const html = (await res.text()).slice(0, 180_000);
    if (!html) return null;

    // Extract title
    const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
    const title = titleMatch ? cleanText(titleMatch[1]).slice(0, 200) : "";

    // Extract meta description / og:description
    const metaDescMatch =
      html.match(
        /<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i
      ) ||
      html.match(
        /<meta[^>]+content=["']([^"']+)["'][^>]+name=["']description["']/i
      ) ||
      html.match(
        /<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i
      );
    const metaDesc = metaDescMatch
      ? cleanText(metaDescMatch[1]).slice(0, 400)
      : "";

    // Strip non-content tags before extracting headings & body copy
    const stripped = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
      .replace(/<svg[\s\S]*?<\/svg>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ");

    // Extract up to 10 meaningful headings (h1, h2, h3)
    const headings: string[] = [];
    const headingRegex = /<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/gi;
    let hMatch: RegExpExecArray | null;
    while ((hMatch = headingRegex.exec(stripped)) !== null && headings.length < 10) {
      const text = cleanText(hMatch[1]);
      if (text.length >= 4 && text.length <= 140 && !headings.includes(text)) {
        headings.push(text);
      }
    }

    // Extract clean visible body copy
    const bodyMatch = stripped.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    const bodyText = cleanText(bodyMatch ? bodyMatch[1] : stripped).slice(0, 1800);

    const parts: string[] = [];
    if (title) parts.push(`Page Title: ${title}`);
    if (metaDesc) parts.push(`Meta Description: ${metaDesc}`);
    if (headings.length > 0) parts.push(`Key Headings: ${headings.join(" | ")}`);
    if (bodyText) parts.push(`Page Excerpt: ${bodyText}`);

    const summary = parts.join("\n").trim();
    if (summary.length < 40) return null;

    return {
      url: parsed.toString(),
      summary: summary.slice(0, 2600),
    };
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}
