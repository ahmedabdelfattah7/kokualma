import { expect, test } from "@playwright/test";

test("home page renders the prototype heading and no console errors", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (err) => errors.push(err.message));

  const response = await page.goto("/");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Luxury Extrait de Parfum Collection",
  );
  expect(errors).toEqual([]);
});
