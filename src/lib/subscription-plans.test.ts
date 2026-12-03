import { test } from "node:test";
import { strict as assert } from "node:assert";
import { monthlySubscriptionPrice, ANNUAL_MONTHLY, ANNUAL_TOTAL } from "./subscription-plans";
test("monthly launch is R$39.90 for exactly three months", () => {
  assert.deepEqual([1, 2, 3].map(monthlySubscriptionPrice), [3990, 3990, 3990]);
});
test("monthly becomes R$49.90 from month four", () => {
  assert.equal(monthlySubscriptionPrice(4), 4990);
  assert.equal(monthlySubscriptionPrice(12), 4990);
});
test("annual remains R$39.90 per month", () => {
  assert.equal(ANNUAL_MONTHLY, 3990);
  assert.equal(ANNUAL_TOTAL, 47880);
});