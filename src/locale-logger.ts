/**
 * @module @dreamer/middlewares/locale-logger
 *
 * Resolves the @dreamer/logger instance used by middlewares that write logs:
 * a Logger attached to the request context (ctx.logger) or held by a container
 * on the context (ctx.container -> "logger"), otherwise the @dreamer/logger
 * default logger. Avoids writing runtime logs through console directly.
 */

import { Logger, logger as defaultLogger } from "@dreamer/logger";

/** Minimal log sink used by middlewares (Logger satisfies it). */
export type MiddlewaresLogSink = Pick<
  Logger,
  "debug" | "info" | "warn" | "error"
>;

function isLoggerLike(value: unknown): value is MiddlewaresLogSink {
  if (value instanceof Logger) return true;
  if (!value || typeof value !== "object") return false;
  const v = value as Record<string, unknown>;
  return typeof v.warn === "function" && typeof v.error === "function";
}

/**
 * Resolve logger for a middleware. Pass the request ctx when available.
 */
export function resolveMiddlewaresLogger(ctx?: unknown): MiddlewaresLogSink {
  if (ctx && typeof ctx === "object") {
    const c = ctx as Record<string, unknown>;
    if (isLoggerLike(c.logger)) return c.logger;
    const container = c.container as
      | { has?: (key: string) => boolean; get?: (key: string) => unknown }
      | undefined;
    if (container && typeof container.has === "function") {
      try {
        if (container.has("logger")) {
          const raw = container.get?.("logger");
          if (isLoggerLike(raw)) return raw;
        }
      } catch {
        // container lookup failed; fall back to default logger
      }
    }
  }
  return defaultLogger;
}
