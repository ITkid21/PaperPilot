import test from "node:test";
import assert from "node:assert/strict";
import { calculateEstimate, getSeason } from "../src/pricing.js";

test("regular-season price is the same for single- and both-sided sheets", () => {
  for (const category of ["basic", "urgent", "priority"]) {
    const oneSide = calculateEstimate({ sheets: 3, sides: "one", category, season: "regular" });
    const bothSides = calculateEstimate({ sheets: 3, sides: "both", category, season: "regular" });

    assert.equal(bothSides.total, oneSide.total);
    assert.equal(oneSide.billableSheets, 3);
    assert.equal(bothSides.writtenPages, 6);
  }
  assert.equal(calculateEstimate({ sheets: 3, sides: "one", category: "basic", season: "regular" }).total, 60);
  assert.equal(calculateEstimate({ sheets: 3, sides: "one", category: "urgent", season: "regular" }).total, 460);
  const priority = calculateEstimate({ sheets: 3, sides: "one", category: "priority", season: "regular" });
  assert.equal(priority.total, null);
  assert.equal(priority.urgencyCharge, 0);
});

test("peak-season pricing covers all booking categories", () => {
  const base = { sheets: 2, sides: "one", season: "peak" };

  assert.equal(calculateEstimate({ ...base, category: "basic" }).total, 50);
  assert.equal(calculateEstimate({ ...base, category: "urgent" }).total, 550);
  assert.deepEqual(calculateEstimate({ ...base, category: "priority" }), {
    billableSheets: 2,
    writtenPages: 2,
    ratePerSheet: 25,
    baseCharge: 50,
    urgencyCharge: 0,
    priorityCharge: { min: 500, max: 1000 },
    total: null,
    totalRange: { min: 550, max: 1050 },
  });
});

test("peak-season price is the same for single- and both-sided sheets", () => {
  for (const category of ["basic", "urgent", "priority"]) {
    const oneSide = calculateEstimate({ sheets: 2, sides: "one", category, season: "peak" });
    const bothSides = calculateEstimate({ sheets: 2, sides: "both", category, season: "peak" });

    assert.deepEqual(bothSides.totalRange, oneSide.totalRange);
    assert.equal(bothSides.total, oneSide.total);
    assert.equal(oneSide.billableSheets, 2);
    assert.equal(bothSides.writtenPages, 4);
  }
  assert.equal(calculateEstimate({ sheets: 2, sides: "both", category: "basic", season: "peak" }).total, 50);
  assert.equal(calculateEstimate({ sheets: 2, sides: "both", category: "urgent", season: "peak" }).total, 550);
  assert.deepEqual(
    calculateEstimate({ sheets: 2, sides: "both", category: "priority", season: "peak" }).totalRange,
    { min: 550, max: 1050 },
  );
});

test("season detection uses configured calendar months", () => {
  assert.equal(getSeason(new Date(2026, 3, 1)), "peak");
  assert.equal(getSeason(new Date(2026, 9, 1)), "regular");
  assert.equal(getSeason(new Date(2026, 10, 1)), "peak");
  assert.equal(getSeason(new Date(2026, 3, 1), [1, 2]), "regular");
  assert.equal(getSeason(new Date(2026, 0, 1), [1, 2]), "peak");
});

test("estimate uses updated admin pricing without changing the defaults", () => {
  const updatedPricing = {
    regularPerSheet: 30,
    peakPerSheet: 40,
    regularUrgencyFee: 200,
    peakUrgencyFee: 300,
    regularPriorityFee: null,
    peakPriorityFee: null,
  };

  assert.equal(calculateEstimate({
    sheets: 2,
    sides: "one",
    category: "urgent",
    season: "regular",
    pricing: updatedPricing,
  }).total, 260);
  assert.equal(calculateEstimate({ sheets: 2, sides: "one", category: "basic", season: "regular" }).total, 40);
});

test("invalid sheet counts do not produce negative or fractional pages", () => {
  assert.equal(calculateEstimate({ sheets: -4, sides: "both", category: "basic", season: "regular" }).writtenPages, 0);
  assert.equal(calculateEstimate({ sheets: 2.8, sides: "one", category: "basic", season: "regular" }).writtenPages, 2);
});
