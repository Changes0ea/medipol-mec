#!/usr/bin/env node
/**
 * CI yardımcısı — yalnızca derleme sırasında çalışır.
 *
 * `expo-modules-jsi` Swift paketi `-enable-library-evolution` ile derleniyor.
 * Bu ayar, `~Copyable` bir değerin aktör sınırından geçirildiği yerde
 * Swift 6.2'de "sending ... risks causing data races" hatasını tetikliyor.
 *
 * Uygulama (framework dağıtmayan) bir derleme olduğu için library evolution
 * kapalı derlemek güvenli: modül ABI'si dışarıya satılmıyor.
 */
const fs = require("fs");
const path = require("path");

const targets = [];
const root = path.join(__dirname, "..", "node_modules");

function pushIfExists(p) {
  if (fs.existsSync(p)) targets.push(p);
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

const FLAGS = ["-enable-library-evolution", "-emit-module-interface", "-no-verify-emitted-module-interface"];
let patched = 0;

for (const file of targets) {
  const original = fs.readFileSync(file, "utf8");
  if (!FLAGS.some((flag) => original.includes(`"${flag}"`))) continue;

  const lines = original.split(/\r?\n/);
  const kept = lines.filter((line) => !FLAGS.some((flag) => line.trim() === `"${flag}",`));
  const next = kept.join("\n");
  if (next !== original) {
    fs.writeFileSync(file, next);
    console.log(`library evolution kapatıldı: ${path.relative(process.cwd(), file)}`);
    patched += 1;
  }
}

console.log(patched ? `${patched} paket yamalandı.` : "Yamalanacak paket bulunamadı.");
