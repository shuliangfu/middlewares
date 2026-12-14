/**
 * @module @dreamer/middlewares/i18n
 *
 * Middlewares package i18n: error messages and log messages for request-signature,
 * compression, security-headers, request-validator, csrf, error-handler,
 * performance-analyzer, static-files.
 *
 * Locale priority: request locale (ctx.locale, then ctx.req.locale /
 * ctx.request.locale, set e.g. by the plugins i18n middleware) when present,
 * then the package locale (setMiddlewaresLocale, otherwise detected from
 * LANGUAGE/LC_ALL/LANG), then en-US. A request locale that is present but not
 * zh-CN / en-US falls back to en-US. Only zh-CN and en-US are shipped.
 */

import {
  createI18n,
  type I18n,
  type TranslationData,
  type TranslationParams,
} from "@dreamer/i18n";
import { getEnv } from "@dreamer/runtime-adapter";
import enUS from "./locales/en-US.json" with { type: "json" };
import zhCN from "./locales/zh-CN.json" with { type: "json" };

export type Locale = "en-US" | "zh-CN";
export const DEFAULT_LOCALE: Locale = "en-US";

const MIDDLEWARES_LOCALES: Locale[] = ["en-US", "zh-CN"];
const LOCALE_DATA: Record<string, TranslationData> = {
  "en-US": enUS as TranslationData,
  "zh-CN": zhCN as TranslationData,
};

let middlewaresI18n: I18n | null = null;

/**
 * Detect locale from environment (LANGUAGE, LC_ALL, LANG).
 */
export function detectLocale(): Locale {
  const langEnv = getEnv("LANGUAGE") || getEnv("LC_ALL") || getEnv("LANG");
  if (!langEnv) return DEFAULT_LOCALE;
  const first = langEnv.split(/[:\s]/)[0]?.trim();
  if (!first) return DEFAULT_LOCALE;
  const match = first.match(/^([a-z]{2})[-_]([A-Z]{2})/i);
  if (match) {
    const normalized = `${match[1].toLowerCase()}-${
      match[2].toUpperCase()
    }` as Locale;
    if (MIDDLEWARES_LOCALES.includes(normalized)) return normalized;
  }
  const primary = first.substring(0, 2).toLowerCase();
  if (primary === "zh") return "zh-CN";
  if (primary === "en") return "en-US";
  return DEFAULT_LOCALE;
}

function initMiddlewaresI18n(): void {
  if (middlewaresI18n) return;
  const i18n = createI18n({
    defaultLocale: DEFAULT_LOCALE,
    fallbackBehavior: "default",
    locales: [...MIDDLEWARES_LOCALES],
    translations: LOCALE_DATA as Record<string, TranslationData>,
  });
  i18n.setLocale(detectLocale());
  middlewaresI18n = i18n;
}

initMiddlewaresI18n();

/**
 * Set middlewares package locale (affects $tr for subsequent calls).
 */
export function setMiddlewaresLocale(lang: Locale): void {
  initMiddlewaresI18n();
  if (middlewaresI18n) middlewaresI18n.setLocale(lang);
}

/**
 * Translate a key. Keys are under "middlewares.*" (e.g. middlewares.requestSignature.missingSignature).
 */
export function $tr(
  key: string,
  params?: TranslationParams,
  lang?: Locale,
): string {
  if (!middlewaresI18n) initMiddlewaresI18n();
  if (!middlewaresI18n) return key;
  if (lang !== undefined) {
    const prev = middlewaresI18n.getLocale();
    middlewaresI18n.setLocale(lang);
    try {
      return middlewaresI18n.t(key, params);
    } finally {
      middlewaresI18n.setLocale(prev);
    }
  }
  return middlewaresI18n.t(key, params);
}

/**
 * Normalize a locale-like string to zh-CN / en-US.
 * Returns undefined when the value is not a string or not supported.
 */
export function normalizeLocale(value: unknown): Locale | undefined {
  if (typeof value !== "string") return undefined;
  const first = value.trim();
  if (!first) return undefined;
  const match = first.match(/^([a-z]{2})[-_]([A-Z]{2})/i);
  if (match) {
    const normalized = `${match[1].toLowerCase()}-${
      match[2].toUpperCase()
    }` as Locale;
    if (MIDDLEWARES_LOCALES.includes(normalized)) return normalized;
  }
  if (!/^[a-z]{2}([-_].*)?$/i.test(first)) return undefined;
  const primary = first.substring(0, 2).toLowerCase();
  if (primary === "zh") return "zh-CN";
  if (primary === "en") return "en-US";
  return undefined;
}

function localeOf(value: unknown): unknown {
  if (!value || typeof value !== "object") return undefined;
  return (value as Record<string, unknown>).locale;
}

/**
 * Read the raw locale attached to a request context.
 * Order: ctx.locale, ctx.req.locale, ctx.request.locale.
 * Returns undefined when none is a non-empty string.
 */
export function getRequestLocale(ctx: unknown): string | undefined {
  if (!ctx || typeof ctx !== "object") return undefined;
  const c = ctx as Record<string, unknown>;
  for (const v of [c.locale, localeOf(c.req), localeOf(c.request)]) {
    if (typeof v === "string" && v.trim()) return v;
  }
  return undefined;
}

/** Current package locale (after init / setMiddlewaresLocale). */
export function getMiddlewaresLocale(): Locale {
  initMiddlewaresI18n();
  const cur = middlewaresI18n?.getLocale();
  return cur === "zh-CN" || cur === "en-US" ? cur : DEFAULT_LOCALE;
}

/**
 * Resolve locale for one request.
 * Request locale wins when present (unsupported -> en-US); otherwise the
 * package locale (setMiddlewaresLocale or LANGUAGE/LC_ALL/LANG, then en-US).
 */
export function resolveMiddlewaresLocale(ctx?: unknown): Locale {
  const raw = getRequestLocale(ctx);
  if (raw !== undefined) return normalizeLocale(raw) ?? DEFAULT_LOCALE;
  return getMiddlewaresLocale();
}

/**
 * Translate a key using the locale resolved for the given request context.
 */
export function $trCtx(
  ctx: unknown,
  key: string,
  params?: TranslationParams,
): string {
  return $tr(key, params, resolveMiddlewaresLocale(ctx));
}
