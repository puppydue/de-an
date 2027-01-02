// Kiểu dữ liệu của từng bảng. Tên cột trùng với supabase/migrations.
import type { HarvestModel } from "@/domain/harvest-model";
import type { MenuWish } from "@/domain/menu";
import type { DraftKind } from "@/domain/voice";
import type { ShipStatus, ShipWay } from "@/domain/giao-hang";
import type { SowParts } from "@/domain/sowing";
export type Role = "farmer" | "manager" | "household" | "coordinator";
export type DateStr = string; // YYYY-MM-DD
export type TimeStr = string; // ISO 8601

export interface User { id: string; name: string; role: Role; cooperative_id: string | null; farmer_id: string | null; household_id: string | null; auth_user_id: string | null; active: boolean; created_at: TimeStr }
export interface Cooperative { id: string; name: string; address: string; gather_point: string; reserve_rate: number; loss_rate: number; phone: string | null; active: boolean; /** Chứng nhận HTX tự khai, ví dụ VietGAP. */ certificate: string | null; /** Ảnh vườn HTX tự chụp, hiện công khai. */ photo_id: string | null; auto: CoopAuto; /** Logo HTX tự tải lên. */ logo_id: string | null; cert: CoopCert | null }
/** Giấy chứng nhận HTX tự khai. Chợ không tự xác nhận thay nơi cấp. */
export interface CoopCert { issuer: string; number: string; until: DateStr | null; photo: string | null }
/** Việc quản lý HTX cho máy làm thay. start: tới sáng ngày hái tự mở phiếu; finish: mọi hộ báo đủ kg thì tự chốt phiếu; keep: hết ngày hái, rau dư chưa quyết thì để lại trên luống. */
export interface CoopAuto { start: boolean; finish: boolean; keep: boolean }
export interface SavedAddress { label: string; name: string; phone: string; address: string; district: string }
export interface Farmer { id: string; cooperative_id: string; name: string; phone: string | null; active: boolean }
export interface Plot { id: string; cooperative_id: string; farmer_id: string; name: string; area_m2: number; rest_days: number; active: boolean }
export interface Crop {
  id: string; name: string; family: string; days_min: number; days_max: number;
  base_temp: number; gdd_min: number; gdd_max: number; yield_kg_m2: number;
  sow_months: number[]; price_per_kg: number; is_assumed: boolean; active: boolean; photo_id: string | null;
  /** Tên gọi khác, để thống nhất tên giữa các HTX và nghe giọng nói. */ aliases: string[];
}
export type ForecastMethod = "days" | "gdd" | "manual" | "learned";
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
  /** Mã do điện thoại tự sinh, để ghi lúc mất mạng rồi gửi lại không bị trùng. */
  client_key: string | null;
}
export interface FinanceEntry { id: string; batch_id: string; cooperative_id: string; farmer_id: string; kind: "income" | "expense"; amount: number; title: string; happened_on: DateStr; created_at: TimeStr }
export interface Contact { id: string; cooperative_id: string; name: string; kind: "supplier" | "buyer" | "kitchen"; phone: string | null; note: string | null }
export interface Forecast { id: string; batch_id: string; cooperative_id: string; made_on: DateStr; method: ForecastMethod; harvest_from: DateStr; harvest_to: DateStr; quarantine_until: DateStr | null; is_chosen: boolean; reason: string | null; created_by: string | null; created_at: TimeStr }
export interface Commitment { id: string; cooperative_id: string; crop_id: string; batch_id: string | null; buyer: string; kg: number; deliver_on: DateStr; status: "active" | "cancelled"; created_at: TimeStr }
export interface Household { id: string; name: string; size: number; tastes: string[]; avoid: string[]; meals_per_week: number; district: string; accepts_messages: boolean; phone: string | null; address: string | null; delivery_note: string | null; refund_account: string | null; consent_at: TimeStr | null; created_at: TimeStr;
  /** Chỉ gửi email khi đã bấm xác nhận. Email quảng cáo cần thêm một lần đồng ý riêng. */
  email: string | null; email_verified_at: TimeStr | null; email_marketing: boolean; email_consent_at: TimeStr | null;
  /** Loại rau đã thả tim. */ favorites: string[]; addresses: SavedAddress[]; /** Ảnh cổng nhà cho người giao dễ tìm. */ gate_photo: string | null; menu: SavedMenu | null; /** Vị trí nhà, chỉ có khi khách tự ghim. */ lat: number | null; lng: number | null; /** Nơi nhận tiền hoàn. */ refund_bank: BankTo | null }
export interface BankTo { bin: string; account: string; name: string }
/** Tài khoản nhận tiền rau của HTX, chỉ HTX đó và chợ xem được. id = mã HTX. */
export interface CoopBank extends BankTo { id: string; changed_at: TimeStr }
/** Một lệnh chuyển tiền đi: trả HTX hoặc hoàn khách. ref không trùng nên không thể chuyển hai lần cho một việc. */
export interface Transfer { id: string; kind: "coop" | "refund"; ref: string; cooperative_id: string | null; household_id: string | null; round_id: string | null; preorder_id: string | null; amount: number; fee: number; deducted: number; to_bin: string | null; to_account: string | null; to_name: string | null; status: "waiting" | "sending" | "done" | "failed"; attempts: number; provider_id: string | null; error: string | null; created_at: TimeStr; sent_at: TimeStr | null; done_at: TimeStr | null }
/** Câu trả lời về mâm cơm và thực đơn đã lưu. meals: ngày, mã món, mã rau. */
export interface SavedMenu { wish: MenuWish; meals: { date: DateStr; dishes: { dishId: string; cropId: string }[] }[]; savedAt: TimeStr }
export interface Dish { id: string; name: string; intro: string; tags: string[]; allergens: string[]; self_prep: string[]; approved: boolean; photo_id: string | null }
export interface DishIngredient { id: string; dish_id: string; crop_id: string; grams_per_person: number; substitute_for: string | null }
export type RoundStatus = "open" | "matched" | "done";
export interface SaleRound { id: string; name: string; open_at: TimeStr; lock_at: TimeStr; harvest_on: DateStr; deliver_on: DateStr; status: RoundStatus; locked_at: TimeStr | null; match_input: MatchSnapshot | null }
export type OrderStatus = "placed" | "paid" | "locked" | "matched" | "harvesting" | "delivering" | "delivered" | "cancelled";
export interface Preorder {
  id: string; round_id: string; household_id: string; weekly_plan_id: string | null; status: OrderStatus;
  dish_ids: string[]; suggested_dish_ids: string[]; receipt_token: string;
  paid_at: TimeStr | null; delivered_at: TimeStr | null; cancel_reason: string | null;
  refund_due: number; refunded: number; created_at: TimeStr;
  /** Tổng tiền đã thấy vào tài khoản cho đơn này. */
  paid_amount: number;
  /** Địa chỉ giao chụp lại lúc đặt. */
  ship_name: string | null; ship_phone: string | null; ship_address: string | null; ship_note: string | null;
  /** Phí giao đã tính vào số tiền khách chuyển. */ ship_fee: number; ship_way: ShipWay; /** Khung giờ khách chọn. */ ship_slot: string | null; ship_district: string | null; ship_lat: number | null; ship_lng: number | null;
}
export interface PreorderItem { id: string; preorder_id: string; crop_id: string; ordered_kg: number; kg: number; price_per_kg: number; substituted_for: string | null }
export interface WeeklyPlan { id: string; household_id: string; items: { crop_id: string; kg: number }[]; status: "active" | "stopped"; created_at: TimeStr }
export interface Allocation { id: string; round_id: string; preorder_id: string; preorder_item_id: string; batch_id: string; cooperative_id: string; farmer_id: string; crop_id: string; kg: number; actual_kg: number | null; reason: string; status: "active" | "void"; created_at: TimeStr }
export interface OrderIssue { id: string; round_id: string; preorder_id: string; preorder_item_id: string; crop_id: string; kg: number; cause: "shortage" | "forecast"; suggest_crop_id: string | null; status: "pending" | "replaced" | "moved" | "refunded" | "cleared"; created_at: TimeStr; resolved_at: TimeStr | null }
export interface HarvestTicket { id: string; round_id: string; cooperative_id: string; status: "new" | "harvesting" | "gathered"; created_at: TimeStr; gathered_at: TimeStr | null }
export interface Review { id: string; preorder_id: string; household_id: string; rating: number; comment: string | null; photo_id: string | null; created_at: TimeStr }
export interface SowingPlan { id: string; run_id: string; cooperative_id: string; crop_id: string; plot_id: string | null; farmer_id: string | null; sow_on: DateStr; harvest_week: DateStr; area_m2: number; need_kg: number; status: "proposed" | "approved" | "rejected" | "excluded" | "unmet"; reason: string; batch_id: string | null; created_at: TimeStr; /** HTX chấm đề xuất có hợp lý không. */ verdict: "fit" | "unfit" | null; verdict_note: string | null; parts: SowParts | null }
export interface WeatherDaily { id: string; tmin: number; tmax: number; source: string } // id = ngày
export interface AuditLog { id: string; at: TimeStr; actor_id: string; actor_name: string; cooperative_id: string | null; entity: string; entity_id: string; action: string; reason: string; kg_before: number | null; kg_after: number | null }
export interface Notice { id: string; household_id: string | null; cooperative_id: string | null; kind: string; ref: string; title: string; body: string; status: "draft" | "sent"; created_at: TimeStr; farmer_id: string | null; for_role: "coordinator" | null; link: string | null; read_at: TimeStr | null; pushed_at: TimeStr | null; /** Tin mời mua: chỉ gửi cho nhà đồng ý. */ marketing: boolean; /** Vì sao nhà này nhận tin này. */ why: string | null; clicked_at: TimeStr | null; mailed_at: TimeStr | null }

// ----- Vận hành thật: tài khoản, tiền, góp ý, ảnh, thông báo đẩy -----
/** Bí mật đăng nhập, tách khỏi bảng users. Chỉ máy chủ đọc. id = mã người dùng. */
export interface Account { id: string; phone: string; password_hash: string; must_change: boolean; failed: number; locked_until: TimeStr | null; last_login_at: TimeStr | null; created_at: TimeStr }
/** Phiên đăng nhập. id = mã băm của vé trong cookie, nên lộ bảng này cũng không đăng nhập được. */
export interface Session { id: string; user_id: string; device: string; created_at: TimeStr; expires_at: TimeStr; seen_at: TimeStr }
export interface Setting { id: string; value: unknown }
export interface Payment { id: string; preorder_id: string | null; amount: number; method: "bank" | "manual" | "credit"; bank_ref: string | null; bank_code?: string | null; memo: string; status: "matched" | "unmatched" | "ignored"; note: string | null; created_by: string; created_at: TimeStr }
export interface Payout { id: string; round_id: string; cooperative_id: string; amount: number; fee: number; note: string | null; created_by: string; created_at: TimeStr }
export interface Complaint { id: string; preorder_id: string; household_id: string; kind: "damaged" | "missing" | "wrong" | "late" | "other"; message: string; photo_id: string | null; status: "open" | "closed"; answer: string | null; refund: number; created_at: TimeStr; closed_at: TimeStr | null; item_id: string | null; /** Số tiền khách xin hoàn. */ asked: number; /** Ai đang phải trả lời. */ stage: "coop" | "market"; cooperative_id: string | null; reply_by: TimeStr | null; /** HTX chịu khoản hoàn này; trống là chợ chịu. */ charged_to: string | null; decided_by: string | null; appealed: boolean }
export interface Photo { id: string; kind: "crop" | "dish" | "log" | "complaint" | "apply" | "coop" | "gate" | "review" | "logo" | "cert" | "proof"; ref: string; mime: string; data: string; created_by: string; created_at: TimeStr }
export interface PushSubscription { id: string; user_id: string; endpoint: string; p256dh: string; auth: string; created_at: TimeStr }
export interface JobRun { id: string; job: string; ran_on: DateStr; ok: boolean; detail: string; created_at: TimeStr }
export interface AiUsage { id: string; user_id: string; day: DateStr; used: number }

// ----- Tin mời mua, email, sổ cũ, HTX đăng ký, nhật ký gọi AI -----
export interface Campaign { id: string; round_id: string; crop_id: string; title: string; body: string; written_by: "ai" | "luat" | "nguoi"; sent: number; created_by: string; created_at: TimeStr }
/** Nội dung một lá thư. Ảnh ghi bằng mã trong public/anh-thu; lúc gửi máy đính ảnh vào thư. */
export interface EmailContent { heading: string; lines: string[]; button?: { label: string; url: string }; photo?: string; why?: string; optOut?: string;
  /** Câu hiện cạnh tiêu đề trong hộp thư. */ preview?: string; facts?: [string, string][]; /** Đường đi của đơn, đang ở bước thứ mấy. */ steps?: { names: string[]; at: number };
  items?: { name: string; note: string; price: string; photo?: string }[]; totals?: [string, string][]; cardsTitle?: string; cards?: { name: string; price: string; note: string; photo?: string; url: string }[]; foot?: string }
export interface Email { id: string; household_id: string | null; notice_id: string | null; kind: "notice" | "verify" | "optout" | "test"; marketing: boolean; to_addr: string; subject: string; content: EmailContent; status: "queued" | "sent" | "failed" | "cancelled" | "preview"; tries: number; error: string | null; next_at: TimeStr; sent_at: TimeStr | null; created_at: TimeStr }
/** Điều HTX tự khai cho từng loại rau của mình. id = mã HTX:mã rau. */
/** learned = mô hình ngày hái HTX đã bấm dùng. */
export interface CoopCrop { id: string; cooperative_id: string; crop_id: string; keep_days: number | null; deliver_hours: number | null; days_min: number | null; days_max: number | null; days_note: string | null; learned: HarvestModel | null; updated_at: TimeStr }
export interface OldHarvest { id: string; cooperative_id: string; crop_id: string; sown_on: DateStr; harvested_on: DateStr; kg: number | null; area_m2: number | null; created_by: string; created_at: TimeStr }
export interface CoopApplication { id: string; name: string; area: string; certificate: string | null; contact: string; phone: string; farmers: number; crops: string; note: string | null; status: "new" | "approved" | "rejected"; answer: string | null; cooperative_id: string | null; created_at: TimeStr; decided_at: TimeStr | null; photos: { label: string; id: string }[] }
/** Mỗi lần gọi AI: việc gì, được hay hỏng, mất bao lâu. Không lưu nội dung. */
/** Câu nông hộ cho phép dùng để dạy máy: máy đoán gì, người chọn gì. */
export interface VoiceSample { id: string; text: string; guess: DraftKind; kind: DraftKind; created_at: TimeStr }
export interface AiCall { id: string; what: string; model: string; ok: boolean; ms: number; error: string | null; created_at: TimeStr }

// ----- Mua sắm, bản tin nhà nông, nông hộ báo kg -----
export interface PriceReport { id: string; crop_id: string; price: number; place: string; seen_on: DateStr; cooperative_id: string | null; created_by: string; created_at: TimeStr; /** le: giá bán lẻ; thu-mua: giá nơi thu mua trả. */ kind: PriceKind; /** Bài báo ghi giá này, nếu có. */ source_url: string | null }
export type PriceKind = "le" | "thu-mua";
export type NewsTopic = "gia" | "thoi-tiet" | "dat" | "chinh-sach" | "trong-trot";
export interface NewsItem { id: string; source: string; title: string; summary: string; url: string; topic: NewsTopic; published_at: TimeStr; created_at: TimeStr }
export interface Question { id: string; crop_id: string; household_id: string; body: string; answer: string | null; answered_by: string | null; cooperative_id: string | null; status: "open" | "answered" | "hidden"; created_at: TimeStr; answered_at: TimeStr | null }
/** id = mã đợt:mã lứa. */
export interface HarvestReport { id: string; round_id: string; cooperative_id: string; farmer_id: string; batch_id: string; kg: number; created_by: string; created_at: TimeStr }

// ----- Giao hàng -----
/** Người giao của chợ. token nằm trong đường dẫn riêng, nên chỉ điều phối thấy. Vị trí chỉ giữ điểm cuối cùng. */
export interface Courier { id: string; name: string; phone: string; token: string; active: boolean; /** Khu hay chạy. Trống là khu nào cũng được. */ districts: string[]; lat: number | null; lng: number | null; seen_at: TimeStr | null; created_at: TimeStr; /** Người của HTX nào. Trống là người của chợ. */ cooperative_id: string | null; /** Tự đăng ký, chờ HTX nhận. */ pending: boolean }
export interface Shipment { id: string; preorder_id: string; round_id: string; household_id: string; carrier: "own" | "ahamove" | "pickup"; courier_id: string | null; status: ShipStatus; stop: number; tries: number; carrier_ref: string | null; carrier_name: string | null; carrier_phone: string | null; carrier_fee: number | null; carrier_error: string | null; tracking_url: string | null; proof_photo: string | null; fail_reason: string | null; created_at: TimeStr; updated_at: TimeStr; delivered_at: TimeStr | null; assigned_at: TimeStr | null; /** Giờ máy tự hẹn giao lại. */ next_at: TimeStr | null; /** Người đã để quá giờ không tới lấy. */ passed: string[] }
export interface ShipmentEvent { id: string; shipment_id: string; household_id: string; status: string; note: string; by_name: string; created_at: TimeStr }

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
  audit_logs: AuditLog; notices: Notice; accounts: Account; sessions: Session; settings: Setting; payments: Payment; payouts: Payout;
  complaints: Complaint; photos: Photo; push_subscriptions: PushSubscription; job_runs: JobRun; ai_usage: AiUsage;
  campaigns: Campaign; emails: Email; coop_crops: CoopCrop; old_harvests: OldHarvest; coop_applications: CoopApplication; ai_calls: AiCall;
  price_reports: PriceReport; news_items: NewsItem; questions: Question; harvest_reports: HarvestReport; voice_samples: VoiceSample;
  couriers: Courier; shipments: Shipment; shipment_events: ShipmentEvent; coop_banks: CoopBank; transfers: Transfer;
}
export type TableName = keyof Tables;
export const TABLE_NAMES: TableName[] = [
  "cooperatives", "farmers", "plots", "crops", "crop_batches", "farm_logs", "finance_entries", "contacts", "forecasts",
  "commitments", "households", "users", "dishes", "dish_ingredients", "sale_rounds", "weekly_plans", "preorders", "preorder_items",
  "allocations", "order_issues", "harvest_tickets", "reviews", "sowing_plans", "weather_daily", "audit_logs", "notices",
  "accounts", "sessions", "settings", "payments", "payouts", "complaints", "photos", "push_subscriptions", "job_runs", "ai_usage",
  "campaigns", "emails", "coop_crops", "old_harvests", "coop_applications", "ai_calls",
  "price_reports", "news_items", "questions", "harvest_reports", "voice_samples",
  "couriers", "shipments", "shipment_events", "coop_banks", "transfers",
];
/** Bảng chỉ máy chủ được đọc, không vai nào xem qua lớp phân quyền. */
export const SERVER_ONLY = new Set<TableName>(["accounts", "sessions", "settings", "photos", "push_subscriptions", "job_runs", "ai_usage", "voice_samples"]);
/** Cột kiểu jsonb, cần đóng gói khi ghi vào PostgreSQL. */
export const JSON_COLUMNS = new Set(["coop_crops.learned", "weekly_plans.items", "sale_rounds.match_input", "settings.value", "emails.content", "cooperatives.auto", "households.addresses", "households.menu", "cooperatives.cert", "sowing_plans.parts", "coop_applications.photos", "couriers.districts", "households.refund_bank", "shipments.passed"]);
