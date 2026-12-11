import { businessConfig } from "./config.js";

export function getSeason(date = new Date(), peakSeasonMonths = businessConfig.peakSeasonMonths) {
  return peakSeasonMonths.includes(date.getMonth() + 1) ? "peak" : "regular";
}

export function getSeasonLabel(season) {
  return season === "peak" ? "Peak season" : "Regular season";
}

export function getSeasonMonthNames(season, peakSeasonMonths = businessConfig.peakSeasonMonths) {
  const isPeak = season === "peak";
  return Array.from({ length: 12 }, (_, index) => index + 1)
    .filter((month) => peakSeasonMonths.includes(month) === isPeak)
    .map((month) => new Intl.DateTimeFormat("en-IN", { month: "long" }).format(new Date(2026, month - 1, 1)));
}

export function calculateEstimate({ sheets, sides, category, season, pricing = businessConfig.pricing }) {
  const validSheets = Number.isFinite(Number(sheets)) ? Math.max(0, Math.floor(Number(sheets))) : 0;
  const writtenPages = validSheets * (sides === "both" ? 2 : 1);
  const isPeak = season === "peak";
  const ratePerSheet = isPeak ? pricing.peakPerSheet : pricing.regularPerSheet;
  const urgencyFee = isPeak ? pricing.peakUrgencyFee : pricing.regularUrgencyFee;
  const priorityFee = isPeak ? pricing.peakPriorityFee : pricing.regularPriorityFee;
  const baseCharge = validSheets * ratePerSheet;

  if (category === "priority" && priorityFee == null) {
    return {
      billableSheets: validSheets,
      writtenPages,
      ratePerSheet,
      baseCharge,
      urgencyCharge: 0,
      priorityCharge: null,
      total: null,
      totalRange: null,
    };
  }

  const urgencyCharge = category === "urgent" ? urgencyFee : 0;
  const priorityCharge = category === "priority" ? priorityFee : 0;

  if (category === "priority" && typeof priorityFee === "object") {
    return {
      billableSheets: validSheets,
      writtenPages,
      ratePerSheet,
      baseCharge,
      urgencyCharge,
      priorityCharge,
      total: null,
      totalRange: {
        min: baseCharge + priorityFee.min,
        max: baseCharge + priorityFee.max,
      },
    };
  }

  return {
    billableSheets: validSheets,
    writtenPages,
    ratePerSheet,
    baseCharge,
    urgencyCharge,
    priorityCharge,
    total: baseCharge + urgencyCharge + priorityCharge,
    totalRange: null,
  };
}
