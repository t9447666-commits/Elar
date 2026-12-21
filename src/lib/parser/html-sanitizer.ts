/**
 * Санитайзер HTML для Агента-парсера №26 (ELAR 2.0).
 * Очищает страницы от скрытых DOM-ханипотов, мусорных тегов и зачеркнутых старых цен,
 * канонизирует URL и защищает от бесконечной/фейковой пагинации.
 */

export interface SanitizedHtmlResult {
  visibleText: string;
  cleanedHtml: string;
  jsonLdBlocks: unknown[];
  nuxtData: unknown[] | null;
  removedHiddenBlocks: number;
}

const NOISE_URL_PARAMS = new Set([
  "utm_source",
  "utm_medium",
  "utm_campaign",
  "utm_term",
  "utm_content",
  "yclid",
  "gclid",
  "fbclid",
  "sid",
  "PHPSESSID",
  "sort",
  "order",
]);

/**
 * Извлекает JSON-LD и Nuxt SSR payload до зачистки скриптов,
 * затем вырезает скрытые ловушки и мусор из HTML.
 */
export function sanitizeHtmlForParser(rawHtml: string): SanitizedHtmlResult {
  const jsonLdBlocks: unknown[] = [];
  let nuxtData: unknown[] | null = null;

  // 1. Извлекаем структурированный JSON-LD
  const ldRegex =
    /<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;
  while ((match = ldRegex.exec(rawHtml)) !== null) {
    try {
      const parsed = JSON.parse(match[1].trim());
      jsonLdBlocks.push(parsed);
    } catch {
      // Игнорируем битый JSON-LD
    }
  }

  // 2. Извлекаем __NUXT_DATA__ при наличии
  const nuxtMatch =
    /<script[^>]*id=["']__NUXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i.exec(
      rawHtml
    );
  if (nuxtMatch?.[1]) {
    try {
      const parsed = JSON.parse(nuxtMatch[1].trim());
      if (Array.isArray(parsed)) {
        nuxtData = parsed;
      }
    } catch {
      nuxtData = null;
    }
  }

  // 3. Вырезаем технические теги (скрипты, стили, noscript, svg, комментарии)
  let cleaned = rawHtml
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<script[\s\S]*?<\/script>/gi, " ")
    .replace(/<style[\s\S]*?<\/style>/gi, " ")
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, " ")
    .replace(/<svg[\s\S]*?<\/svg>/gi, " ");

  // 4. Удаляем перечеркнутые старые цены
  cleaned = cleaned
    .replace(/<(s|del)\b[^>]*>[\s\S]*?<\/\1>/gi, " ")
    .replace(
      /<([a-z0-9]+)\b[^>]*class=["'][^"']*(?:old[-_]?price|price[-_]?old|crossed)[^"']*["'][^>]*>[\s\S]*?<\/\1>/gi,
      " "
    );

  // 5. Вырезаем скрытые DOM-элементы (CSS-ханипоты и невидимые блоки)
  let removedHiddenBlocks = 0;
  const hiddenPatterns = [
    /<([a-z0-9]+)\b[^>]*style=["'][^"']*(?:display\s*:\s*none|visibility\s*:\s*hidden|opacity\s*:\s*0(?:\.0+)?(?:\s*;|$)|font-size\s*:\s*0(?:px|em|rem)?|left\s*:\s*-\d{3,}px)[^"']*["'][^>]*>[\s\S]*?<\/\1>/gi,
    /<([a-z0-9]+)\b[^>]*(?:\bhidden\b|aria-hidden=["']true["'])[^>]*>[\s\S]*?<\/\1>/gi,
    /<([a-z0-9]+)\b[^>]*class=["'][^"']*(?:honeypot|d-none|visually-hidden|sr-only)[^"']*["'][^>]*>[\s\S]*?<\/\1>/gi,
  ];

  for (const rx of hiddenPatterns) {
    cleaned = cleaned.replace(rx, () => {
      removedHiddenBlocks += 1;
      return " ";
    });
  }

  const visibleText = cleaned
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/gi, " ")
    .replace(/&laquo;|&raquo;/gi, '"')
    .replace(/\s+/g, " ")
    .trim();

  return {
    visibleText,
    cleanedHtml: cleaned,
    jsonLdBlocks,
    nuxtData,
    removedHiddenBlocks,
  };
}

/**
 * Канонизирует URL, убирая трекинговые и шумные параметры (защита от дублей).
 */
export function canonicalizeUrl(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    for (const key of Array.from(u.searchParams.keys())) {
      if (NOISE_URL_PARAMS.has(key)) {
        u.searchParams.delete(key);
      }
    }
    u.hash = "";
    return u.toString();
  } catch {
    return rawUrl.trim();
  }
}

/**
 * Детектор фейковой или зацикленной пагинации:
 * если 2 страницы подряд вернули один и тот же набор SKU — стоп ветки.
 */
export class PaginationLoopGuard {
  private lastSignature = "";
  private repeatCount = 0;

  shouldStop(skus: string[]): boolean {
    if (skus.length === 0) {
      return true;
    }
    const sig = skus.slice(0, 10).join("|");
    if (sig === this.lastSignature) {
      this.repeatCount += 1;
    } else {
      this.lastSignature = sig;
      this.repeatCount = 0;
    }
    return this.repeatCount >= 1;
  }
}
