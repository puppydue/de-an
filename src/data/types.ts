// Kiểu dữ liệu của từng bảng. Tên cột trùng với supabase/migrations.
export type Role = "farmer" | "manager" | "household" | "coordinator";
export type DateStr = string; // YYYY-MM-DD
export type TimeStr = string; // ISO 8601

export interface User { id: string; name: string; role: Role; cooperative_id: string | null; farmer_id: string | null; household_id: string | null; auth_user_id: string | null }
export interface Cooperative { id: string; name: string; address: string; gather_point: string; reserve_rate: number; loss_rate: number }
export interface Farmer { id: string; cooperative_id: string; name: string }
export interface Plot { id: string; cooperative_id: string; farmer_id: string; name: string; area_m2: number; rest_days: number }
export interface Crop {
  id: string; name: string; family: string; days_min: number; days_max: number;
  base_temp: number; gdd_min: number; gdd_max: number; yield_kg_m2: number;
  sow_months: number[]; price_per_kg: number; is_assumed: boolean;
}
export type ForecastMethod = "days" | "gdd" | "manual";
export interface CropBatch {
  id: string; cooperative_id: string; farmer_id: string; plot_id: string; crop_id: string; variety: string | null;
  area_m2: number; sown_on: DateStr; expected_kg: number; farmer_guess_on: DateStr | null;
  status: "growing" | "harvested" | "cancelled";
  forecast_method: ForecastMethod; harvest_from: DateStr; harvest_to: DateStr; quarantine_until: DateStr | null;
  manual_from: DateStr | null; manual_to: DateStr | null; manual_reason: string | null;
  actual_harvest_on: DateStr | null; actual_kg: number | null; created_at: TimeStr;
}
export type LogKind = "water" | "fertilize" | "spray" | "harvest" | "note";
export interface FarmLog {
  id: string; batch_id: string; cooperative_id: string; farmer_id: string; kind: LogKind; happened_on: DateStr;
  pesticide: string | null; quarantine_days: number | null; kg: number | null; note: string | null; photo: string | null;
  source: "tap" | "voice"; created_by: string; created_at: TimeStr;
}
export interface FinanceEntry { id: string; batch_id: string; cooperative_id: string; farmer_id: string; kind: "income" | "expense"; amount: number; title: string; happened_on: DateStr; created_at: TimeStr }
export interface Contact { id: string; cooperative_id: string; name: string; kind: "supplier" | "buyer" | "kitchen"; phone: string | null; note: string | null }
export interface Forecast { id: string; batch_id: string; cooperative_id: string; made_on: DateStr; method: ForecastMethod; harvest_from: DateStr; harvest_to: DateStr; quarantine_until: DateStr | null; is_chosen: boolean; reason: string | null; created_by: string | null; created_at: TimeStr }
export interface Commitment { id: string; cooperative_id: string; crop_id: string; batch_id: string | null; buyer: string; kg: number; deliver_on: DateStr; status: "active" | "cancelled"; created_at: TimeStr }
export interface Household { id: string; name: string; size: number; tastes: string[]; avoid: string[]; meals_per_week: number; district: string; accepts_messages: boolean }
export interface Dish { id: string; name: string; intro: string; tags: string[]; allergens: string[]; self_prep: string[]; approved: boolean }
export interface DishIngredient { id: string; dish_id: string; crop_id: string; grams_per_person: number; substitute_for: string | null }
export type RoundStatus = "open" | "matched" | "done";
export interface SaleRound { id: string; name: string; open_at: TimeStr; lock_at: TimeStr; harvest_on: DateStr; deliver_on: DateStr; status: RoundStatus; locked_at: TimeStr | null; match_input: MatchSnapshot | null }
export type OrderStatus = "placed" | "paid" | "locked" | "matched" | "harvesting" | "delivering" | "delivered" | "cancelled";
export interface Preorder {
  id: string; round_id: string; household_id: string; weekly_plan_id: string | null; status: OrderStatus;
  dish_ids: string[]; suggested_dish_ids: string[]; receipt_token: string;
  paid_at: TimeStr | null; delivered_at: TimeStr | null; cancel_reason: string | null;
  refund_due: number; refunded: number; created_at: TimeStr;
}
export interface PreorderItem { id: string; preorder_id: string; crop_id: string; ordered_kg: number; kg: number; price_per_kg: number; substituted_for: string | null }
export interface WeeklyPlan { id: string; household_id: string; items: { crop_id: string; kg: number }[]; status: "active" | "stopped"; created_at: TimeStr }
export interface Allocation { id: string; round_id: string; preorder_id: string; preorder_item_id: string; batch_id: string; cooperative_id: string; farmer_id: string; crop_id: string; kg: number; actual_kg: number | null; reason: string; status: "active" | "void"; created_at: TimeStr }
export interface OrderIssue { id: string; round_id: string; preorder_id: string; preorder_item_id: string; crop_id: string; kg: number; cause: "shortage" | "forecast"; suggest_crop_id: string | null; status: "pending" | "replaced" | "moved" | "refunded" | "cleared"; created_at: TimeStr; resolved_at: TimeStr | null }
export interface HarvestTicket { id: string; round_id: string; cooperative_id: string; status: "new" | "harvesting" | "gathered"; created_at: TimeStr; gathered_at: TimeStr | null }
export interface Review { id: string; preorder_id: string; household_id: string; rating: number; comment: string | null; created_at: TimeStr }
export interface SowingPlan { id: string; run_id: string; cooperative_id: string; crop_id: string; plot_id: string | null; farmer_id: string | null; sow_on: DateStr; harvest_week: DateStr; area_m2: number; need_kg: number; status: "proposed" | "approved" | "rejected" | "excluded" | "unmet"; reason: string; batch_id: string | null; created_at: TimeStr }
export interface WeatherDaily { id: string; tmin: number; tmax: number; source: string } // id = ngày
export interface AuditLog { id: string; at: TimeStr; actor_id: string; actor_name: string; cooperative_id: string | null; entity: string; entity_id: string; action: string; reason: string; kg_before: number | null; kg_after: number | null }
export interface Notice { id: string; household_id: string | null; cooperative_id: string | null; kind: string; ref: string; title: string; body: string; status: "draft" | "sent"; created_at: TimeStr }

/** Số liệu chụp lại lúc khóa đợt, để so sánh hai cách bán trên cùng bộ đơn. */
export interface MatchSnapshot {
  batches: { id: string; cooperativeId: string; cropId: string; sellableKg: number; harvestTo: DateStr }[];
  baskets: { id: string; householdId: string; items: { itemId: string; cropId: string; kg: number }[] }[];
}

export interface Tables {
  users: User; cooperatives: Cooperative; farmers: Farmer; plots: Plot; crops: Crop; crop_batches: CropBatch;
  farm_logs: FarmLog; finance_entries: FinanceEntry; contacts: Contact; forecasts: Forecast; commitments: Commitment;
  households: Household; dishes: Dish; dish_ingredients: DishIngredient; sale_rounds: SaleRound; preorders: Preorder;
  preorder_items: PreorderItem; weekly_plans: WeeklyPlan; allocations: Allocation; order_issues: OrderIssue;
  harvest_tickets: HarvestTicket; reviews: Review; sowing_plans: SowingPlan; weather_daily: WeatherDaily;
  audit_logs: AuditLog; notices: Notice;
}
export type TableName = keyof Tables;
export const TABLE_NAMES: TableName[] = [
  "cooperatives", "farmers", "plots", "crops", "crop_batches", "farm_logs", "finance_entries", "contacts", "forecasts",
  "commitments", "households", "users", "dishes", "dish_ingredients", "sale_rounds", "weekly_plans", "preorders", "preorder_items",
  "allocations", "order_issues", "harvest_tickets", "reviews", "sowing_plans", "weather_daily", "audit_logs", "notices",
];
/** Cột kiểu jsonb, cần đóng gói khi ghi vào PostgreSQL. */
export const JSON_COLUMNS = new Set(["weekly_plans.items", "sale_rounds.match_input"]);
