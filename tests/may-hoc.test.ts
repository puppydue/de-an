import { describe, expect, it } from "vitest";
import { draftFromVoice } from "@/ai";
import { CAU_KHO, CAU_NOI, NGAY_GOC } from "@/ai/bo-cham";
import { decideKind, moHinh } from "@/ai/may-hoc";
import { CROPS } from "@/config/gia-dinh";
import { chooseKind, features, plain, predict, tokens, train, type Example } from "@/domain/learn";
import { readCsv, toCsv } from "@/domain/metrics";
import { clearSamples, hideNumbers, teachVoice, voiceSamples } from "@/services/teach";
import { BENCHES } from "./chung";

const data: Example[] = [["tưới luống 1", "water"], ["bơm nước cho cải", "water"], ["hái cải được 5 ký", "harvest"], ["nhổ muống 3 ký", "harvest"], ["gieo cải", "sow"], ["bón phân cải", "fertilize"], ["phun thuốc cải", "spray"], ["chưa tưới", "note"]].map(([text, kind]) => ({ text, kind }) as Example);
describe("đặc trưng của câu", () => {
  it("tên rau và con số được thay, nên không học vẹt", () => { expect(tokens("Hái mười lăm ký rau muống")).toEqual(["hái", "_so", "ký", "_rau"]); expect(tokens("Hái 20 ký cải ngọt")).toEqual(tokens("hái 3 ký mồng tơi")); });
  it("có cả cụm bỏ dấu", () => { expect(plain("tưới đẫm")).toBe("tuoi dam"); expect(features("tưới đẫm")).toEqual(expect.arrayContaining(["tưới đẫm", "~tuoi dam"])); });
});
describe("huấn luyện", () => {
  it("học được, và dạy lại thì ra y như cũ", () => { const a = train(data), b = train(data); for (const x of data) expect(predict(a, x.text).kind).toBe(x.kind); expect(predict(a, "bơm nước cho dền")).toEqual(predict(b, "bơm nước cho dền")); expect(predict(a, "bơm nước cho dền").kind).toBe("water"); });
  it("độ chắc nằm trong 0 tới 1, câu trống không hỏng", () => { const g = predict(train(data), ""); expect(g.p).toBeGreaterThan(0); expect(g.p).toBeLessThanOrEqual(1); });
});
describe("ghép luật với mô hình", () => {
  const g = (kind: Example["kind"], p: number) => ({ kind, p, why: [] });
  it("chắc thì theo mô hình, không chắc thì theo luật và nhắc người xem", () => { expect(chooseKind({ kind: "note", firm: false }, g("water", 0.9))).toEqual({ kind: "water", by: "may-hoc", unsure: false }); expect(chooseKind({ kind: "note", firm: false }, g("water", 0.25))).toEqual({ kind: "note", by: "luat", unsure: true }); });
  it("việc phun thuốc chỉ đổi khi máy rất chắc và phải nhắc người, việc chưa làm thì không bao giờ thành đã làm", () => { expect(chooseKind({ kind: "spray", firm: false }, g("water", 0.75)).kind).toBe("spray"); expect(chooseKind({ kind: "spray", firm: false }, g("water", 0.99))).toMatchObject({ kind: "water", unsure: true }); expect(chooseKind({ kind: "note", firm: true }, g("harvest", 0.99)).kind).toBe("note"); });
  it("không có mô hình thì vẫn chạy bằng luật", () => expect(chooseKind({ kind: "sow", firm: false }, null).kind).toBe("sow"));
});
describe("mô hình đang dùng", () => {
  it("giữ đúng 42 câu cũ", () => { for (const c of [...CAU_NOI, ...CAU_KHO]) expect(decideKind(c.cau).kind, c.cau).toBe(c.dung.kind); });
  it("hiểu câu mà luật cũ hiểu sai", async () => { const d = async (t: string) => (await draftFromVoice(null, t, NGAY_GOC, CROPS)).draft; expect(await d("Tưới phân cá cho cải ngọt luống 2")).toMatchObject({ kind: "fertilize", crop_id: "cai-ngot", plot_number: 2 }); expect(await d("Nhổ được mười ký cải ngọt")).toMatchObject({ kind: "harvest", kg: 10 }); expect((await d("Đánh thuốc rau muống cách ly 7 ngày"))).toMatchObject({ kind: "spray", quarantine_days: 7 }); });
  it("phun mưa, phun sương là tưới; phun tên thuốc thì luôn là phun", () => { expect(decideKind("bật phun sương cho luống hai").kind).toBe("water"); for (const c of ["phun Radiant cho cải ngọt", "xịt Confidor luống 1", "phun thuốc luống 3"]) expect(decideKind(c).kind, c).toBe("spray"); });
  it("người chọn lại loại việc thì theo người", async () => { const r = await draftFromVoice(null, "tưới luống 1", NGAY_GOC, CROPS, "harvest"); expect(r.by).toBe("nguoi"); expect(r.draft).toMatchObject({ kind: "harvest", plot_number: 1 }); });
  it("ghi lại điểm của cả luật lẫn mô hình", () => { expect(moHinh.cauSoan).toBeGreaterThan(1000); expect(moHinh.cheo.ghep).toBeGreaterThan(moHinh.cheo.luat); });
});
describe("gom câu thật", () => {
  it("che số điện thoại, giữ số kg", () => { expect(hideNumbers("gọi 0905 123 456 giao 20 ký")).toBe("gọi [số] giao 20 ký"); expect(hideNumbers("gọi 0905.123.456")).toBe("gọi [số]"); });
  it("đọc lại đúng bảng CSV đã xuất, kể cả Excel dùng chấm phẩy", () => { const r = [["Câu nói", "Việc"], ['hái "nửa tạ", rau', "hái"], ["hai\ndòng", "tưới"]]; expect(readCsv(toCsv(r))).toEqual(r); expect(readCsv("a;b\r\n1;2\r\n")).toEqual([["a", "b"], ["1", "2"]]); });
});
describe.each(BENCHES)("lưu câu thật trên %s", (_, open) => {
  it("chỉ nông hộ gửi được, chỉ điều phối xem và xóa được, câu trùng ghi một lần", async () => {
    const { db, user } = await open(), nong = user("u-TL-1"), dp = user("u-dieu-phoi"), cau = { text: "bơm nước luống 1, gọi 0905123456", guess: "note", kind: "water" };
    await teachVoice(db, nong, cau); await teachVoice(db, nong, cau);
    const l = await voiceSamples(db, dp); expect(l).toHaveLength(1); expect(l[0]).toMatchObject({ text: "bơm nước luống 1, gọi [số]", guess: "note", kind: "water" }); expect(JSON.stringify(l)).not.toContain(nong.id);
    await expect(teachVoice(db, dp, cau)).rejects.toThrow(); await expect(voiceSamples(db, nong)).rejects.toThrow(); await expect(teachVoice(db, nong, { ...cau, kind: "la" })).rejects.toThrow();
    await clearSamples(db, dp); expect(await voiceSamples(db, dp)).toHaveLength(0);
  });
});
