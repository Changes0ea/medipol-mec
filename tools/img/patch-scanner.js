const fs = require("fs");

const file = "C:/Users/Xaser/Documents/Medipolmec/mec-app/src/screens/ScannerScreen.tsx";
let src = fs.readFileSync(file, "utf8");

// 1) Context'ten verifyTicket ve online al
src = src.replace(
  "  const { user, applications } = useApp();",
  "  const { user, verifyTicket, online } = useApp();"
);

// 2) Yerel uygulama listesi yerine merkezi API doğrulaması
const oldVerify = src.slice(src.indexOf("  const verify = useCallback("), src.indexOf("  const onBarcode ="));
const newVerify = `  const verify = useCallback(
    async (code: string) => {
      const clean = code.trim().toUpperCase();
      if (!clean) {
        setResult({ kind: "error", title: "Kod boş", lines: ["Bilet kodunu gir."] });
        return;
      }

      setResult({ kind: "warn", title: "Sorgulanıyor…", lines: [clean] });

      try {
        const res = await verifyTicket(clean);
        const d = res.data;

        if (res.ok) {
          setResult({
            kind: "ok",
            title: "Giriş onaylandı",
            lines: [
              d?.holderName ?? "—",
              \`Öğrenci: \${d?.holderStudentNo ?? "—"}\`,
              d?.isVip ? "MEC Private · VIP" : "Standart Üye",
              \`Bilet: \${d?.ticketCode ?? clean}\`,
            ],
          });
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => undefined);
          return;
        }

        const duplicate = res.result === "already_checked_in";
        setResult({
          kind: duplicate ? "warn" : "error",
          title: res.message || "Doğrulanamadı",
          lines: d
            ? [
                d.holderName,
                \`Öğrenci: \${d.holderStudentNo ?? "—"}\`,
                d.checkedInAt ? \`Giriş: \${new Date(d.checkedInAt).toLocaleTimeString("tr-TR")}\` : "Giriş kaydı yok",
              ]
            : [clean],
        });
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => undefined);
      } catch (err) {
        setResult({
          kind: "error",
          title: "Sunucuya ulaşılamadı",
          lines: [
            err instanceof Error ? err.message : "Bağlantı hatası",
            "QR doğrulama çevrimiçi olmayı gerektirir.",
          ],
        });
      }
    },
    [verifyTicket]
  );

`;
src = src.replace(oldVerify, newVerify);

// 3) onBarcode async
src = src.replace(
  `  const onBarcode = (r: BarcodeScanningResult) => {
    if (!scanning) return;
    setScanning(false);
    verify(r.data);
  };`,
  `  const onBarcode = (r: BarcodeScanningResult) => {
    if (!scanning) return;
    setScanning(false);
    void verify(r.data);
  };`
);

// 4) Demo tarama: ilk bilet yerine sabit demo kodu
src = src.replace(
  `            onPress={() => {
              const first = applications[0];
              if (!first) {
                setResult({ kind: "warn", title: "Kayıt yok", lines: ["Önce bir etkinliğe başvur."] });
                return;
              }
              verify(first.code);
            }}`,
  `            onPress={() => void verify("DEMO-20240112")}`
);

// 5) Manuel doğrulama: async çağrı
src = src.replace(
  `<Button label="Doğrula" size="sm" onPress={() => verify(manual)} />`,
  `<Button label="Doğrula" size="sm" loading={false} onPress={() => void verify(manual)} />`
);

// 6) Haptics importu
if (!src.includes("expo-haptics")) {
  src = src.replace(
    `import { colors, fonts, radius, space, type } from "../theme";`,
    `import * as Haptics from "expo-haptics";\nimport { colors, fonts, radius, space, type } from "../theme";`
  );
}

// 7) Çevrimdışı uyarısı ekle
src = src.replace(
  `        <Pill label={user?.role === "BOARD" ? "Yönetim Kurulu" : "İcra Ekibi"} tone="private" icon="shield" />`,
  `        <Pill label={user?.role === "BOARD" ? "Yönetim Kurulu" : "İcra Ekibi"} tone="private" icon="shield" />
        <Pill
          label={online ? "Çevrimiçi" : "Çevrimdışı"}
          tone={online ? "green" : "default"}
          icon={online ? "globe" : "wifiOff"}
        />`
);

fs.writeFileSync(file, src, "utf8");
console.log("ScannerScreen.tsx guncellendi");
