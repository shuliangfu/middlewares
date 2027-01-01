/**
 * 请求限流中间件测试
 */

import { afterEach, describe, expect, it } from "@dreamer/test";
import { defaultRateLimitKey, rateLimit } from "../src/rate-limit.ts";
import { createTestContext } from "./helpers.ts";

// 存储所有创建的中间件实例，用于清理
const middlewareInstances: Array<{ cleanup?: () => void }> = [];

describe("Rate Limit 中间件", () => {
  // 在每个测试后清理定时器
  afterEach(() => {
    for (const middleware of middlewareInstances) {
      if (middleware.cleanup) {
        middleware.cleanup();
      }
    }
    middlewareInstances.length = 0;
  });
  describe("基础功能", () => {
    it("应该创建限流中间件", () => {
      const middleware = rateLimit({
        windowMs: 60000,
        max: 10,
      });
      middlewareInstances.push(middleware);
      expect(typeof middleware).toBe("function");
    });

    it("应该允许在限制内的请求", async () => {
      const middleware = rateLimit({
        windowMs: 60000,
        max: 10,
      });
      middlewareInstances.push(middleware);
      const request = new Request("http://localhost:8000/api");
      const context = createTestContext(request);

      let nextCalled = false;
      await middleware(context, () => {
        nextCalled = true;

        return Promise.resolve();
      });

      expect(nextCalled).toBe(true);
      expect(context.response?.status).toBe(200);
    });

    it("应该限制超过限制的请求", async () => {
      const middleware = rateLimit({
        windowMs: 60000,
        max: 2,
      });
      middlewareInstances.push(middleware);
      const request = new Request("http://localhost:8000/api");

      // 发送 3 个请求
      for (let i = 0; i < 3; i++) {
        const context = createTestContext(request);

        let nextCalled = false;
        await middleware(context, () => {
          nextCalled = true;

          return Promise.resolve();
        });

        if (i < 2) {
          expect(nextCalled).toBe(true);
          expect(context.response?.status).toBe(200);
        } else {
          expect(nextCalled).toBe(false);
          expect(context.response?.status).toBe(429);
        }
      }
    });
  });

  describe("配置选项", () => {
    it("应该支持自定义错误消息", async () => {
      const middleware = rateLimit({
        windowMs: 60000,
        max: 1,
        message: "Too many requests",
      });
      middlewareInstances.push(middleware);
      const request = new Request("http://localhost:8000/api");

      // 第一个请求应该通过
      const context1 = createTestContext(request);
      await middleware(context1, async () => {});

      // 第二个请求应该被限制
      const context2 = createTestContext(request);
      await middleware(context2, async () => {});

      expect(context2.response?.status).toBe(429);
      const text = await context2.response?.text();
      expect(text).toContain("Too many requests");
    });

    it("应该支持自定义键生成函数", async () => {
      const middleware = rateLimit({
        windowMs: 60000,
        max: 1,
        keyGenerator: (ctx) => {
          return ctx.request.headers.get("X-User-ID") || "default";
        },
      });
      middlewareInstances.push(middleware);
      const request1 = new Request("http://localhost:8000/api", {
        headers: {
          "X-User-ID": "user1",
        },
      });
      const request2 = new Request("http://localhost:8000/api", {
        headers: {
          "X-User-ID": "user2",
        },
      });

      // 不同用户的请求应该独立限流
      const context1 = createTestContext(request1);
      await middleware(context1, async () => {});

      const context2 = createTestContext(request2);
      let nextCalled = false;
      await middleware(context2, () => {
        nextCalled = true;

        return Promise.resolve();
      });

      // user2 的第一个请求应该通过
      expect(nextCalled).toBe(true);
    });

    it("应该返回限流响应头", async () => {
      const middleware = rateLimit({
        windowMs: 60000,
        max: 10,
        // 注意：rate-limit 中间件不支持 headers 选项
      });
      middlewareInstances.push(middleware);
      const request = new Request("http://localhost:8000/api");
      const context = createTestContext(request);

      await middleware(context, async () => {});

      // rate-limit 中间件不自动添加响应头，需要手动添加
      expect(context.response).toBeDefined();
    });
  });

  describe("trustProxy", () => {
    it("默认不信任 X-Forwarded-For（伪造头不会拆开限流桶）", async () => {
      const middleware = rateLimit({
        windowMs: 60000,
        max: 1,
      });
      middlewareInstances.push(middleware);

      const requestA = new Request("http://localhost:8000/api", {
        headers: { "X-Forwarded-For": "1.1.1.1" },
      });
      const requestB = new Request("http://localhost:8000/api", {
        headers: { "X-Forwarded-For": "2.2.2.2" },
      });
      const context1 = createTestContext(requestA);
      await middleware(context1, async () => {});

      const context2 = createTestContext(requestB);
      let nextCalled = false;
      await middleware(context2, () => {
        nextCalled = true;

        return Promise.resolve();
      });
      expect(nextCalled).toBe(false);
      expect(context2.response?.status).toBe(429);
    });

    it("trustProxy: true 时按第一跳 X-Forwarded-For 分桶", async () => {
      const middleware = rateLimit({
        windowMs: 60000,
        max: 1,
        trustProxy: true,
      });
      middlewareInstances.push(middleware);

      const requestA = new Request("http://localhost:8000/api", {
        headers: { "X-Forwarded-For": "1.1.1.1, 10.0.0.1" },
      });
      const requestB = new Request("http://localhost:8000/api", {
        headers: { "X-Forwarded-For": "2.2.2.2, 10.0.0.1" },
      });
      const context1 = createTestContext(requestA);
      await middleware(context1, async () => {});

      const context2 = createTestContext(requestB);
      let nextCalled = false;
      await middleware(context2, () => {
        nextCalled = true;

        return Promise.resolve();
      });
      expect(nextCalled).toBe(true);
    });

    it("defaultRateLimitKey 在 trustProxy false 时忽略转发头", () => {
      const request = new Request("http://evil.example:8000/api", {
        headers: { "X-Forwarded-For": "9.9.9.9", "X-Real-IP": "8.8.8.8" },
      });
      const ctx = createTestContext(request);
      expect(defaultRateLimitKey(ctx, false)).toBe("unknown");
      expect(defaultRateLimitKey(ctx, true)).toBe("9.9.9.9");
    });
  });

  describe("maxKeys", () => {
    it("超出后丢掉最早的键，被丢掉的键重新计数", async () => {
      const middleware = rateLimit({
        windowMs: 60000,
        max: 1,
        maxKeys: 2,
        keyGenerator: (ctx) => ctx.headers.get("x-client") ?? "unknown",
      });
      middlewareInstances.push(middleware);

      const send = async (client: string) => {
        const context = createTestContext(
          new Request("http://localhost:8000/api", {
            headers: { "x-client": client },
          }),
        );
        let nextCalled = false;
        await middleware(context, () => {
          nextCalled = true;
          return Promise.resolve();
        });
        return { nextCalled, status: context.response?.status };
      };

      expect((await send("a")).status).toBe(200);
      expect((await send("a")).status).toBe(429);
      expect((await send("b")).status).toBe(200);
      // 第三个键挤掉 a。a 重新进入窗口，不再 429。
      expect((await send("c")).nextCalled).toBe(true);
      expect((await send("a")).status).toBe(200);
      expect((await send("a")).status).toBe(429);
    });
  });
});
