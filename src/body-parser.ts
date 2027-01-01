/**
 * @module @dreamer/middlewares/body-parser
 *
 * Body parser middleware. Parses request body (JSON, URL-encoded form, text, raw)
 * and attaches to context. Exports bodyParser and BodyParserOptions.
 */

import type { Middleware } from "@dreamer/middleware";
import type { HttpContext } from "@dreamer/server";
import { $trCtx } from "./i18n.ts";

const textDecoder = new TextDecoder();

/** 跳过 `__proto__`，避免表单键走到 Object.prototype 的 setter。 */
function setOwnField<T>(
  target: Record<string, T>,
  key: string,
  value: T,
): void {
  if (key === "__proto__") return;
  target[key] = value;
}

/**
 * 按块读取正文，累计超过 limit 立刻取消，避免只看 Content-Length 时被分块请求绕过。
 * limit 为 undefined 时读完整个正文。返回 null 表示超出限制。
 */
async function readBodyLimited(
  request: Request,
  limit: number | undefined,
): Promise<Uint8Array | null> {
  const stream = request.body;
  if (!stream) return new Uint8Array();
  const reader = stream.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (!value || value.byteLength === 0) continue;
      total += value.byteLength;
      if (limit !== undefined && total > limit) {
        await reader.cancel();
        return null;
      }
      chunks.push(value);
    }
  } finally {
    try {
      reader.releaseLock();
    } catch {
      // cancel 之后锁可能已经释放
    }
  }
  const out = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    out.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return out;
}

function tooLarge(ctx: HttpContext): Response {
  return new Response(
    $trCtx(ctx, "middlewares.bodyParser.requestEntityTooLarge"),
    { status: 413 },
  );
}

/**
 * Body Parser 中间件的配置选项。
 *
 * 用于控制 JSON、URL-encoded、text、raw 等请求体的解析与大小限制。
 */
export interface BodyParserOptions {
  /** JSON 请求体解析选项；未配置则使用默认 limit 1MB */
  json?: {
    /** 最大 body 大小（字节），默认 1MB */
    limit?: number;
    /** 是否严格模式（仅接受数组和对象） */
    strict?: boolean;
  };
  /** application/x-www-form-urlencoded 表单解析选项 */
  urlencoded?: {
    /** 最大 body 大小（字节） */
    limit?: number;
    /** 是否扩展模式（暂未实现，保留接口） */
    extended?: boolean;
  };
  /** 文本请求体解析选项 */
  text?: {
    /** 最大 body 大小（字节） */
    limit?: number;
    /** 默认字符集 */
    defaultCharset?: string;
  };
  /** 原始二进制请求体解析选项 */
  raw?: {
    /** 最大 body 大小（字节） */
    limit?: number;
  };
}

/**
 * 创建 Body Parser 中间件。
 *
 * 根据 Content-Type 解析请求体为 JSON、表单、文本或原始 Buffer，并挂到 ctx.state.body。
 *
 * @param options - 各类型 body 的解析选项与大小限制；未传则使用默认 limit 1MB
 * @returns 符合 {@link Middleware} 的 body 解析中间件
 *
 * @example
 * ```typescript
 * app.use(bodyParser({ json: { limit: 1024 * 1024 } }));
 * ```
 */
export function bodyParser(
  options: BodyParserOptions = {},
): Middleware<HttpContext> {
  const {
    json = { limit: 1024 * 1024 }, // 默认 1MB
    urlencoded = { limit: 1024 * 1024 },
    text = { limit: 1024 * 1024 },
    raw = { limit: 1024 * 1024 },
  } = options;

  return async (ctx: HttpContext, next: () => Promise<void>): Promise<void> => {
    // 只处理有请求体的方法
    if (
      ctx.method === "GET" ||
      ctx.method === "HEAD" ||
      ctx.method === "OPTIONS"
    ) {
      await next();
      return;
    }

    const contentType = ctx.headers.get("Content-Type") || "";
    const contentLength = ctx.headers.get("Content-Length");
    const limit = getLimit(contentType, { json, urlencoded, text, raw });

    // Content-Length 已经超限时不必再读正文
    if (contentLength) {
      const size = parseInt(contentLength, 10);
      if (limit !== undefined && Number.isFinite(size) && size > limit) {
        ctx.response = tooLarge(ctx);
        return;
      }
    }

    try {
      if (contentType.includes("multipart/form-data")) {
        const formData = await ctx.request.formData();
        const data: Record<string, string | File> = {};
        for (const [key, value] of formData.entries()) {
          setOwnField(data, key, value);
        }
        ctx.body = data;
      } else {
        const bytes = await readBodyLimited(ctx.request, limit);
        if (bytes === null) {
          ctx.response = tooLarge(ctx);
          return;
        }
        if (contentType.includes("application/octet-stream")) {
          ctx.body = bytes.buffer;
        } else {
          const text = textDecoder.decode(bytes);
          if (contentType.includes("application/json")) {
            if (text) ctx.body = JSON.parse(text);
          } else if (
            contentType.includes("application/x-www-form-urlencoded")
          ) {
            if (text) {
              const params = new URLSearchParams(text);
              const formData: Record<string, string> = {};
              params.forEach((value, key) => {
                setOwnField(formData, key, value);
              });
              ctx.body = formData;
            }
          } else if (contentType.startsWith("text/")) {
            ctx.body = text;
          } else if (text) {
            ctx.body = text;
          }
        }
      }
    } catch {
      ctx.response = new Response(
        $trCtx(ctx, "middlewares.bodyParser.badRequest"),
        {
          status: 400,
        },
      );
      return;
    }

    await next();
  };
}

/**
 * 根据 Content-Type 获取大小限制
 *
 * @param contentType Content-Type 头
 * @param options Body Parser 选项
 * @returns 大小限制（字节）
 */
function getLimit(
  contentType: string,
  options: BodyParserOptions,
): number | undefined {
  if (contentType.includes("application/json")) {
    return options.json?.limit;
  }
  if (contentType.includes("application/x-www-form-urlencoded")) {
    return options.urlencoded?.limit;
  }
  if (contentType.startsWith("text/")) {
    return options.text?.limit;
  }
  if (contentType.includes("application/octet-stream")) {
    return options.raw?.limit;
  }
  return undefined;
}
