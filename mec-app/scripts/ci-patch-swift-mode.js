#!/usr/bin/env node
/**
 * CI yardımcısı (yalnızca derleme sırasında çalışır).
 *
 * Expo SDK 58'in `expo-modules-jsi` Swift paketi `swiftLanguageModes: [.v6]`
 * ile geliyor. Xcode 26.2 / Swift 6.2, bu kaynakta
 * "sending 'slot' risks causing data races" hatasını üretiyor ve pod derlemesi
 * kırılıyor. Paketi Swift 5 dil modunda derlemek hatayı uyarıya çeviriyor.
 *
 * Yalnızca node_modules içindeki Package.swift dosyalarını yamalar; kaynak
 * depoya dokunmaz, paket sürümü değiştiğinde yeniden uygulanır.
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..", "node_modules");
const candidates = [];

function pushIfExists(p) {
  if (fs.existsSync(p)) candidates.push(p);
}

if (fs.existsSync(root)) {
  for (const entry of fs.readdirSync(root)) {
    if (entry.startsWith(".")) continue;
    const base = path.join(root, entry);
    let stat;
    try {
      stat = fs.statSync(base);
    } catch {
      continue;
    }
    if (!stat.isDirectory()) continue;

    if (entry.startsWith("@")) {
      for (const sub of fs.readdirSync(base)) {
        pushIfExists(path.join(base, sub, "apple", "Package.swift"));
      }
    } else {
      pushIfExists(path.join(base, "apple", "Package.swift"));
    }
  }
}

let patched = 0;
for (const file of candidates) {
  const src = fs.readFileSync(file, "utf8");
  if (!src.includes("swiftLanguageModes: [.v6]")) continue;
  fs.writeFileSync(file, src.replace(/swiftLanguageModes:\s*\[\.v6\]/g, "swiftLanguageModes: [.v5]"));
  console.log(`Swift 5 dil moduna alındı: ${path.relative(process.cwd(), file)}`);
  patched += 1;
}

console.log(patched ? `${patched} paket yamalandı.` : "Yamalanacak Swift 6 paketi bulunamadı.");
