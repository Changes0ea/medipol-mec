const fs = require("fs");
const file = "C:/Users/Xaser/Documents/Medipolmec/mec-app/src/lib/api.ts";
let src = fs.readFileSync(file, "utf8");

if (!src.includes("BASE_KEY")) {
  src = src.replace(
    'const TOKEN_KEY = "mec.api.token";',
    [
      'const TOKEN_KEY = "mec.api.token";',
      'const BASE_KEY = "mec.api.base";',
      '',
      '/** Kullanıcı ayarlardan sunucu adresini değiştirebilir (yeniden derleme gerekmez). */',
      'let baseOverride: string | null = null;',
      '',
      'export async function loadBase(): Promise<string | null> {',
      '  if (baseOverride) return baseOverride;',
      '  try {',
      '    baseOverride = await AsyncStorage.getItem(BASE_KEY);',
      '    return baseOverride;',
      '  } catch {',
      '    return null;',
      '  }',
      '}',
      '',
      'export async function setBase(value: string | null) {',
      '  baseOverride = value;',
      '  try {',
      '    if (value) await AsyncStorage.setItem(BASE_KEY, value);',
      '    else await AsyncStorage.removeItem(BASE_KEY);',
      '  } catch {',
      '    /* depolama kapalı */',
      '  }',
      '}',
      '',
      'export function getBaseHint(): string {',
      '  return baseOverride ?? API_BASE;',
      '}',
    ].join("\n")
  );
}

if (!src.includes("cleanBase")) {
  src = src.replace(
    "  let res: Response;\n  try {\n    res = await fetch(API_BASE + path, {",
    [
      "  const base = (await loadBase()) ?? API_BASE;",
      '  const cleanBase = base.replace(/\\/$/, "");',
      "",
      "  let res: Response;",
      "  try {",
      "    res = await fetch(cleanBase + path, {",
    ].join("\n")
  );
}

fs.writeFileSync(file, src, "utf8");
console.log("api.ts guncellendi:", src.includes("cleanBase"), src.includes("BASE_KEY"));
