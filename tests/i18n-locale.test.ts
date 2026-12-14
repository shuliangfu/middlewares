/**
 * 请求 locale 与默认语言优先级测试
 */

import { describe, expect, it } from "@dreamer/test";
import { bodyParser } from "../src/body-parser.ts";
import { resolveMiddlewaresLocale, setMiddlewaresLocale } from "../src/i18n.ts";
import { performanceAnalyzer } from "../src/performance-analyzer.ts";
import { createTestContext } from "./helpers.ts";

describe("middlewares 请求 locale", () => {
  it("ctx.locale 优先于包语言", () => {
    setMiddlewaresLocale("en-US");
    expect(resolveMiddlewaresLocale({ locale: "zh-CN" })).toBe("zh-CN");
    setMiddlewaresLocale("zh-CN");
    expect(resolveMiddlewaresLocale({ locale: "en-US" })).toBe("en-US");
  });

  it("支持 ctx.req.locale 与 ctx.request.locale", () => {
    setMiddlewaresLocale("en-US");
    expect(resolveMiddlewaresLocale({ req: { locale: "zh_CN" } })).toBe(
      "zh-CN",
    );
    expect(resolveMiddlewaresLocale({ request: { locale: "zh" } })).toBe(
      "zh-CN",
    );
  });

  it("请求 locale 不支持时回退 en-US，没有请求 locale 时用包语言", () => {
    setMiddlewaresLocale("zh-CN");
    expect(resolveMiddlewaresLocale({ locale: "fr-FR" })).toBe("en-US");
    expect(resolveMiddlewaresLocale({})).toBe("zh-CN");
    expect(resolveMiddlewaresLocale(undefined)).toBe("zh-CN");
  });

  it("body-parser 413 文案跟随 ctx.locale", async () => {
    setMiddlewaresLocale("en-US");
    const request = new Request("http://localhost:8000/api", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": String(2 * 1024 * 1024),
      },
      body: "{}",
    });
    const ctx = createTestContext(request) as unknown as Record<
      string,
      unknown
    >;
    ctx.locale = "zh-CN";
    await bodyParser()(
      ctx as never,
      async () => {},
    );
    const text = await (ctx.response as Response).text();
    expect(text).toBe("请求实体过大");
  });

  it("性能报告按 ctx.locale 输出英文", async () => {
    setMiddlewaresLocale("zh-CN");
    const request = new Request("http://localhost:8000/__performance");
    const ctx = createTestContext(request) as unknown as Record<
      string,
      unknown
    >;
    ctx.locale = "en-US";
    await performanceAnalyzer({ endpoint: "/__performance" })(
      ctx as never,
      async () => {},
    );
    const html = await (ctx.response as Response).text();
    expect(html).toContain("Performance Analysis Report");
    expect(html).toContain('lang="en-US"');
  });
});
