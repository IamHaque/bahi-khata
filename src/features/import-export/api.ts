import { supabase } from "@/lib/supabase";
import { toAppError } from "@/lib/AppError";
import { readAllPages } from "@/lib/readAllPages";
import type { RecordedEntry } from "./matchImport";

// S-38 — the import feature's server calls: what the preview matches
// against — the recorded entries in the file's dates, and every
// customer of THIS business (archived included: an archived match is a
// row error, never a silent skip) — and the ONE atomic import RPC
// (migration 0008) that either imports the whole file or nothing at all.

async function guard<T>(fn: () => Promise<T>): Promise<T> {
  try {
    return await fn();
  } catch (err) {
    throw toAppError(err);
  }
}

export interface ImportCustomer {
  id: string;
  name: string;
  phone: string | null;
  /** Non-null = archived: rows matching this person are errors. */
  archived_at: string | null;
}

/**
 * Every customer of the business for the import's name+phone matching.
 * Archived rows are included on purpose (their matches must be
 * reported, not imported); deleted rows are gone for good. Oldest
 * first, because import_history picks the oldest match.
 */
export async function getImportCustomers(
  businessId: string,
): Promise<ImportCustomer[]> {
  return guard(() =>
    readAllPages<ImportCustomer>((from, to) =>
      supabase
        .from("customers")
        .select("id, name, phone, archived_at", { count: "exact" })
        .eq("business_id", businessId)
        .is("deleted_at", null)
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
    ),
  );
}

/**
 * Recorded entries from `start` up to, not including, `end`, of every
 * status and source: a voided or hand-typed entry is still recorded.
 */
export async function getRecordedEntries(
  businessId: string,
  range: { start: string; end: string },
): Promise<RecordedEntry[]> {
  return guard(() =>
    readAllPages<RecordedEntry>((from, to) =>
      supabase
        .from("transactions")
        .select("id, customer_id, type, amount, occurred_at, note, status, source", {
          count: "exact",
        })
        .eq("business_id", businessId)
        .gte("occurred_at", range.start)
        .lt("occurred_at", range.end)
        .order("occurred_at", { ascending: true })
        .order("id", { ascending: true })
        .range(from, to),
    ),
  );
}

export interface ImportTransaction {
  customer_name: string;
  customer_phone: string;
  type: "charge" | "payment";
  amount: number;
  /** ISO timestamp — the row's HISTORICAL date, preserved as-is. */
  occurred_at: string;
  note: string;
}

export interface ImportPlan {
  /** Only the NEW customers to create; matches are resolved server-side. */
  customers: Array<{ name: string; phone: string }>;
  transactions: ImportTransaction[];
}

export interface ImportResult {
  customers_created: number;
  transactions_created: number;
}

/**
 * S-38 — the whole file in one call: migration 0008's import_history
 * RPC re-does the name+phone matching inside this business and inserts
 * everything (or nothing — any error rolls the whole import back, the
 * new customers included).
 */
export async function importHistory(
  businessId: string,
  plan: ImportPlan,
): Promise<ImportResult> {
  return guard(async () => {
    const { data, error } = await supabase.rpc("import_history", {
      p_business_id: businessId,
      p_customers: plan.customers,
      p_transactions: plan.transactions,
    });

    if (error) throw error;

    const row = (data ?? {}) as Record<string, unknown>;
    return {
      customers_created: Number(row.customers_created ?? 0),
      transactions_created: Number(row.transactions_created ?? 0),
    };
  });
}
