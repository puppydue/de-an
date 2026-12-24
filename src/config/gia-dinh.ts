/**
 * TẤT CẢ SỐ GIẢ ĐỊNH NẰM Ở ĐÂY.
 * Chưa phải số thật của HTX. Khi có sổ thật thì sửa file này (và bảng crops nếu đã lên Supabase).
 */
import type { Crop } from "@/data/types";

export const CROPS: Crop[] = [
  // Nhiệt nền và ngưỡng nhiệt (gdd) là giả định, chọn sao cho gần với cách đếm ngày.
  { id: "cai-ngot", name: "Cải ngọt", family: "Họ Cải", days_min: 25, days_max: 30, base_temp: 8, gdd_min: 390, gdd_max: 475, yield_kg_m2: 1.5, sow_months: [1, 2, 3, 4, 8, 9, 10, 11, 12], price_per_kg: 22000, is_assumed: true, active: true, photo_id: null },
  { id: "mong-toi", name: "Mồng tơi", family: "Họ Mồng tơi", days_min: 30, days_max: 38, base_temp: 12, gdd_min: 350, gdd_max: 445, yield_kg_m2: 1.8, sow_months: [2, 3, 4, 5, 6, 7, 8, 9, 10], price_per_kg: 20000, is_assumed: true, active: true, photo_id: null },
  { id: "rau-den", name: "Rau dền", family: "Họ Dền", days_min: 25, days_max: 32, base_temp: 10, gdd_min: 340, gdd_max: 435, yield_kg_m2: 1.6, sow_months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10], price_per_kg: 18000, is_assumed: true, active: true, photo_id: null },
  { id: "rau-muong", name: "Rau muống", family: "Họ Bìm bìm", days_min: 25, days_max: 35, base_temp: 12, gdd_min: 290, gdd_max: 410, yield_kg_m2: 2, sow_months: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12], price_per_kg: 16000, is_assumed: true, active: true, photo_id: null },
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
  /** Mỗi người được gọi AI tối đa bấy nhiêu lần một ngày; quá thì dùng luật. */
  aiCallsPerDay: 30,
  /** Chỗ lấy nhiệt độ mỗi ngày: trung tâm Đà Nẵng. */
  weatherAt: { lat: 16.05, lon: 108.2 },
  /** Số bản sao lưu giữ lại trên máy. */
  backupsKept: 14,
} as const;
