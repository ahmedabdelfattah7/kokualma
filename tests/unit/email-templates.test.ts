import { describe, expect, it } from "vitest";
import {
  escapeHtml,
  formatOrderDate,
  renderCustomerOrderEmail,
  renderOwnerOrderEmail,
  type OrderEmailData,
} from "@/server/email";

function baseData(overrides: Partial<OrderEmailData> = {}): OrderEmailData {
  return {
    orderId: "01TESTORDER0000000000000001",
    orderNumber: "KA-1001",
    status: "pending",
    createdAt: 1790000000000,
    customerName: "Test Customer",
    customerPhone: "+201012345678",
    customerEmail: "customer@example.test",
    governorate: "Cairo",
    city: "Test City",
    address: "1 Test Street\nTest District",
    notes: "Leave at reception",
    subtotal: 195000,
    discountTotal: 0,
    shippingFee: 5000,
    total: 200000,
    couponCode: null,
    paymentMethod: "cod",
    paymentDestination: null,
    items: [
      { name: "TEST Primal", quantity: 2, unitPrice: 60000, lineTotal: 120000 },
      { name: "TEST Baron", quantity: 1, unitPrice: 75000, lineTotal: 75000 },
    ],
    storeName: "KUKO ALMA",
    siteUrl: "https://staging.example.test",
    adminOrderUrl: "https://staging.example.test/admin/orders/01TESTORDER0000000000000001",
    ...overrides,
  };
}

describe("escapeHtml", () => {
  it("escapes all HTML metacharacters", () => {
    expect(escapeHtml(`<script>alert("x") & 'y'</script>`)).toBe(
      "&lt;script&gt;alert(&quot;x&quot;) &amp; &#39;y&#39;&lt;/script&gt;",
    );
  });
});

describe("email templates", () => {
  it("renders the owner email with escaped HTML, totals, contact and admin link", () => {
    const data = baseData({
      customerName: `<script>alert("x")</script>`,
      address: "Line 1\nLine <b>2</b>",
      notes: "<b>note</b>",
      discountTotal: 15000,
      couponCode: "TEST15",
      total: 185000,
    });
    const rendered = renderOwnerOrderEmail(data);

    expect(rendered.subject).toBe("New order KA-1001 — KUKO ALMA");
    expect(rendered.html).toContain("&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt;");
    expect(rendered.html).not.toContain("<script>");
    expect(rendered.html).not.toContain("<b>2</b>");
    expect(rendered.html).not.toContain("<b>note</b>");
    expect(rendered.html).toContain("Line 1<br>Line &lt;b&gt;2&lt;/b&gt;");
    expect(rendered.html).toContain("&lt;b&gt;note&lt;/b&gt;");
    expect(rendered.html).toContain("TEST15");
    expect(rendered.html).toContain("−EGP 150");
    expect(rendered.html).toContain("EGP 1,850");
    expect(rendered.html).toContain(data.adminOrderUrl);
    expect(rendered.html).toContain("Open order in admin");

    expect(rendered.text).toContain(`<script>alert("x")</script>`);
    expect(rendered.text).toContain("Discount (TEST15): -EGP 150");
    expect(rendered.text).toContain(`Admin: ${data.adminOrderUrl}`);
    expect(rendered.text).toContain("Address: Line 1\nLine <b>2</b>");
  });

  it("omits discount and notes blocks when they are empty", () => {
    const rendered = renderOwnerOrderEmail(
      baseData({ notes: null, shippingFee: 0, total: 195000 }),
    );
    expect(rendered.html).not.toContain("Discount");
    expect(rendered.html).not.toContain("Notes:");
    expect(rendered.html).toContain("Free");
    expect(rendered.text).not.toContain("Discount");
    expect(rendered.text).not.toContain("Notes:");
  });

  it("renders the customer email with summary and COD note but no admin link", () => {
    const data = baseData({ customerName: `Test <Customer>` });
    const rendered = renderCustomerOrderEmail(data);

    expect(rendered.subject).toBe("Your KUKO ALMA order KA-1001");
    expect(rendered.html).toContain("Cash on delivery (COD)");
    expect(rendered.html).toContain("Test &lt;Customer&gt;");
    expect(rendered.html).toContain("EGP 2,000");
    expect(rendered.html).toContain("TEST Primal");
    expect(rendered.html).not.toContain(data.adminOrderUrl);
    expect(rendered.html).not.toContain("Open order in admin");
    expect(rendered.text).toContain("Cash on delivery (COD)");
    expect(rendered.text).toContain("Order number: KA-1001");
    expect(rendered.text).not.toContain(data.adminOrderUrl);
    expect(rendered.text).toContain("Notes: Leave at reception");
  });

  it("formats timestamps in Africa/Cairo", () => {
    const formatted = formatOrderDate(1790000000000);
    expect(formatted).toMatch(/\d{1,2} \w+ \d{4}/);
    expect(formatted).toMatch(/\d{2}:\d{2}/);
  });
});

describe("transfer payments", () => {
  it("tells the customer where to send money and the owner to check it", () => {
    const transfer = baseData({ paymentMethod: "instapay", paymentDestination: "test@fake" });
    expect(renderCustomerOrderEmail(transfer).text).toContain("to test@fake");
    expect(renderCustomerOrderEmail(transfer).text).not.toContain("Cash on delivery");
    expect(renderOwnerOrderEmail(transfer).text).toContain("Check that the money arrived");
  });
});
