/**
 * TẤT CẢ SỐ GIẢ ĐỊNH NẰM Ở ĐÂY.
 * Chưa phải số thật của HTX. Khi có sổ thật thì sửa file này (và bảng crops nếu đã lên Supabase).
 */
import type { Crop } from "@/data/types";

export const CROPS: Crop[] = [
  // Nhiệt nền và ngưỡng nhiệt (gdd) là giả định, chọn sao cho gần với cách đếm ngày.
  { id: "cai-ngot", name: "Cải ngọt", family: "Họ Cải", days_min: 25, days_max: 30, base_temp: 8, gdd_min: 390, gdd_max: 475, yield_kg_m2: 1.5, sow_months: [1, 2, 3, 4, 8, 9, 10, 11, 12], price_per_kg: 22000, is_assumed: true, active: true, photo_id: null, aliases: ["cải ngọt", "rau cải ngọt", "cải ngọt bông", "cải xanh ngọt", "cải"] },
  { id: "mong-toi", name: "Mồng tơi", family: "Họ Mồng tơi", days_min: 30, days_max: 38, base_temp: 12, gdd_min: 350, gdd_max: 445, yield_kg_m2: 1.8, sow_months: [2, 3, 4, 5, 6, 7, 8, 9, 10], price_per_kg: 20000, is_assumed: true, active: true, photo_id: null, aliases: ["mồng tơi", "mùng tơi", "rau mồng tơi", "rau mùng tơi", "mông tơi"] },
  { id: "rau-den", name: "Rau dền", family: "Họ Dền", days_min: 25, days_max: 32, base_temp: 10, gdd_min: 340, gdd_max: 435, yield_kg_m2: 1.6, sow_months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], price_per_kg: 18000, is_assumed: true, active: true, photo_id: null, aliases: ["dền", "dền đỏ", "dền cơm", "dền tía", "rau dền đỏ", "rau dền cơm"] },
  { id: "rau-muong", name: "Rau muống", family: "Họ Bìm bìm", days_min: 25, days_max: 35, base_temp: 12, gdd_min: 290, gdd_max: 410, yield_kg_m2: 2, sow_months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], price_per_kg: 16000, is_assumed: true, active: true, photo_id: null, aliases: ["muống", "rau muống hạt", "rau muống nước", "muống hạt"] },
];

export const GIA_DINH = {
  /** Phần sản lượng giữ lại phòng sâu bệnh, thời tiết. Mỗi HTX sửa riêng được. */
  reserveRate: 0.2,
  /** Hao hụt từ luống tới tay khách, dùng khi tính diện tích gieo. */
  lossRate: 0.2,
  /** Số ngày đất nghỉ giữa hai vụ. */
  restDays: 7,
  /** Nông dân đoán lệch không quá số ngày này thì tính là đúng. */
  farmerGuessToleranceDays: 2,
  /** Khi tính nhiệt cho những ngày chưa tới: lấy trung bình của bấy nhiêu ngày gần nhất. */
  futureTempFromLastDays: 7,
  /** Tính sai số: lấy lần dự báo cuối cùng cách ngày hái ít nhất bấy nhiêu ngày. */
  forecastLeadDays: 7,
  /** Số tuần kế hoạch gieo tính trước (mỗi tuần ưu tiên một hộ khác nhau). */
  sowingWeeks: 3,
  /** Một nhà được giữ tối đa bấy nhiêu kg khi chưa trả tiền. Điều phối đổi được trong Cài đặt. */
  maxUnpaidKg: 30,
  /** Phần trăm sàn giữ lại khi trả tiền cho HTX. Điều phối đổi được trong Cài đặt. */
  platformFeePercent: 0,
  /** Khách được báo vấn đề trong bấy nhiêu ngày sau khi nhận rau. */
  complaintDays: 3,

  // ----- Sàn tự chạy. Điều phối đổi được trong Cài đặt -----
  /** HTX không đồng ý hoàn thì khách có bấy nhiêu ngày để nhờ chợ xem lại. */
  appealDays: 1,
  /** Khiếu nại từ mức này trở xuống, có ảnh, thì máy hoàn ngay; một nhà tối đa bấy nhiêu lần trong 90 ngày; HTX có bấy nhiêu giờ để trả lời. */
  claim: { autoMax: 50000, autoTimes: 2, replyHours: 24 },
  /** Tiền đi: giữ 3 ngày sau khi khách nhận rau; một lệnh và một ngày máy được tự chuyển tối đa bấy nhiêu; đổi số tài khoản thì chờ 24 giờ. */
  pay: { holdDays: 3, maxEach: 5000000, maxDay: 20000000, bankWaitHours: 24 },
  /** Hộ báo hái hụt thì chờ HTX xem bấy nhiêu phút rồi máy tự chốt. */
  shortWaitMinutes: 60,
  /** Tới giờ này của ngày giao mà HTX chưa gom xong thì máy hoàn tiền phần rau đó cho khách. */
  lateHour: 18,
  /** Người giao để quá bấy nhiêu phút không tới lấy thì đổi người khác, nếu còn người. */
  courierWaitMinutes: 60,
  /** Giao hỏng tối đa bấy nhiêu lần, sau đó trả về, hoàn tiền rau, không hoàn phí giao. */
  shipTries: 2,
  /** Mỗi người được gọi AI tối đa bấy nhiêu lần một ngày; quá thì dùng luật. */
  aiCallsPerDay: 30,
  /** Chỗ lấy nhiệt độ mỗi ngày: trung tâm Đà Nẵng. */
  weatherAt: { lat: 16.05, lon: 108.2 },
  /** Số bản sao lưu giữ lại trên máy. */
  backupsKept: 14,

  // ----- Mời người mua -----
  /** Một nhà nhận tối đa bấy nhiêu tin mời mua mỗi ngày và mỗi 7 ngày, tính chung mọi loại tin. */
  /** Còn ngần ấy giờ là khóa đơn thì nhắc nhà hay đặt. */
  lastCallHours: 30,
  /** Bấy nhiêu tin mời mua liền mà khách không mở tin nào thì mỗi ngần ấy ngày mới gửi một tin. */
  silentAfter: 6, silentDays: 14,
  marketingPerDay: 1, marketingPerWeek: 3,
  /** Chỉ gửi tin mời mua từ 8 tới 21 giờ. */
  marketingHours: [8, 21],
  /** Số email gửi đi tối đa mỗi ngày. Gmail cá nhân giới hạn khoảng 500. */
  emailsPerDay: 300,
  /** Xem lại đơn trong bấy nhiêu ngày để biết nhà nào hay mua một loại rau. */
  fitDays: 56,
  /** Từ bấy nhiêu điểm trở lên mới coi là "hợp" để mời (thang 100). */
  fitScore: 25,
  /** Nhà quen lâu bấy nhiêu ngày chưa đặt thì hỏi thăm. */
  winbackDays: 21,
  /** Đặt từ 3 đơn trong 35 ngày thì mời dùng gói tuần. */
  planAfterOrders: 3, planWithinDays: 35,
  /** Từ lúc bấm vào tin, đặt hàng trong bấy nhiêu ngày thì tính là đơn nhờ tin đó. */
  orderAfterClickDays: 3,

  // ----- Rau dễ hỏng (HTX khai lại cho đúng) -----
  keepDays: 3, deliverHours: 24,

  /** Rau để ngăn mát ngon được mấy ngày kể từ ngày giao, dùng khi xếp thực đơn tuần. Loại chưa ghi thì lấy số mặc định. */
  fridgeDays: { "cai-ngot": 6, "rau-muong": 3, "mong-toi": 3, "rau-den": 3 } as Record<string, number>, fridgeDefault: 4,

  // ----- Thời tiết: ngưỡng cảnh báo -----
  heavyRainMm: 50, coldTmin: 17, hotTmax: 36,
  /** Nhắc ra vườn: ẩm từ 85%, nắng từ 33 độ mà mưa dưới 5 mm, gió từ 40 km/giờ. */
  dampHumidity: 85, dryTmax: 33, dryRainMm: 5, strongWindKmh: 40,

  // ----- Bản tin nhà nông -----
  /** Giữ tin báo bấy nhiêu ngày. */
  newsDays: 21,
  /** Lấy tin và thời tiết mới sau bấy nhiêu phút. */
  newsEveryMinutes: 180, weatherEveryMinutes: 60,
  /** Người chưa đăng nhập được nhờ máy đọc ảnh bấy nhiêu lần mỗi giờ. */
  guestReadsPerHour: 12,
  /** Nông hộ chưa ghi sổ một lứa quá bấy nhiêu ngày thì nhắc. */
  quietDays: 6,

  // ----- Sổ cũ -----
  /** Cần ít nhất bấy nhiêu lứa cũ mới đề xuất chỉnh số ngày; giữ lại phần này để kiểm tra. */
  calibrateMinRows: 8, calibrateHoldout: 0.3,
  /** Mô hình ngày hái: cần ít nhất bấy nhiêu lứa; khi chấm thì đứng ở ngày thứ mấy sau gieo; giữ nhiệt nền gần số đang có mạnh tới đâu. */
  learnMinRows: 12, learnStandDay: 14, learnPull: 0.5,
  /** Lấy nhiệt độ cũ tối đa bấy nhiêu năm. */
  weatherYears: 10,

  // ----- Giao hàng: phí, khung giờ và chỗ xuất phát của bản xem thử -----
  ship: { fees: { "Hải Châu": 15000, "Thanh Khê": 15000, "Sơn Trà": 18000, "Ngũ Hành Sơn": 20000, "Liên Chiểu": 20000, "Cẩm Lệ": 15000, "Hòa Vang": 25000 } as Record<string, number>, freeFrom: 200000, slots: ["8 giờ tới 11 giờ", "15 giờ tới 18 giờ"], hub: { name: "Điểm gom Cẩm Lệ (giả định)", address: "Đường Mẫu, Cẩm Lệ", lat: 16.0136, lng: 108.2045 } },
  /** Tâm gần đúng của từng quận, dùng khi khách chưa ghim nhà. Chỉ để ước chừng trên bản đồ. */
  districtAt: { "Hải Châu": [16.0471, 108.2188], "Thanh Khê": [16.0641, 108.1869], "Sơn Trà": [16.0866, 108.2412], "Ngũ Hành Sơn": [16.0203, 108.2486], "Liên Chiểu": [16.0719, 108.1502], "Cẩm Lệ": [16.0153, 108.1996], "Hòa Vang": [15.9906, 108.1286] } as Record<string, readonly [number, number]>,

  // ----- Mục tiêu trong "Chốt đề tài", mục 13. Chỉnh sau khảo sát tháng 1. -----
  targets: { onTime: 0.8, forecast: 0.7, suggested: 0.3, reorder: 0.4 },
} as const;

/** Khoảng nhiệt trung bình ngày mỗi loại rau ưa (độ C). Giả định, chờ HTX xác nhận. Loại chưa có trong bảng thì tính từ nhiệt nền. */
export const WARM: Record<string, readonly [number, number]> = { "cai-ngot": [15, 27], "mong-toi": [22, 34], "rau-den": [23, 34], "rau-muong": [21, 35] };
export const warmOf = (c: { id: string; base_temp: number }): readonly [number, number] => WARM[c.id] ?? [c.base_temp + 8, c.base_temp + 22];
/** Đất hai vùng rau: lời tả chung, chưa phải kết quả đo. Có phiếu phân tích đất thì sửa ở đây. */
export const DAT = { ph: [5.5, 6.8] as const, note: "Rau ăn lá thường hợp đất tơi xốp, thoát nước, pH khoảng 5,5 tới 6,8 (số tham khảo chung, giả định). Muốn biết đất nhà mình, hãy gửi mẫu đi phân tích." };
/** Nguồn tin báo mặc định. Điều phối đổi được trong Cài đặt; nguồn nào không mở được thì bản tin bỏ qua nguồn đó. */
// Đã thử ngày 25/12/2026: hai kênh này mở được và có tin mới trong ngày.
export const NGUON_TIN: { name: string; url: string }[] = [
  { name: "Báo Đà Nẵng, nông nghiệp", url: "https://baodanang.vn/rss/nong-nghiep-nong-thon/nong-nghiep" },
  { name: "Báo Đà Nẵng, nông thôn", url: "https://baodanang.vn/rss/nong-nghiep-nong-thon" },
];
