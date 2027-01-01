/**
 * CORS 中间件测试
 */

import { describe, expect, it } from "@dreamer/test";
import { cors } from "../src/cors.ts";
import { createTestContext } from "./helpers.ts";

describe("CORS 中间件", () => {
  describe("基础功能", () => {
    it("应该创建 CORS 中间件", () => {
      const middleware = cors();
      expect(typeof middleware).toBe("function");
    });

    it("应该处理 OPTIONS 预检请求", async () => {
      const middleware = cors();
      const request = new Request("http://localhost:8000/api", {
        method: "OPTIONS",
        headers: {
          "Origin": "http://localhost:3000",
          "Access-Control-Request-Method": "GET",
        },
      });
      const context = createTestContext(request);

      let nextCalled = false;
      await middleware(context, () => {
        nextCalled = true;

        return Promise.resolve();
      });

      expect(context.response?.status).toBe(204);
      expect(context.response?.headers.get("Access-Control-Allow-Origin")).toBe(
        "*",
      );
      expect(nextCalled).toBe(false); // OPTIONS 请求不应该调用 next
    });

    it("应该添加 CORS 头到响应", async () => {
      const middleware = cors();
      const request = new Request("http://localhost:8000/api", {
        method: "GET",
        headers: {
          "Origin": "http://localhost:3000",
        },
      });
      const context = createTestContext(request, new Response("OK"));

      await middleware(context, async () => {});

      expect(context.response?.headers.get("Access-Control-Allow-Origin")).toBe(
        "*",
      );
    });
  });

  describe("配置选项", () => {
    it("应该支持自定义 origin", async () => {
      const middleware = cors({
        origin: "http://localhost:3000",
      });
      const request = new Request("http://localhost:8000/api", {
        method: "GET",
        headers: {
          "Origin": "http://localhost:3000",
        },
      });
      const context = createTestContext(request, new Response("OK"));

      await middleware(context, async () => {});

      expect(context.response?.headers.get("Access-Control-Allow-Origin")).toBe(
        "http://localhost:3000",
      );
    });

    it("应该用 origin 数组白名单允许列出的源、拒绝未列出的源", async () => {
      const middleware = cors({
        origin: [
          "https://app.example.com",
          "https://admin.example.com",
        ],
      });

      const allowed = createTestContext(
        new Request("http://localhost:8000/api", {
          method: "GET",
          headers: { Origin: "https://admin.example.com" },
        }),
        new Response("OK"),
      );
      await middleware(allowed, async () => {});
      expect(allowed.response?.headers.get("Access-Control-Allow-Origin"))
        .toBe("https://admin.example.com");

      const denied = createTestContext(
        new Request("http://localhost:8000/api", {
          method: "GET",
          headers: { Origin: "https://evil.example" },
        }),
        new Response("OK"),
      );
      await middleware(denied, async () => {});
      expect(denied.response?.headers.get("Access-Control-Allow-Origin"))
        .toBeNull();
    });

    it("应该支持自定义方法", async () => {
      const middleware = cors({
        methods: ["GET", "POST"],
      });
      const request = new Request("http://localhost:8000/api", {
        method: "OPTIONS",
        headers: {
          "Origin": "http://localhost:3000",
          "Access-Control-Request-Method": "POST",
        },
      });
      const context = createTestContext(request);

      await middleware(context, async () => {});

      const allowMethods = context.response?.headers.get(
        "Access-Control-Allow-Methods",
      );
      expect(allowMethods).toContain("GET");
      expect(allowMethods).toContain("POST");
    });

    it("应该支持自定义允许的头部", async () => {
      const middleware = cors({
        allowedHeaders: ["Content-Type", "Authorization"],
      });
      const request = new Request("http://localhost:8000/api", {
        method: "OPTIONS",
        headers: {
          "Origin": "http://localhost:3000",
          "Access-Control-Request-Headers": "Content-Type,Authorization",
        },
      });
      const context = createTestContext(request);

      await middleware(context, async () => {});

      const allowHeaders = context.response?.headers.get(
        "Access-Control-Allow-Headers",
      );
      expect(allowHeaders).toContain("Content-Type");
      expect(allowHeaders).toContain("Authorization");
    });

    it("应该支持自定义凭证", async () => {
      const middleware = cors({
        credentials: true,
      });
      const request = new Request("http://localhost:8000/api", {
        method: "GET",
        headers: {
          "Origin": "http://localhost:3000",
        },
      });
      const context = createTestContext(request, new Response("OK"));

      await middleware(context, async () => {});

      expect(
        context.response?.headers.get("Access-Control-Allow-Credentials"),
      ).toBe("true");
    });

    it("应该支持自定义最大年龄", async () => {
      const middleware = cors({
        maxAge: 3600,
      });
      const request = new Request("http://localhost:8000/api", {
        method: "OPTIONS",
        headers: {
          "Origin": "http://localhost:3000",
        },
      });
      const context = createTestContext(request);

      await middleware(context, async () => {});

      expect(context.response?.headers.get("Access-Control-Max-Age")).toBe(
        "3600",
      );
    });

    it("没有要写的 CORS 头时不克隆响应", async () => {
      const middleware = cors({ origin: "https://app.example.com" });
      const original = new Response("OK", { status: 200 });
      const context = createTestContext(
        new Request("http://localhost:8000/api"),
        original,
      );

      await middleware(context, async () => {});

      expect(context.response).toBe(original);
    });

    it("反射具体 Origin 时带上 Vary", async () => {
      const middleware = cors({ origin: "https://app.example.com" });
      const context = createTestContext(
        new Request("http://localhost:8000/api", {
          headers: { Origin: "https://app.example.com" },
        }),
        new Response("OK"),
      );

      await middleware(context, async () => {});

      expect(context.response?.headers.get("Access-Control-Allow-Origin"))
        .toBe("https://app.example.com");
      expect(context.response?.headers.get("Vary")).toBe("Origin");
    });
  });
});
