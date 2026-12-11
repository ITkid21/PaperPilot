import { createClient } from "@supabase/supabase-js";

export const ADMIN_EMAIL = "jainatharv2006@gmail.com";
const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const supabase = supabaseUrl && supabaseAnonKey
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        autoRefreshToken: true,
        detectSessionInUrl: true,
        persistSession: true,
        storage: window.sessionStorage,
      },
    })
  : null;

export function settingsFromRow(row) {
  return {
    pricing: {
      regularPerSheet: row.regular_per_sheet,
      peakPerSheet: row.peak_per_sheet,
      regularUrgencyFee: row.regular_urgency_fee,
      peakUrgencyFee: row.peak_urgency_fee,
      regularPriorityFee: row.regular_priority_fee_min == null
        ? null
        : { min: row.regular_priority_fee_min, max: row.regular_priority_fee_max },
      peakPriorityFee: row.peak_priority_fee_min == null
        ? null
        : { min: row.peak_priority_fee_min, max: row.peak_priority_fee_max },
    },
    peakSeasonMonths: row.peak_season_months.map(Number),
    isSiteOffline: row.is_site_offline,
    offlineMessage: row.offline_message,
  };
}

export function settingsToRow(settings) {
  return {
    id: 1,
    regular_per_sheet: settings.pricing.regularPerSheet,
    peak_per_sheet: settings.pricing.peakPerSheet,
    regular_urgency_fee: settings.pricing.regularUrgencyFee,
    peak_urgency_fee: settings.pricing.peakUrgencyFee,
    regular_priority_fee_min: settings.pricing.regularPriorityFee?.min ?? null,
    regular_priority_fee_max: settings.pricing.regularPriorityFee?.max ?? null,
    peak_priority_fee_min: settings.pricing.peakPriorityFee?.min ?? null,
    peak_priority_fee_max: settings.pricing.peakPriorityFee?.max ?? null,
    peak_season_months: settings.peakSeasonMonths,
    is_site_offline: settings.isSiteOffline,
    offline_message: settings.offlineMessage,
    updated_at: new Date().toISOString(),
  };
}
