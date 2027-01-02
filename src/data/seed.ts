/** Dữ liệu mẫu. TẤT CẢ LÀ GIẢ ĐỊNH: tên người, số kg, giá, thời tiết đều bịa để chạy thử. */
import { CROPS, GIA_DINH } from "@/config/gia-dinh";
import { addDays, vnDate, vnTime, mondayOf } from "@/domain/dates";
import { forecastByDays, forecastByHeat, quarantineUntil, resolveForecast } from "@/domain/forecast";
import { DISHES, DISH_INGREDIENTS } from "./seed-dishes";
import type { State } from "./demo";
import type { Allocation, CropBatch, Forecast, OrderStatus, WeatherDaily } from "./types";

export function buildSeed(now: Date): State {
  const today = vnDate(now);
  const d = (n: number) => addDays(today, n);
  const crop = (id: string) => CROPS.find((c) => c.id === id)!;

  const weather_daily: WeatherDaily[] = [];
  for (let n = -80; n <= 0; n++) {
    const lech = Math.sin(n * 0.7) * 1.2 + Math.sin(n * 0.23) * 1.1; // dao động nhẹ, không ngẫu nhiên
    weather_daily.push({ id: d(n), tmin: Math.round((20.5 + lech) * 10) / 10, tmax: Math.round((27.5 + lech) * 10) / 10, source: "giả định" });
  }

  const cooperatives = [
    { id: "HTX-LH", name: "HTX La Hường", address: "Cẩm Lệ, Đà Nẵng", gather_point: "Nhà sơ chế La Hường", reserve_rate: GIA_DINH.reserveRate, loss_rate: GIA_DINH.lossRate, phone: null, active: true, certificate: "VietGAP (giả định)", photo_id: null, auto: { start: true, finish: true, keep: false }, logo_id: null, cert: null },
    { id: "HTX-TL", name: "HTX Túy Loan", address: "Hòa Vang, Đà Nẵng", gather_point: "Sân kho Túy Loan", reserve_rate: GIA_DINH.reserveRate, loss_rate: GIA_DINH.lossRate, phone: null, active: true, certificate: "VietGAP (giả định)", photo_id: null, auto: { start: true, finish: true, keep: false }, logo_id: null, cert: null },
  ];
  const farmers = [
    ["TL-1", "HTX-TL", "Nguyễn Thị Mận"], ["TL-2", "HTX-TL", "Trần Văn Bưởi"], ["TL-3", "HTX-TL", "Lê Thị Khế"],
    ["LH-1", "HTX-LH", "Phạm Văn Ổi"], ["LH-2", "HTX-LH", "Võ Thị Chanh"], ["LH-3", "HTX-LH", "Đặng Văn Mít"],
  ].map(([id, cooperative_id, name]) => ({ id, cooperative_id, name, phone: null, active: true }));
  const plots = farmers.flatMap((f) => [1, 2, 3].map((n) => ({ id: `${f.id}-${n}`, cooperative_id: f.cooperative_id, farmer_id: f.id, name: `Luống ${n}`, area_m2: [35, 30, 25][n - 1], rest_days: GIA_DINH.restDays, active: true })));

  // h = ngày hái của đợt đang mở; bốn đợt cũ cách nhau một tuần.
  const h = 3, old = [-25, -18, -11, -4];
  type B = [id: string, plot: string, crop: string, sown: number, area: number, kg: number, guess: number, harvested?: [number, number]];
  const specs: B[] = [
    ["L01", "TL-1-2", "cai-ngot", old[0] - 31, 30, 45, old[0] - 1, [old[0], 41]],
    ["L02", "LH-1-2", "rau-muong", old[0] - 28, 30, 60, old[0] - 4, [old[0], 55]],
    ["L03", "TL-2-2", "mong-toi", old[1] - 32, 30, 54, old[1] + 1, [old[1], 50]],
    ["L04", "LH-2-2", "rau-den", old[2] - 26, 30, 48, old[2] + 3, [old[2], 46]],
    ["L05", "LH-3-3", "cai-ngot", old[3] - 27, 25, 37, old[3], [old[3], 34]],
    ["L06", "TL-1-1", "cai-ngot", h - 27, 35, 50, h + 1],
    ["L07", "LH-1-1", "cai-ngot", h - 27, 35, 50, h],
    ["L08", "TL-2-1", "rau-muong", h - 29, 20, 40, h - 1],
    ["L09", "LH-2-1", "mong-toi", h - 33, 20, 36, h + 2],
    ["L10", "TL-3-1", "rau-den", h + 7 - 28, 28, 45, h + 7],
    ["L11", "LH-3-1", "rau-muong", h + 7 - 30, 30, 60, h + 6],
    ["L12", "LH-3-2", "cai-ngot", -6, 30, 45, 21],
  ];
  const farm_logs: State["farm_logs"] = [];
  const log = (batch: string, plot: string, kind: State["farm_logs"][number]["kind"], on: number, more: Partial<State["farm_logs"][number]> = {}) => {
    const p = plots.find((x) => x.id === plot)!;
    farm_logs.push({ id: `NK-${String(farm_logs.length + 1).padStart(3, "0")}`, batch_id: batch, cooperative_id: p.cooperative_id, farmer_id: p.farmer_id, kind, happened_on: d(on), pesticide: null, quarantine_days: null, kg: null, note: null, photo: null, client_key: null, source: "tap", created_by: `u-${p.farmer_id}`, created_at: vnTime(d(on), 7), ...more });
  };
  for (const [id, plot, , sown, , , , harvested] of specs) {
    for (const n of [2, 9, 16]) if (sown + n <= 0) log(id, plot, n === 9 ? "fertilize" : "water", sown + n, n === 9 ? { note: "Phân hữu cơ hoai" } : {});
    if (harvested) log(id, plot, "harvest", harvested[0], { kg: harvested[1] });
  }
  log("L07", "LH-1-1", "spray", -6, { pesticide: "Chế phẩm sinh học (tên giả định)", quarantine_days: 7 });
  log("L03", "TL-2-2", "spray", old[1] - 12, { pesticide: "Chế phẩm sinh học (tên giả định)", quarantine_days: 7 });

  const forecasts: Forecast[] = [];
  const crop_batches: CropBatch[] = specs.map(([id, plot, cropId, sown, area, kg, guess, harvested]) => {
    const p = plots.find((x) => x.id === plot)!, c = crop(cropId), sown_on = d(sown);
    const make = (madeOn: number) => {
      const made = d(madeOn);
      const temps = weather_daily.filter((w) => w.id <= made).map((w) => ({ date: w.id, tmin: w.tmin, tmax: w.tmax }));
      const days = forecastByDays(sown_on, c.days_min, c.days_max), heat = forecastByHeat(sown_on, temps, c, GIA_DINH.futureTempFromLastDays);
      const q = quarantineUntil(farm_logs.filter((l) => l.batch_id === id && l.kind === "spray" && l.happened_on <= made));
      const chosen = resolveForecast({ days, heat, manual: null, quarantine: q });
      for (const [method, win] of [["days", resolveForecast({ days, heat: null, manual: null, quarantine: q })], ["gdd", heat && chosen]] as const)
        if (win) forecasts.push({ id: `DB-${String(forecasts.length + 1).padStart(3, "0")}`, batch_id: id, cooperative_id: p.cooperative_id, made_on: made, method, harvest_from: win.from, harvest_to: win.to, quarantine_until: q, is_chosen: method === chosen.method, reason: null, created_by: null, created_at: vnTime(made, 5) });
      return chosen;
    };
    let now_ = make(Math.min(0, sown));
    if (harvested) now_ = make(harvested[0] - 8); else if (sown < 0) now_ = make(0);
    return {
      id, cooperative_id: p.cooperative_id, farmer_id: p.farmer_id, plot_id: plot, crop_id: cropId, variety: null, area_m2: area, sown_on, expected_kg: kg, farmer_guess_on: d(guess),
      status: harvested ? "harvested" : "growing", forecast_method: now_.method, harvest_from: now_.from, harvest_to: now_.to, quarantine_until: now_.quarantine_until,
      manual_from: null, manual_to: null, manual_reason: null, actual_harvest_on: harvested ? d(harvested[0]) : null, actual_kg: harvested ? harvested[1] : null, created_at: vnTime(sown_on, 6),
    };
  });

  const finance_entries: State["finance_entries"] = crop_batches.flatMap((b, i) => [
    { id: `TC-${i}a`, batch_id: b.id, cooperative_id: b.cooperative_id, farmer_id: b.farmer_id, kind: "expense" as const, amount: 60000 + i * 5000, title: "Hạt giống và phân", happened_on: b.sown_on, created_at: b.created_at },
    ...(b.actual_harvest_on ? [{ id: `TC-${i}b`, batch_id: b.id, cooperative_id: b.cooperative_id, farmer_id: b.farmer_id, kind: "income" as const, amount: Math.round((b.actual_kg! * crop(b.crop_id).price_per_kg * 0.8) / 1000) * 1000, title: "Bán rau", happened_on: b.actual_harvest_on, created_at: vnTime(b.actual_harvest_on, 17) }] : []),
  ]);
  const contacts: State["contacts"] = cooperatives.flatMap((c) => [
    { id: `DB-${c.id}-1`, cooperative_id: c.id, name: "Cửa hàng vật tư Đồng Xanh (tên giả)", kind: "supplier", phone: null, note: "Hạt giống, phân hữu cơ" },
    { id: `DB-${c.id}-2`, cooperative_id: c.id, name: "Quán cơm Bếp Quê (tên giả)", kind: "buyer", phone: null, note: "Hay lấy rau muống, cải ngọt" },
    { id: `DB-${c.id}-3`, cooperative_id: c.id, name: "Bếp ăn trường Hoa Mai (tên giả)", kind: "kitchen", phone: null, note: "Nhận rau buổi sáng" },
  ]);
  const nextMonday = addDays(mondayOf(today), 7);
  const commitments: State["commitments"] = ([
    ["HTX-TL", "cai-ngot", "L06", "Quán cơm Bếp Quê", 5, d(h)], ["HTX-LH", "cai-ngot", "L07", "Bếp ăn trường Hoa Mai", 10, d(h)],
    ["HTX-TL", "rau-muong", "L08", "Quán cơm Bếp Quê", 6, d(h)], ["HTX-LH", "rau-muong", "L11", "Bếp ăn trường Hoa Mai", 20, d(h + 7)],
    // Hứa cho vụ sau, chưa có lứa nào: dùng để tính kế hoạch gieo.
    ...[4, 5, 6].flatMap((w) => [
      ["HTX-TL", "cai-ngot", null, "Quán cơm Bếp Quê", 25, addDays(nextMonday, 7 * w)], ["HTX-TL", "rau-muong", null, "Quán cơm Bếp Quê", 15, addDays(nextMonday, 7 * w)],
      ["HTX-LH", "cai-ngot", null, "Bếp ăn trường Hoa Mai", 20, addDays(nextMonday, 7 * w)], ["HTX-LH", "rau-muong", null, "Bếp ăn trường Hoa Mai", 25, addDays(nextMonday, 7 * w)],
    ]),
  ] as [string, string, string | null, string, number, string][]).map(([cooperative_id, crop_id, batch_id, buyer, kg, deliver_on], i) => ({ id: `HH-${String(i + 1).padStart(2, "0")}`, cooperative_id, crop_id, batch_id, buyer: `${buyer} (tên giả)`, kg, deliver_on, status: "active" as const, created_at: vnTime(d(-5), 9) }));

  const NAMES = ["Lan", "Cúc", "Đào", "Sen", "Huệ", "Trúc", "Ngọc Lan", "Phượng", "Quế", "Liễu", "Thảo", "Hồng", "Tường Vi", "Mai", "Thông", "Tùng", "Bách", "Dương", "Lài", "Sim", "Súng", "Nhài", "Hải Đường", "Thạch", "Trà"];
  const DISTRICTS = ["Hải Châu", "Thanh Khê", "Sơn Trà", "Ngũ Hành Sơn", "Liên Chiểu", "Cẩm Lệ"];
  const TASTES = [["canh"], ["xào"], ["luộc", "thanh đạm"], ["canh", "xào"], ["chay"]], AVOID = [[], [], ["tôm"], [], ["đậu phộng"], [], ["trứng"]];
  const households = NAMES.map((n, i) => ({ id: `GD-${String(i + 1).padStart(2, "0")}`, name: `Nhà ${n}`, size: 2 + (i * 3) % 5, tastes: TASTES[i % 5], avoid: AVOID[i % 7], meals_per_week: 4 + (i % 4), district: DISTRICTS[i % 6], accepts_messages: i % 4 !== 3, phone: `09000000${String(i + 1).padStart(2, "0")}`, address: `Số ${i + 1} đường Mẫu, ${DISTRICTS[i % 6]} (giả định)`, delivery_note: null, refund_bank: null, refund_account: null, consent_at: null, created_at: vnTime(d(-40), 8),
    // example.com là tên miền dành riêng cho ví dụ, không có hộp thư thật.
    email: i % 2 ? null : `nha${i + 1}@example.com`, email_verified_at: i % 2 ? null : vnTime(d(-39), 8), email_marketing: i % 4 === 0, email_consent_at: i % 4 === 0 ? vnTime(d(-39), 8) : null, favorites: [], addresses: [], gate_photo: null, menu: null, lat: null, lng: null }));
  const weekly_plans: State["weekly_plans"] = [["GD-02", "cai-ngot", 2], ["GD-05", "rau-muong", 2], ["GD-09", "cai-ngot", 1.5]].map(([hh, c, kg], i) => ({ id: `GT-0${i + 1}`, household_id: hh as string, items: [{ crop_id: c as string, kg: kg as number }], status: "active" as const, created_at: vnTime(d(-30), 9) }));

  const users: State["users"] = [
    ...farmers.map((f) => ({ id: `u-${f.id}`, name: f.name, role: "farmer" as const, cooperative_id: f.cooperative_id, farmer_id: f.id, household_id: null, auth_user_id: null, active: true, created_at: vnTime(d(-40), 8) })),
    ...cooperatives.map((c) => ({ id: `u-${c.id}`, name: `Quản lý ${c.name}`, role: "manager" as const, cooperative_id: c.id, farmer_id: null, household_id: null, auth_user_id: null, active: true, created_at: vnTime(d(-40), 8) })),
    ...households.map((g) => ({ id: `u-${g.id}`, name: g.name, role: "household" as const, cooperative_id: null, farmer_id: null, household_id: g.id, auth_user_id: null, active: true, created_at: vnTime(d(-40), 8) })),
    { id: "u-dieu-phoi", name: "Điều phối Rau Ni", role: "coordinator", cooperative_id: null, farmer_id: null, household_id: null, auth_user_id: null, active: true, created_at: vnTime(d(-40), 8) },
  ];

  const sale_rounds: State["sale_rounds"] = [
    ...old.map((n, i) => ({ id: `DOT-0${i + 1}`, name: `Đợt ${i + 1}`, open_at: vnTime(d(n - 6), 7), lock_at: vnTime(d(n - 1), 18), harvest_on: d(n), deliver_on: d(n), status: "done" as const, locked_at: vnTime(d(n - 1), 18), match_input: null })),
    { id: "DOT-05", name: "Đợt 5", open_at: vnTime(d(h - 6), 7), lock_at: vnTime(d(h - 1), 18), harvest_on: d(h), deliver_on: d(h), status: "open", locked_at: null, match_input: null },
    { id: "DOT-06", name: "Đợt 6", open_at: vnTime(d(h - 5), 7), lock_at: vnTime(d(h + 6), 18), harvest_on: d(h + 7), deliver_on: d(h + 7), status: "open", locked_at: null, match_input: null },
  ];
  const preorders: State["preorders"] = [], preorder_items: State["preorder_items"] = [], allocations: Allocation[] = [], reviews: State["reviews"] = [];
  const order = (round: number, hh: number, items: [string, number, string?][], status: OrderStatus, dishes: string[] = []) => {
    const id = `DON-${String(preorders.length + 1).padStart(3, "0")}`, r = sale_rounds[round], g = households[hh - 1];
    const plan = weekly_plans.find((w) => w.household_id === g.id && items.length === 1 && w.items[0].crop_id === items[0][0]);
    const created = new Date(Date.parse(r.open_at) + (preorders.length % 11 + 1) * 3600000).toISOString();
    preorders.push({ id, round_id: r.id, household_id: g.id, weekly_plan_id: plan?.id ?? null, status, dish_ids: dishes, suggested_dish_ids: dishes, receipt_token: `mau-${id.toLowerCase()}`, paid_at: status === "placed" ? null : created, delivered_at: status === "delivered" ? vnTime(r.deliver_on, 16) : null, cancel_reason: null, refund_due: 0, refunded: 0, created_at: created, paid_amount: status === "placed" ? 0 : Math.round(items.reduce((t, [c, kg]) => t + kg * crop(c).price_per_kg, 0)), ship_name: g.name, ship_phone: g.phone, ship_address: g.address, ship_note: null, ship_fee: 0, ship_way: "home", ship_slot: null, ship_district: g.district, ship_lat: null, ship_lng: null });
    items.forEach(([c, kg, batch], k) => {
      const item = `${id}-${k + 1}`;
      preorder_items.push({ id: item, preorder_id: id, crop_id: c, ordered_kg: kg, kg, price_per_kg: crop(c).price_per_kg, substituted_for: null });
      if (batch) {
        const b = crop_batches.find((x) => x.id === batch)!;
        allocations.push({ id: `PB-${item}`, round_id: r.id, preorder_id: id, preorder_item_id: item, batch_id: batch, cooperative_id: b.cooperative_id, farmer_id: b.farmer_id, crop_id: c, kg, actual_kg: kg, reason: "Dữ liệu mẫu (giả định).", status: "active", created_at: r.locked_at! });
      }
    });
    if (status === "delivered" && hh % 3 === 0) reviews.push({ id: `DG-${id}`, preorder_id: id, household_id: g.id, rating: 4 + (hh % 2), comment: `${["Rau tươi, lá non.", "Giao đúng buổi, rau còn ráo.", "Đủ kg, nhặt sạch.", "Nhà mình thích, sẽ đặt lại."][reviews.length % 4]} (đánh giá mẫu)`, photo_id: null, created_at: vnTime(r.deliver_on, 19) });
  };
  // Đơn cũ 4 tuần
  const past: [number, [string, string][]][] = [[0, [["cai-ngot", "L01"], ["rau-muong", "L02"]]], [1, [["rau-muong", "L02"], ["mong-toi", "L03"]]], [2, [["mong-toi", "L03"], ["rau-den", "L04"]]], [3, [["cai-ngot", "L05"], ["rau-den", "L04"]]]];
  for (const [r, [a, b]] of past) for (let k = 0; k < 9; k++) {
    const hh = 1 + ((r * 4 + k * 2) % 22);
    order(r, hh, k % 3 === 0 ? [[a[0], 2, a[1]]] : k % 3 === 1 ? [[b[0], 2.5, b[1]]] : [[a[0], 1.5, a[1]], [b[0], 1.5, b[1]]], "delivered", k % 2 ? [DISH_INGREDIENTS.find((x) => x.crop_id === a[0] && !x.substitute_for)!.dish_id] : []);
  }
  // Đơn của đợt đang mở
  order(4, 2, [["cai-ngot", 2]], "paid"); order(4, 5, [["rau-muong", 2]], "paid"); order(4, 9, [["cai-ngot", 1.5]], "paid");
  order(4, 3, [["cai-ngot", 3], ["mong-toi", 2]], "paid", ["canh-cai-thit"]); order(4, 7, [["cai-ngot", 4], ["rau-muong", 3]], "paid");
  order(4, 11, [["mong-toi", 3]], "paid", ["mongtoi-xao-toi"]); order(4, 14, [["cai-ngot", 5]], "paid"); order(4, 16, [["cai-ngot", 3], ["rau-muong", 2]], "paid");
  order(4, 20, [["cai-ngot", 2], ["mong-toi", 1.5]], "placed"); order(5, 8, [["rau-den", 2]], "paid");

  const harvest_tickets: State["harvest_tickets"] = [];
  for (const r of sale_rounds.filter((x) => x.status === "done")) for (const c of cooperatives)
    if (allocations.some((a) => a.round_id === r.id && a.cooperative_id === c.id)) harvest_tickets.push({ id: `PH-${r.id}-${c.id}`, round_id: r.id, cooperative_id: c.id, status: "gathered", created_at: r.locked_at!, gathered_at: vnTime(r.harvest_on, 9) });

  return {
    users, cooperatives, farmers, plots, crops: structuredClone(CROPS), crop_batches, farm_logs, finance_entries, contacts, forecasts, commitments, households,
    dishes: structuredClone(DISHES), dish_ingredients: structuredClone(DISH_INGREDIENTS), sale_rounds, preorders, preorder_items, weekly_plans, allocations, order_issues: [], harvest_tickets, reviews,
    sowing_plans: [], weather_daily, notices: [], accounts: [], sessions: [], settings: [{ id: "chung", value: { ship: { fees: GIA_DINH.ship.fees, freeFrom: GIA_DINH.ship.freeFrom, slots: GIA_DINH.ship.slots, hub: GIA_DINH.ship.hub, pickup: true, carrier: "own", autoAssign: true } } }], payments: [], payouts: [], complaints: [], photos: [], push_subscriptions: [], job_runs: [], ai_usage: [],
    campaigns: [], emails: [], coop_applications: [], ai_calls: [],
    // Mỗi HTX khai khác nhau một chút, để thấy số nào cũng là số riêng của HTX đó.
    coop_crops: cooperatives.flatMap((c, k) => ([["cai-ngot", 3, 12], ["mong-toi", 4, 18], ["rau-den", 2, 12], ["rau-muong", 5, 24]] as [string, number, number][]).map(([crop_id, keep, hours]) => ({ id: `${c.id}:${crop_id}`, cooperative_id: c.id, crop_id, keep_days: keep + k, deliver_hours: hours, days_min: null, days_max: null, days_note: null, learned: null, updated_at: vnTime(d(-40), 8) }))),
    old_harvests: [], news_items: [], harvest_reports: [], voice_samples: [], shipments: [], shipment_events: [],
    couriers: [["NG-01", "Người giao A (mẫu)", ["Hải Châu", "Thanh Khê", "Liên Chiểu"]], ["NG-02", "Người giao B (mẫu)", ["Sơn Trà", "Ngũ Hành Sơn", "Cẩm Lệ", "Hòa Vang"]]].map(([id, name, districts], i) => ({ id: id as string, name: name as string, phone: `090000009${i}`, token: `mau-nguoi-giao-${i + 1}-xem-thu`, active: true, districts: districts as string[], lat: null, lng: null, seen_at: null, created_at: vnTime(d(-40), 8), cooperative_id: null, pending: false })), coop_banks: [], transfers: [],
    // Giá ngoài chợ: bịa để xem thử, nơi ghi cũng nói rõ là mẫu.
    price_reports: [
      ...([["cai-ngot", [19000, 20000, 24000, 23000, 26000]], ["mong-toi", [18000, 18000, 21000, 22000, 22000]], ["rau-den", [16000, 15000, 17000, 18000, 17000]], ["rau-muong", [14000, 14000, 13000, 15000, 16000]]] as [string, number[]][]).flatMap(([crop_id, list], c) => list.map((price, i) => ({ id: `GIA-${c}${i}`, crop_id, price, place: "Chợ đầu mối (số mẫu, giả định)", seen_on: d(-28 + i * 7), cooperative_id: i % 2 ? "HTX-LH" : "HTX-TL", created_by: "he-thong", created_at: vnTime(d(-28 + i * 7), 7), kind: "le" as const, source_url: null }))),
      ...([["cai-ngot", [13000, 15000]], ["mong-toi", [11000, 12000]], ["rau-den", [10000, 10000]], ["rau-muong", [8000, 9000]]] as [string, number[]][]).flatMap(([crop_id, list], c) => list.map((price, i) => ({ id: `GIAM-${c}${i}`, crop_id, price, place: "Thương lái mua tại ruộng (số mẫu, giả định)", seen_on: d(-12 + i * 9), cooperative_id: "HTX-TL", created_by: "he-thong", created_at: vnTime(d(-12 + i * 9), 7), kind: "thu-mua" as const, source_url: null }))),
    ],
    questions: [{ id: "HOI-01", crop_id: "cai-ngot", household_id: "GD-06", body: "Rau hái buổi nào, chiều giao còn tươi không? (câu hỏi mẫu)", answer: "HTX hái từ 5 giờ sáng, giao trong ngày hái. (trả lời mẫu)", answered_by: "HTX Túy Loan", cooperative_id: "HTX-TL", status: "answered", created_at: vnTime(d(-9), 10), answered_at: vnTime(d(-9), 15) }],
    audit_logs: [{ id: "NKH-000", at: now.toISOString(), actor_id: "he-thong", actor_name: "Hệ thống", cooperative_id: null, entity: "he_thong", entity_id: "du-lieu-mau", action: "Nạp dữ liệu mẫu", reason: "Dữ liệu giả định để chạy thử", kg_before: null, kg_after: null }],
  };
}
