/** 34 món đã duyệt (kho món mẫu, giả định). Lượng rau là gam cho một người. */
import type { Dish, DishIngredient } from "./types";

type Row = [id: string, name: string, crop: string, grams: number, substitutes: string[], tags: string[], allergens: string[], selfPrep: string[], intro: string];
const ROWS: Row[] = [
  ["canh-cai-thit", "Canh cải ngọt thịt bằm", "cai-ngot", 120, ["mong-toi", "rau-den"], ["canh", "thanh đạm"], [], ["thịt heo bằm", "hành lá"], "Tô canh nóng, ngọt nước, dễ ăn cho cả nhà."],
  ["cai-xao-toi", "Cải ngọt xào tỏi", "cai-ngot", 180, ["rau-muong"], ["xào"], [], ["tỏi", "dầu ăn"], "Xào nhanh lửa lớn, cọng cải còn giòn."],
  ["cai-luoc-kho-quet", "Cải ngọt luộc chấm kho quẹt", "cai-ngot", 200, ["rau-muong", "rau-den"], ["luộc", "đậm đà"], ["tôm"], ["tôm khô", "thịt ba chỉ", "nước mắm"], "Rau luộc đơn giản, chấm kho quẹt là hết nồi cơm."],
  ["cai-xao-nam", "Cải ngọt xào nấm", "cai-ngot", 150, [], ["xào", "chay"], [], ["nấm rơm", "dầu ăn"], "Món chay gọn nhẹ cho bữa tối."],
  ["mi-xao-cai", "Mì xào cải ngọt trứng", "cai-ngot", 120, [], ["xào"], ["trứng", "bột mì"], ["mì gói", "trứng gà"], "Bữa sáng nhanh trong mười phút."],
  ["lau-rau", "Lẩu rau nhà làm", "cai-ngot", 150, ["rau-muong", "mong-toi"], ["lẩu"], [], ["xương heo", "nấm"], "Cả nhà quây quần, nhúng rau tới đâu ăn tới đó."],
  ["muong-xao-toi", "Rau muống xào tỏi", "rau-muong", 200, ["cai-ngot"], ["xào"], [], ["tỏi", "dầu ăn"], "Món quen của mọi bữa cơm nhà."],
  ["muong-luoc-chanh", "Rau muống luộc, canh dầm chanh", "rau-muong", 220, ["rau-den"], ["luộc", "canh", "thanh đạm"], [], ["chanh", "nước mắm"], "Một bó rau thành hai món: rau chấm và canh chua dịu."],
  ["goi-muong-tom", "Gỏi rau muống tôm thịt", "rau-muong", 150, [], ["gỏi", "đậm đà"], ["tôm", "đậu phộng"], ["tôm", "thịt ba chỉ", "đậu phộng"], "Giòn, chua ngọt, hợp bữa cuối tuần."],
  ["muong-xao-bo", "Rau muống xào thịt bò", "rau-muong", 160, ["cai-ngot"], ["xào", "đậm đà"], [], ["thịt bò", "tỏi"], "Đủ rau đủ thịt trong một chảo."],
  ["canh-chua-muong", "Canh chua rau muống", "rau-muong", 120, [], ["canh", "chua"], ["cá"], ["cá", "cà chua", "me"], "Canh chua thanh cho ngày nóng."],
  ["muong-xao-chao", "Rau muống xào chao", "rau-muong", 180, [], ["xào", "chay"], ["đậu nành"], ["chao", "ớt"], "Vị chao béo, ăn chay vẫn đậm."],
  ["canh-mongtoi-tom", "Canh mồng tơi nấu tôm", "mong-toi", 120, ["rau-den", "cai-ngot"], ["canh", "thanh đạm"], ["tôm"], ["tôm tươi", "hành lá"], "Canh mềm, trơn, trẻ nhỏ dễ ăn."],
  ["canh-cua-mongtoi", "Canh cua mồng tơi", "mong-toi", 120, ["rau-den"], ["canh"], ["cua"], ["cua đồng xay"], "Nồi canh quê, ăn kèm cà muối."],
  ["mongtoi-xao-toi", "Mồng tơi xào tỏi", "mong-toi", 180, ["rau-muong"], ["xào", "chay"], [], ["tỏi", "dầu ăn"], "Lá mềm, thơm tỏi, xào trong năm phút."],
  ["mongtoi-luoc", "Mồng tơi luộc chấm chao", "mong-toi", 180, [], ["luộc", "chay"], ["đậu nành"], ["chao"], "Luộc vừa chín tới, chấm chao cay nhẹ."],
  ["canh-den-tom", "Canh rau dền tôm khô", "rau-den", 120, ["mong-toi"], ["canh"], ["tôm"], ["tôm khô"], "Nước canh hồng đẹp mắt, vị ngọt tự nhiên."],
  ["canh-den-thit", "Canh rau dền thịt bằm", "rau-den", 120, ["cai-ngot", "mong-toi"], ["canh", "thanh đạm"], [], ["thịt heo bằm"], "Canh mềm, nấu nhanh sau giờ làm."],
  ["den-luoc-trung", "Rau dền luộc dầm trứng", "rau-den", 200, ["cai-ngot"], ["luộc"], ["trứng"], ["trứng vịt", "nước mắm"], "Trứng dầm nước mắm, chấm rau dền luộc."],
  ["den-xao-toi", "Rau dền xào tỏi", "rau-den", 180, ["rau-muong"], ["xào", "chay"], [], ["tỏi", "dầu ăn"], "Đổi vị cho món rau xào hằng ngày."],
  ["cai-xao-bo", "Cải ngọt xào thịt bò", "cai-ngot", 160, ["rau-muong"], ["xào", "đậm đà"], [], ["thịt bò", "tỏi"], "Thịt mềm, rau giòn, một đĩa đủ cho bữa tối."],
  ["canh-cai-ca", "Canh cải ngọt cá rô", "cai-ngot", 120, [], ["canh"], ["cá"], ["cá rô đồng", "gừng"], "Nồi canh gừng ấm cho ngày mưa."],
  ["cai-xot-dau-hao", "Cải ngọt chần sốt dầu hào", "cai-ngot", 180, [], ["luộc", "đậm đà"], ["đậu nành"], ["dầu hào", "tỏi"], "Chần nhanh, rưới sốt, dọn liền."],
  ["canh-cai-dau-hu", "Canh cải ngọt đậu hũ", "cai-ngot", 120, ["mong-toi"], ["canh", "chay", "thanh đạm"], ["đậu nành"], ["đậu hũ", "hành lá"], "Canh chay nhẹ, nấu mười phút."],
  ["muong-xao-mam-tom", "Rau muống xào mắm tôm", "rau-muong", 180, [], ["xào", "đậm đà"], ["tôm"], ["mắm tôm", "tỏi"], "Đậm vị, dành cho nhà quen mắm."],
  ["muong-nhung-lau", "Rau muống nhúng lẩu riêu", "rau-muong", 150, ["mong-toi"], ["lẩu"], ["cua"], ["riêu cua", "cà chua"], "Chẻ cọng, nhúng nhanh tay cho giòn."],
  ["nom-muong-chay", "Gỏi rau muống chay", "rau-muong", 150, [], ["gỏi", "chay", "chua"], [], ["cà rốt", "chanh", "rau thơm"], "Chua ngọt, giòn, trộn là ăn."],
  ["muong-xao-trung", "Rau muống xào trứng", "rau-muong", 150, ["cai-ngot"], ["xào"], ["trứng"], ["trứng gà", "hành"], "Nguyên liệu lúc nào cũng có sẵn trong bếp."],
  ["mongtoi-muop", "Canh mồng tơi nấu mướp", "mong-toi", 110, [], ["canh", "chay", "thanh đạm"], [], ["mướp", "hành lá"], "Canh ngọt rau, chan cơm ngày nắng."],
  ["mongtoi-xao-bo", "Mồng tơi xào thịt bò", "mong-toi", 160, ["cai-ngot"], ["xào", "đậm đà"], [], ["thịt bò", "tỏi"], "Rau mềm quyện thịt, trẻ nhỏ dễ ăn."],
  ["mongtoi-nhung-lau", "Lẩu cá nhúng mồng tơi", "mong-toi", 150, ["rau-muong"], ["lẩu", "chua"], ["cá"], ["cá", "me", "cà chua"], "Nồi lẩu chua cho cả nhà cuối tuần."],
  ["canh-tap-tang", "Canh rau tập tàng", "rau-den", 130, ["mong-toi"], ["canh", "chay", "thanh đạm"], [], ["mướp", "hành lá"], "Kiểu canh vườn, có rau gì nấu rau đó."],
  ["den-luoc-kho-quet", "Rau dền luộc chấm kho quẹt", "rau-den", 200, ["cai-ngot"], ["luộc", "đậm đà"], ["tôm"], ["tôm khô", "thịt ba chỉ", "nước mắm"], "Rau luộc mềm, kho quẹt mặn ngọt."],
  ["den-xao-bo", "Rau dền xào thịt bò", "rau-den", 160, ["rau-muong"], ["xào", "đậm đà"], [], ["thịt bò", "tỏi"], "Đĩa xào đỏ đẹp mắt, đủ thịt đủ rau."],
];
export const DISHES: Dish[] = ROWS.map(([id, name, , , , tags, allergens, self_prep, intro]) => ({ id, name, intro, tags, allergens, self_prep, approved: true, photo_id: null }));
export const DISH_INGREDIENTS: DishIngredient[] = ROWS.flatMap(([dish, , crop, g, subs]) => [
  { id: `${dish}--${crop}`, dish_id: dish, crop_id: crop, grams_per_person: g, substitute_for: null },
  ...subs.map((s) => ({ id: `${dish}--${s}`, dish_id: dish, crop_id: s, grams_per_person: g, substitute_for: crop })),
]);
