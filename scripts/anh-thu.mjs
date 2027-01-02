// Làm ảnh nhỏ cho email từ ảnh trong public/anh: node scripts/anh-thu.mjs
import fs from "node:fs";
import sharp from "sharp";
const ANH = JSON.parse(fs.readFileSync("src/config/anh.json", "utf8")), ra = "public/anh-thu";
fs.mkdirSync(ra, { recursive: true });
for (const [id, a] of Object.entries(ANH)) if (a?.src && fs.existsSync(`public${a.src}`)) await sharp(`public${a.src}`).resize(800, 500, { fit: "cover", position: "attention" }).jpeg({ quality: 68, mozjpeg: true }).toFile(`${ra}/${id}.jpg`);
// Logo và sợi lạt: email không vẽ được SVG nên phải là ảnh
const logo = fs.readFileSync("src/ui/logo.tsx", "utf8"), p = (n) => new RegExp(`const ${n} = "([^"]+)"`).exec(logo)[1];
const la = "#14592f", lat = "#a3174f";
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -2 192 66" width="576" height="198"><path fill="${la}" d="${p("RAU")}"/><path fill="${lat}" d="${p("LAT")}"/><path fill="${la}" d="${p("CHU")}"/><path fill="${lat}" transform="translate(177.8 11.5) scale(.95)" d="${p("NUT")}"/></svg>`)).png({ palette: true }).toFile(`${ra}/logo.png`);
const soi = Array.from({ length: 140 }, (_, i) => `<path d="M${i * 9 - 8} 12l7-12h5l-7 12z" fill="${i % 2 ? "#bf3a6e" : "#7a1640"}" opacity=".55"/>`).join("");
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="12"><rect width="1200" height="12" fill="${lat}"/>${soi}</svg>`)).png({ palette: true }).toFile(`${ra}/soi-lat.png`);
console.log(fs.readdirSync(ra).length, "ảnh");
