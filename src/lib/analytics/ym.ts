export type YmB2BGoal =
  | "add_to_pallet"
  | "spec_import"
  | "inn_lookup"
  | "order_submit"
  | "messenger_click";

declare global {
  interface Window {
    ym?: (id: number, action: string, target: string, params?: Record<string, unknown>) => void;
  }
}

export function reachYmGoal(
  goal: YmB2BGoal,
  params?: Record<string, unknown>
): void {
  if (typeof window === "undefined") return;
  const ymId = Number(process.env.NEXT_PUBLIC_YM_ID || 0);
  if (!ymId || typeof window.ym !== "function") return;
  try {
    window.ym(ymId, "reachGoal", goal, params);
  } catch {
    // Игнорируем ошибки трекера
  }
}
