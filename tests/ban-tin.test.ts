/** Phép tính của giỏ hàng, bản tin, đọc giấy tờ, việc cần làm. Không cần cơ sở dữ liệu. */
import { describe, expect, it } from "vitest";
import { checkApplication, ticketVerdict } from "@/domain/auto";
import { conLai, dongGio, khoa, maxOf, type Hang } from "@/domain/basket";
import { cropFit, fieldNotes, numbersKnown, parseRss, plain, priceLines, short, topicOf, type FitSignal } from "@/domain/bulletin";
import { doc } from "@/domain/chart";
import { findPhone, readApplication, readLabel, readSeed } from "@/domain/doc-reader";
import { farmerTasks, managerTasks, marketTasks } from "@/domain/tasks";

const CROPS = [{ id: "cai-ngot", name: "Cải ngọt", aliases: ["cải xanh ngọt"] }, { id: "rau-muong", name: "Rau muống", aliases: [] }];
const hang = (left: number, cropId = "cai-ngot"): Hang => ({ round: "D1", roundName: "Đợt 1", deliverOn: "2026-03-07", lockAt: "2026-03-06T11:00:00Z", cropId, name: "Cải ngọt", price: 20000, left, photo: null });

describe("giỏ hàng", () => {
  it("số kg lớn nhất luôn làm tròn xuống", () => { expect([maxOf(4.59), maxOf(0.3), maxOf(0.05), maxOf(-1)]).toEqual([4.5, 0.3, 0, 0]); });
  it("vượt số còn lại thì rút xuống và báo, hết hàng thì bỏ dòng", () => {
    const h = hang(2.35), k = khoa(h);
    expect(dongGio({ [k]: 5 }, [h])).toMatchObject([{ kg: 2.3, cut: true }]);
    expect(dongGio({ [k]: 1 }, [h])).toMatchObject([{ kg: 1, cut: false }]);
    expect(dongGio({ [k]: 1 }, [hang(0)])).toEqual([]);
    expect(dongGio({ "D9|cai-ngot": 1 }, [h])).toEqual([]);
  });
  it("nhãn số còn lại", () => { expect([conLai(0)[0], conLai(3)[0], conLai(20)[0]]).toEqual(["Hết chỗ đặt", "Sắp hết, còn 3 kg", "Còn 20 kg"]); });
});

describe("máy làm thay", () => {
  it("phiếu chỉ đủ khi mọi lứa đã báo và không hụt", () => {
    expect(ticketVerdict({ a: 5, b: 3 }, { a: 5 })).toBe("cho");
    expect(ticketVerdict({ a: 5, b: 3 }, { a: 5, b: 2.9 })).toBe("hut");
    expect(ticketVerdict({ a: 5, b: 3 }, { a: 5, b: 3 })).toBe("du");
    expect(ticketVerdict({}, {})).toBe("cho");
  });
  it("soát hồ sơ HTX: điều bắt buộc và điều nên có", () => {
    const base = { farmers: 5, crops: "cải ngọt, hành", certificate: "VietGAP", area: "Hòa Phong, Hòa Vang", photoLabels: ["Giấy đăng ký HTX", "Giấy chứng nhận", "Ảnh vườn"], knownCrops: ["Cải ngọt"], phoneTaken: false };
    expect(checkApplication(base).every((c) => c.ok)).toBe(true);
    expect(checkApplication({ ...base, area: "Đơn Dương, Lâm Đồng", phoneTaken: true }).filter((c) => c.must && !c.ok)).toHaveLength(2);
    expect(checkApplication({ ...base, photoLabels: [] }).filter((c) => !c.ok)).toHaveLength(3);
  });
});

describe("bản tin", () => {
  const none: FitSignal = { shortKg: 0, soldKg: 0, growingKg: 0, priceMove: null }, days = Array.from({ length: 7 }, (_, i) => ({ date: `2026-03-0${i + 1}`, tmin: 20, tmax: 26, rain: 0 }));
  const crop = (id: string, months: number[]) => ({ id, name: id, sow_months: months, warm: [18, 28] as const });
  it("trái vụ không bao giờ được xếp là hợp", () => {
    const r = cropFit([crop("a", [3]), crop("b", [9])], 3, days, () => ({ shortKg: 50, soldKg: 10, growingKg: 1, priceMove: 0.5 }), 50);
    expect(r.map((x) => [x.id, x.level])).toEqual([["a", "hop"], ["b", "chua-nen"]]);
  });
  it("mưa to và đang trồng nhiều thì trừ điểm, có nói lý do", () => {
    const dry = cropFit([crop("a", [3])], 3, days, () => none, 50)[0], wet = cropFit([crop("a", [3])], 3, days.map((d, i) => (i === 1 ? { ...d, rain: 80 } : d)), () => ({ ...none, soldKg: 10, growingKg: 40 }), 50)[0];
    expect(wet.score).toBe(dry.score - 20); expect(wet.bad).toHaveLength(2);
    expect(cropFit([crop("a", [3])], 3, [], () => none, 50)[0].level).toBe("can-nhac");
  });
  it("nhắc ra vườn không khuyên thuốc hay phân", () => {
    const limit = { dampHumidity: 85, dryTmax: 34, dryRainMm: 1, strongWindKmh: 40, heavyRainMm: 50 };
    const all = fieldNotes([{ ...days[0], rain: 60, humidity: 95, wind: 50 }, { ...days[1], tmax: 36, humidity: 90 }], limit);
    expect(all.map((n) => n.kind).sort()).toEqual(["am", "gio", "kho", "mua"]);
    expect(all.map((n) => n.title + n.body).join()).not.toMatch(/phun|bón|thuốc/i);
    expect(fieldNotes(days, limit)[0].kind).toBe("tot");
  });
  it("giá lấy số ở giữa, một người ghi nhầm không kéo lệch", () => {
    const row = (price: number, seen_on: string) => ({ crop_id: "a", price, place: "Chợ", seen_on });
    const [p] = priceLines([row(20000, "2026-03-01"), row(24000, "2026-03-14"), row(25000, "2026-03-15"), row(250000, "2026-03-15")]);
    expect(p).toMatchObject({ latest: 25000, count: 3, on: "2026-03-15" }); expect(p.move).toBeCloseTo(0.25);
    expect(priceLines([row(1000, "2026-03-01")])[0].move).toBeNull();
  });
  it("đọc RSS, bỏ mã độc và tin không dính nhà nông", () => {
    const x = parseRss(`<rss><channel><item><title><![CDATA[Giá rau tăng &amp; mưa lớn]]></title><link>https://bao.vn/a</link><pubDate>Fri, 06 Mar 2026 07:00:00 +0700</pubDate><description><![CDATA[<img src=x onerror=alert(1)><script>x()</script>Rau <b>tăng</b> giá]]></description></item><item><title>Xấu</title><link>javascript:alert(1)</link><pubDate>Fri, 06 Mar 2026 07:00:00 +0700</pubDate></item></channel></rss>`);
    expect(x).toEqual([{ title: "Giá rau tăng & mưa lớn", summary: "Rau tăng giá", url: "https://bao.vn/a", at: "2026-03-06T00:00:00.000Z" }]);
    expect(plain("&lt;script&gt;x&lt;/script&gt;ok")).toBe("ok");
    expect(plain("&lt;![CDATA[ &lt;a href='x'&gt;&lt;img&gt;&lt;/a&gt; Mưa lớn ]]&gt;")).toBe("Mưa lớn"); expect(short("trồng rau muống", 11)).toBe("trồng rau…");
    expect([topicOf("Giá rau tăng mạnh"), topicOf("Bão số 3 sắp vào miền Trung"), topicOf("Đội tuyển thắng trận"), topicOf("Hỗ trợ ngư dân vay vốn"), topicOf("Nâng cao giá trị nông sản", "sau đợt mưa lớn")]).toEqual(["gia", "thoi-tiet", null, null, "trong-trot"]);
  });
  it("AI không được thêm con số lạ", () => { expect(numbersKnown("Giá 25.000đ", "giá 25000")).toBe(true); expect(numbersKnown("Tăng 40%", "tăng 14%")).toBe(false); });
  it("viết số của biểu đồ", () => { expect([doc(1234.56, "kg"), doc(12000, "tien"), doc(12, "phan-tram")]).toEqual(["1.234,6 kg", "12.000đ", "12%"]); });
});

describe("đọc giấy tờ", () => {
  it("giấy đăng ký HTX", () => {
    const d = readApplication("CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM\nGIẤY CHỨNG NHẬN ĐĂNG KÝ HỢP TÁC XÃ\nTên hợp tác xã: HTX RAU MẪU\nĐịa chỉ trụ sở chính: Thôn Mẫu, xã Hòa Phong, Đà Nẵng  Điện thoại: 0905 123 456\nNgười đại diện theo pháp luật: Ông TRẦN VĂN MẪU  Giới tính: Nam\nCó 12 hộ trồng cải ngọt và rau muống\nVietGAP có giá trị đến ngày 01/05/2027", CROPS);
    expect(d).toEqual({ name: "HTX Rau Mẫu", area: "Thôn Mẫu, xã Hòa Phong, Đà Nẵng", contact: "Trần Văn Mẫu", phone: "0905123456", certificate: "VietGAP, hạn tới 01/05/2027", farmers: 12, crops: ["Cải ngọt", "Rau muống"] });
    expect(readApplication("", CROPS)).toMatchObject({ name: null, phone: null, crops: [] });
    expect(findPhone("+84 905.123.456")).toBe("0905123456");
  });
  it("nhãn thuốc: không thấy chữ cách ly thì không đoán", () => {
    expect(readLabel("Tên thương phẩm: Mẫu 25WP\nThời gian cách ly: 5 - 7 ngày")).toEqual({ pesticide: "Mẫu 25WP", quarantineDays: 7 });
    expect(readLabel("Mẫu 25WP\nPha 20 ml cho 16 lít, phun lại sau 7 ngày").quarantineDays).toBeNull();
  });
  it("gói hạt: hai loại rau thì để người chọn", () => { expect(readSeed("Hạt giống rau muống\nGiống: Lá tre", CROPS)).toEqual({ cropId: "rau-muong", variety: "Lá tre" }); expect(readSeed("rau muống, cải ngọt", CROPS).cropId).toBeNull(); });
});

describe("việc cần làm", () => {
  const b = { id: "L", crop: "Cải ngọt", plot: "Luống 1", sownOn: "2026-02-01", from: "2026-03-01", to: "2026-03-10", quarantine: null as string | null, lastLog: "2026-03-04" };
  it("lứa còn cách ly thì nhắc chưa được hái, không mời hái", () => {
    const t = farmerTasks({ today: "2026-03-04", quietDays: 7, batches: [{ ...b, quarantine: "2026-03-08" }], harvest: [] });
    expect(t.map((x) => x.key)).toEqual(["cl:L"]); expect(t[0]).toMatchObject({ urgency: 0, title: "Chưa được hái cải ngọt" });
    expect(farmerTasks({ today: "2026-03-04", quietDays: 7, batches: [b], harvest: [] })[0].key).toBe("toi:L");
  });
  it("gấp xếp trước, đã báo rồi thì thôi nhắc", () => {
    const h = { batchId: "L", crop: "Cải ngọt", plot: "Luống 1", kg: 5, on: "2026-03-04", reported: false };
    expect(farmerTasks({ today: "2026-03-04", quietDays: 2, batches: [{ ...b, id: "M", lastLog: null }], harvest: [h] }).map((x) => x.urgency)).toEqual([0, 1, 1]);
    expect(farmerTasks({ today: "2026-03-04", quietDays: 7, batches: [b], harvest: [{ ...h, reported: true }] })).toEqual([]);
  });
  it("HTX và điều phối", () => {
    const m = { today: "2026-03-04", tickets: [{ round: "Đợt 1", on: "2026-03-04", status: "harvesting" as const, kg: 5, verdict: "hut" as const }], rescue: [], sowing: 3, late: [], questions: 0, auto: { start: false, finish: true }, setup: { gather: true, farmers: 2, photo: true } };
    expect(managerTasks(m).map((x) => x.key)).toEqual(["p:Đợt 1", "gieo"]);
    const base = { today: "2026-03-04", now: "2026-03-04T02:00:00Z", rounds: [], issues: 0, lostMoney: 0, refunds: { n: 0, money: 0 }, payouts: { n: 0, money: 0 }, complaints: 0, applications: 0, drafts: 0, questions: 0, rescueKg: 0, failedJobs: [], noBank: false, autoRound: true };
    expect(marketTasks(base).map((x) => x.key)).toEqual(["mo"]);
    expect(marketTasks({ ...base, drafts: 1, complaints: 1 }).map((x) => x.urgency)).toEqual([0, 0, 2]);
  });
});
