/**
 * @module @dreamer/middlewares/request-id
 *
 * Request ID middleware. Assigns a unique ID per request for tracing and
 * debugging. Exports requestId and RequestIdOptions.
 */

import type { Middleware } from "@dreamer/middleware";
import type { HttpContext } from "@dreamer/server";

/**
 * Request ID 中间件的配置选项。
 *
 * 用于配置请求头名称、ID 生成方式、是否回写响应头及是否从请求头读取已有 ID。
 */
export interface RequestIdOptions {
  /** 请求/响应头名称，默认 "X-Request-ID" */
  headerName?: string;
  /** 是否在响应头中回写 Request ID，默认 true */
  includeInResponse?: boolean;
  /** 自定义 ID 生成函数；未提供则使用 crypto.randomUUID() */
  generateId?: () => string;
  /** 是否优先从请求头读取已有 ID（用于链路追踪串联），默认 true */
  readFromHeader?: boolean;
}

/**
 * 创建 Request ID 中间件。
 *
 * 为每个请求分配或读取唯一 ID，写入 ctx.state.requestId，并可选择回写响应头。
 *
 * @param options - 配置选项；未传则使用默认头名与 UUID 生成
 * @returns 符合 {@link Middleware} 的 Request ID 中间件
 *
 * @example
 * ```typescript
 * app.use(requestId());
 * app.use(requestId({ headerName: "X-Correlation-ID", includeInResponse: true }));
 * ```
 */
export function requestId(
  options: RequestIdOptions = {},
): Middleware<HttpContext> {
  const {
    headerName = "X-Request-ID",
    includeInResponse = true,
    generateId = () => globalThis.crypto.randomUUID(),
    readFromHeader = true,
  } = options;

  return async (ctx: HttpContext, next: () => Promise<void>): Promise<void> => {
    // 尝试从请求头中读取 Request ID（Request.headers 不可变，不能 set，后续从 ctx.state.requestId 获取）
    let requestId: string;
    if (readFromHeader) {
      const existingId = ctx.headers.get(headerName);
      if (existingId) {
        requestId = existingId;
      } else {
        requestId = generateId();
      }
    } else {
      requestId = generateId();
    }

    // 将 Request ID 统一存储在 ctx.state 下（供后续中间件和路由处理器使用）
    let stateObj = (ctx as Record<string, unknown>).state as
      | Record<string, unknown>
      | undefined;
    if (!stateObj) {
      stateObj = {};
      (ctx as Record<string, unknown>).state = stateObj;
    }
    stateObj.requestId = requestId;

    // 继续处理请求
    await next();

    // 在响应头中包含 Request ID（如果启用）。已经是同一个值时不克隆响应。
    if (includeInResponse && ctx.response) {
      if (ctx.response.headers.get(headerName) === requestId) {
        return;
      }
      const headers = new Headers(ctx.response.headers);
      headers.set(headerName, requestId);
      ctx.response = new Response(ctx.response.body, {
        status: ctx.response.status,
        statusText: ctx.response.statusText,
        headers,
      });
    }
  };
}
