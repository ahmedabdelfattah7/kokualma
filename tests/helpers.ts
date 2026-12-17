import { env } from "cloudflare:test";
import { createDb, type Database } from "@/db";
import {
  categories,
  counters,
  emailLogs,
  orderItems,
  orders,
  products,
  settings,
  shippingZones,
} from "@/db/schema";
import { checkoutRequestSchema, type CheckoutRequest } from "@/lib/schemas/checkout";
import { ORDER_COUNTER } from "@/server/services/checkout";

export const TEST_NOW = 1766000000000;

export const IDS = {
  category: "01TEST000000000000000000C1",
  primal: "01TEST00000000000000000001", // price 750, sale 600, stock 5
  baron: "01TEST00000000000000000002", // price 750, no sale, stock 1
  soldOut: "01TEST00000000000000000003", // price 800, sale 700, stock 0
  inactive: "01TEST00000000000000000004", // inactive
} as const;

export function testDb(): Database {
  return createDb(env.DB);
}

/** Obviously fake fixture for checkout/API tests (separate from the real catalogue seed). */
export async function seedTestData(db: Database): Promise<void> {
  // Storage is isolated per test file, so reset explicitly before each test.
  await db.delete(emailLogs);
  await db.delete(orderItems);
  await db.delete(orders);
  await db.delete(products);
  await db.delete(categories);
  await db.delete(shippingZones);
  await db.delete(counters);
  await db.delete(settings);

  await db.insert(categories).values({
    id: IDS.category,
    name: "TEST Men",
    slug: "test-men",
    sortOrder: 1,
    isActive: true,
    createdAt: TEST_NOW,
    updatedAt: TEST_NOW,
  });

  await db.insert(products).values([
    {
      id: IDS.primal,
      categoryId: IDS.category,
      name: "TEST Primal",
      slug: "test-primal",
      inspiredBy: "TEST Sauvage",
      description: "Fake prototype product.",
      price: 75000,
      salePrice: 60000,
      stock: 5,
      isFeatured: true,
      isActive: true,
      sortOrder: 1,
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
    },
    {
      id: IDS.baron,
      categoryId: IDS.category,
      name: "TEST Baron",
      slug: "test-baron",
      inspiredBy: "TEST Marbert Man",
      description: "Fake prototype product.",
      price: 75000,
      salePrice: null,
      stock: 1,
      isFeatured: false,
      isActive: true,
      sortOrder: 2,
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
    },
    {
      id: IDS.soldOut,
      categoryId: IDS.category,
      name: "TEST Sold Out",
      slug: "test-sold-out",
      inspiredBy: "TEST None",
      description: "Fake prototype product.",
      price: 80000,
      salePrice: 70000,
      stock: 0,
      isFeatured: false,
      isActive: true,
      sortOrder: 3,
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
    },
    {
      id: IDS.inactive,
      categoryId: IDS.category,
      name: "TEST Inactive",
      slug: "test-inactive",
      inspiredBy: "TEST Inactive",
      description: "Fake prototype product.",
      price: 50000,
      salePrice: null,
      stock: 10,
      isFeatured: false,
      isActive: false,
      sortOrder: 4,
      createdAt: TEST_NOW,
      updatedAt: TEST_NOW,
    },
  ]);

  await db.insert(shippingZones).values([
    { id: "01TEST000000000000000000Z1", governorate: "Cairo", fee: 5000, isActive: true },
    { id: "01TEST000000000000000000Z2", governorate: "Giza", fee: 5000, isActive: true },
    { id: "01TEST000000000000000000Z3", governorate: "TEST Null Fee", fee: null, isActive: true },
    {
      id: "01TEST000000000000000000Z4",
      governorate: "TEST Inactive Zone",
      fee: 6000,
      isActive: false,
    },
  ]);

  await db.insert(counters).values({ name: ORDER_COUNTER, value: 1000 });
  await db.insert(settings).values({
    key: "free_shipping_threshold",
    value: "300000",
    updatedAt: TEST_NOW,
  });
}

interface InputOverrides {
  idempotencyKey?: string;
  expectedTotal?: number;
  items?: CheckoutRequest["items"];
  customer?: Partial<CheckoutRequest["customer"]>;
}

export function makeCheckoutInput(overrides: InputOverrides = {}): CheckoutRequest {
  return checkoutRequestSchema.parse({
    idempotencyKey: overrides.idempotencyKey ?? "test-idempotency-key-0001",
    expectedTotal: overrides.expectedTotal ?? 200000,
    items: overrides.items ?? [
      { productId: IDS.primal, quantity: 2 },
      { productId: IDS.baron, quantity: 1 },
    ],
    customer: {
      name: "Test Customer",
      phone: "01012345678",
      governorate: "Cairo",
      city: "Test City",
      address: "1 Test Street, Test District",
      ...overrides.customer,
    },
  });
}
