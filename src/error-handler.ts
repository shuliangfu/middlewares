/**
 * @module @dreamer/middlewares/error-handler
 *
 * Error handler middleware. Unified error handling, response formatting, and
 * logging. Exports errorHandler and ErrorHandlerOptions.
 */

import type { Logger } from "@dreamer/logger";
import { createLogger } from "@dreamer/logger";
import type { ErrorMiddleware } from "@dreamer/middleware";
import type { HttpContext, HttpError } from "@dreamer/server";
import { $trCtx } from "./i18n.ts";

/**
 * 错误处理中间件的配置选项。
 *
 * 用于配置 logger、是否开发模式、是否在响应中返回错误详情及自定义格式化。
 */
export interface ErrorHandlerOptions {
  /** 日志实例；未提供则使用 createLogger() 创建默认 logger */
  logger?: Logger;
  /** 是否为开发模式；为 true 时自动在响应中包含详细错误信息 */
  isDev?: boolean;
  /** 是否在响应体中包含错误详情（堆栈等）；生产环境建议 false */
  includeDetails?: boolean;
  /** 是否在开发模式下提供修复建议 */
  provideSuggestions?: boolean;
  /** 自定义错误到 HTTP 响应的格式化函数 */
  formatError?: (
    error: Error,
    ctx: HttpContext,
    isDev: boolean,
    includeDetails: boolean,
    provideSuggestions: boolean,
  ) => HttpError;
}

/**
 * 创建错误处理中间件。
 *
 * 捕获下游中间件与路由抛出的错误，记录日志并按配置格式化为统一 HTTP 错误响应。
 *
 * @param options - 错误处理配置；未传则使用默认 logger、非开发模式
 * @returns 符合 {@link ErrorMiddleware} 的错误处理中间件
 *
 * @example
 * ```typescript
 * app.useError(errorHandler({ includeDetails: false }));
 * app.useError(errorHandler({ isDev: true, provideSuggestions: true }));
 * ```
 */
export function errorHandler(
  options: ErrorHandlerOptions = {},
): ErrorMiddleware<HttpContext> {
  const {
    logger = createLogger(),
    isDev = false,
    provideSuggestions = false,
    includeDetails: explicitIncludeDetails,
    formatError = defaultFormatError,
  } = options;

  // 开发模式下自动包含详细信息
  const includeDetails = explicitIncludeDetails !== undefined
    ? explicitIncludeDetails
    : isDev;

  return async (
    ctx: HttpContext,
    error: Error,
    next: () => Promise<void>,
  ): Promise<void> => {
    // 记录错误日志（包含更多上下文信息）
    logger.error($trCtx(ctx, "middlewares.errorHandler.requestError"), {
      method: ctx.method,
      path: ctx.path,
      url: ctx.url.toString(),
      error: error.message,
      stack: error.stack,
      params: ctx.params,
      query: ctx.query,
      requestId: (ctx.state as any)?.requestId,
    });

    // 格式化错误响应
    const httpError = formatError(
      error,
      ctx,
      isDev,
      includeDetails,
      provideSuggestions,
    );

    // 设置错误信息到上下文
    ctx.error = httpError;

    // 创建错误响应
    const errorResponse: Record<string, unknown> = {
      error: {
        code: httpError.code || "INTERNAL_SERVER_ERROR",
        message: httpError.message,
        status: httpError.status,
        timestamp: httpError.timestamp,
      },
    };

    // 如果允许，添加错误详情
    if (includeDetails && httpError.details) {
      (errorResponse.error as Record<string, unknown>).details =
        httpError.details;
    }

    ctx.response = new Response(
      JSON.stringify(errorResponse, null, isDev ? 2 : 0),
      {
        status: httpError.status,
        headers: { "Content-Type": "application/json" },
      },
    );

    await next();
  };
}

/**
 * 默认错误格式化函数
 *
 * @param error 错误对象
 * @param ctx HTTP 上下文
 * @param isDev 是否为开发模式
 * @param includeDetails 是否包含详细信息
 * @param provideSuggestions 是否提供修复建议
 * @returns HTTP 错误对象
 */
function defaultFormatError(
  error: Error,
  ctx: HttpContext,
  isDev: boolean,
  includeDetails: boolean,
  provideSuggestions: boolean,
): HttpError {
  // 尝试从错误中提取状态码
  let status = 500;
  let code = "INTERNAL_SERVER_ERROR";

  // 检查是否是已知的 HTTP 错误
  if ((error as any).status) {
    status = (error as any).status;
  }
  if ((error as any).code) {
    code = (error as any).code;
  }

  // 构建错误详情
  const details: Record<string, unknown> = {};

  if (includeDetails) {
    // 错误堆栈
    if (error.stack) {
      details.stack = error.stack;
    }

    // 开发模式下添加更多上下文信息
    if (isDev) {
      details.context = {
        method: ctx.method,
        path: ctx.path,
        url: ctx.url.toString(),
        params: ctx.params || {},
        query: ctx.query || {},
        headers: Object.fromEntries(ctx.headers.entries()),
        requestId: (ctx.state as any)?.requestId,
      };

      // 提供修复建议
      if (provideSuggestions) {
        details.suggestions = generateErrorSuggestions(error, ctx);
      }
    }
  }

  return {
    status,
    message: error.message ||
      $trCtx(ctx, "middlewares.errorHandler.internalServerError"),
    code,
    timestamp: new Date().toISOString(),
    details: includeDetails && Object.keys(details).length > 0
      ? details
      : undefined,
  };
}

/**
 * 生成错误修复建议
 *
 * @param error 错误对象
 * @param ctx HTTP 上下文
 * @returns 修复建议数组
 */
function generateErrorSuggestions(
  error: Error,
  ctx: HttpContext,
): string[] {
  const suggestions: string[] = [];
  const errorMessage = error.message.toLowerCase();
  const errorStack = error.stack || "";

  // 常见错误建议
  if (
    errorMessage.includes("cannot read") || errorMessage.includes("undefined")
  ) {
    suggestions.push($trCtx(ctx, "middlewares.errorHandler.suggestionInit"));
    suggestions.push(
      $trCtx(ctx, "middlewares.errorHandler.suggestionOptionalChain"),
    );
  }

  if (errorMessage.includes("not found") || errorMessage.includes("404")) {
    suggestions.push(
      $trCtx(ctx, "middlewares.errorHandler.suggestionPath", {
        path: ctx.path,
      }),
    );
    suggestions.push($trCtx(ctx, "middlewares.errorHandler.suggestionRoute"));
  }

  if (errorMessage.includes("permission") || errorMessage.includes("access")) {
    suggestions.push(
      $trCtx(ctx, "middlewares.errorHandler.suggestionPermission"),
    );
    suggestions.push($trCtx(ctx, "middlewares.errorHandler.suggestionAccess"));
  }

  if (errorMessage.includes("timeout")) {
    suggestions.push($trCtx(ctx, "middlewares.errorHandler.suggestionTimeout"));
    suggestions.push($trCtx(ctx, "middlewares.errorHandler.suggestionNetwork"));
  }

  if (errorStack.includes("async") || errorStack.includes("await")) {
    suggestions.push($trCtx(ctx, "middlewares.errorHandler.suggestionAwait"));
    suggestions.push($trCtx(ctx, "middlewares.errorHandler.suggestionPromise"));
  }

  if (errorMessage.includes("json") || errorMessage.includes("parse")) {
    suggestions.push(
      $trCtx(ctx, "middlewares.errorHandler.suggestionBodyFormat"),
    );
    suggestions.push(
      $trCtx(ctx, "middlewares.errorHandler.suggestionContentType"),
    );
  }

  // 如果没有特定建议，提供通用建议
  if (suggestions.length === 0) {
    suggestions.push($trCtx(ctx, "middlewares.errorHandler.suggestionStack"));
    suggestions.push($trCtx(ctx, "middlewares.errorHandler.suggestionLogic"));
    suggestions.push($trCtx(ctx, "middlewares.errorHandler.suggestionDeps"));
  }

  return suggestions;
}
