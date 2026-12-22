import test from "node:test";
import assert from "node:assert/strict";
import { todayISO, isExpiredPackage } from "../src/lib/routes.js";

for (const [last, before, after] of [
  ["2026-12-22", "2026-12-22T22:59:59Z", "2026-12-22T23:00:00Z"],
  ["2027-10-17", "2027-10-17T21:59:59Z", "2027-10-17T22:00:00Z"],
]) {
  test(`Last departure remains available through ${last} in Madrid`, () => {
    const trip = { validUntil: last };
    assert.equal(todayISO(new Date(before)), last);
    assert.equal(isExpiredPackage(trip, todayISO(new Date(before))), false);
    assert.equal(isExpiredPackage(trip, todayISO(new Date(after))), true);
    assert.equal(isExpiredPackage({}, todayISO(new Date(after))), false);
  });
}
