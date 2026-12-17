import { describe, expect, it } from "vitest";
import {
  adminOrderUrl,
  parseEmailRecipients,
  resolveEmailConfig,
  stagingBlockReason,
} from "@/server/email";

describe("email config", () => {
  it("parses recipient lists, normalizes case, drops invalid and duplicates", () => {
    expect(
      parseEmailRecipients(" Owner@Example.test;owner@example.test\nsecond@example.test, bad "),
    ).toEqual(["owner@example.test", "second@example.test"]);
    expect(parseEmailRecipients("")).toEqual([]);
    expect(parseEmailRecipients("not-an-email")).toEqual([]);
  });

  it("resolves config with a safe default site URL and trimmed fields", () => {
    const config = resolveEmailConfig({ APP_ENV: " Staging ", SITE_URL: "https://x.test///" });
    expect(config).toEqual({
      appEnv: "staging",
      apiKey: "",
      from: "",
      replyTo: "",
      siteUrl: "https://x.test",
      stagingAllowlist: [],
    });
    expect(resolveEmailConfig({}).siteUrl).toBe("https://kukoalma.com");
  });

  it("blocks staging recipients unless allow-listed (case-insensitive, fail closed)", () => {
    const staging = resolveEmailConfig({
      APP_ENV: "staging",
      EMAIL_STAGING_ALLOWLIST: "Allowed@Example.test",
    });
    expect(stagingBlockReason(staging, "allowed@example.test")).toBeNull();
    expect(stagingBlockReason(staging, "real@customer.test")).toContain("EMAIL_STAGING_ALLOWLIST");

    const emptyStaging = resolveEmailConfig({ APP_ENV: "staging" });
    expect(stagingBlockReason(emptyStaging, "allowed@example.test")).toContain(
      "EMAIL_STAGING_ALLOWLIST",
    );

    const production = resolveEmailConfig({ APP_ENV: "production" });
    expect(stagingBlockReason(production, "real@customer.test")).toBeNull();
  });

  it("builds and encodes the admin order URL", () => {
    expect(adminOrderUrl("https://staging.example.test/", "01ABC")).toBe(
      "https://staging.example.test/admin/orders/01ABC",
    );
    expect(adminOrderUrl("https://x.test", "a/b c")).toBe("https://x.test/admin/orders/a%2Fb%20c");
  });
});
