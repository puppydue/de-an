import { SERVER_ONLY, type TableName, type Tables, type User } from "./types";

/** Quyền xem từng dòng. Bản chạy thật có cùng luật này trong migration (RLS của PostgreSQL). */
export function canSee<T extends TableName>(user: User, table: T, row: Tables[T], orderOwner: (preorderId: string) => string | undefined): boolean {
  const { role } = user;
  if (SERVER_ONLY.has(table)) return false;
  if (role === "coordinator") return true;
  const r = row as unknown as Record<string, unknown>;
  switch (table) {
    case "crops": case "dishes": case "dish_ingredients": case "weather_daily": case "cooperatives":
      return true;
    case "sale_rounds":
      return true; // riêng match_input bị che ở lớp đọc
    case "users": return r.id === user.id;
    case "farmers":
      return role === "manager" ? r.cooperative_id === user.cooperative_id : role === "farmer" && r.id === user.farmer_id;
    case "plots": case "crop_batches": case "farm_logs": case "finance_entries": case "allocations": case "sowing_plans": case "harvest_reports":
      return role === "manager" ? r.cooperative_id === user.cooperative_id : role === "farmer" && r.farmer_id === user.farmer_id;
    case "price_reports": case "news_items": return role === "manager" || role === "farmer";
    case "questions": return role === "manager" ? r.status !== "hidden" : role === "household" && r.household_id === user.household_id;
    case "contacts": case "commitments": case "forecasts": case "coop_crops": case "old_harvests":
      return (role === "manager" || role === "farmer") && r.cooperative_id === user.cooperative_id;
    case "coop_banks": return role === "manager" && r.id === user.cooperative_id;
    case "transfers": return (role === "manager" && r.kind === "coop" && r.cooperative_id === user.cooperative_id) || (role === "household" && r.kind === "refund" && r.household_id === user.household_id);
    case "couriers": return role === "manager" && r.cooperative_id === user.cooperative_id && r.cooperative_id !== null;
    case "complaints": return (role === "household" && r.household_id === user.household_id) || (role === "manager" && r.cooperative_id === user.cooperative_id && r.cooperative_id !== null);
    case "harvest_tickets": case "audit_logs": case "payouts":
      return role === "manager" && r.cooperative_id === user.cooperative_id;
    case "notices":
      return r.status === "sent" && ((role === "manager" && r.cooperative_id === user.cooperative_id && r.cooperative_id !== null) || (role === "farmer" && r.farmer_id === user.farmer_id && r.farmer_id !== null) || (role === "household" && r.household_id === user.household_id && r.household_id !== null));
    case "households": return role === "household" && r.id === user.household_id;
    case "preorders": case "weekly_plans": case "reviews": case "emails": case "shipments": case "shipment_events":
      return role === "household" && r.household_id === user.household_id;
    case "preorder_items": case "order_issues":
      return role === "household" && orderOwner(r.preorder_id as string) === user.household_id;
    default: return false;
  }
}
