const fs = require("fs");
const file = "C:/Users/Xaser/Documents/Medipolmec/mec-app/src/screens/ProfileScreen.tsx";
let src = fs.readFileSync(file, "utf8");

/* 1) Bağlantı durumu pill'i — profil kartının altına */
if (!src.includes("Bağlantı durumu")) {
  src = src.replace(
    "      <View style={styles.statsRow}>",
    `      <View style={{ flexDirection: "row", gap: 7, flexWrap: "wrap", marginTop: 10 }}>
        <Pill
          label={online ? "Sunucuya bağlı" : "Çevrimdışı"}
          tone={online ? "green" : "default"}
          icon={online ? "globe" : "wifiOff"}
        />
        <Pill label={getBaseHint()} icon="layers" />
      </View>

      <View style={styles.statsRow}>`
  );
}

/* 2) Tercihler kartına sunucu adresi satırı */
if (!src.includes("Sunucu adresi")) {
  src = src.replace(
    `        <View style={styles.settingRow}>
          <Icon name="shield" size={16} color={colors.blueSoft} />
          <Text style={[type.body, { flex: 1, color: colors.textSoft }]}>KVKK ve gizlilik</Text>
          <Icon name="chevron" size={15} color={colors.muted2} />
        </View>`,
    `        <View style={styles.settingRow}>
          <Icon name="globe" size={16} color={colors.blueSoft} />
          <View style={{ flex: 1 }}>
            <Text style={[type.body, { color: colors.textSoft }]}>Sunucu adresi</Text>
            <Text style={type.tiny} numberOfLines={1}>{getBaseHint()}</Text>
          </View>
          <Pressable onPress={editServer} hitSlop={8}>
            <Text style={[type.tiny, { color: colors.blueSoft }]}>Değiştir</Text>
          </Pressable>
        </View>
        <View style={styles.settingRow}>
          <Icon name="refresh" size={16} color={colors.blueSoft} />
          <Text style={[type.body, { flex: 1, color: colors.textSoft }]}>Verileri yenile</Text>
          <Pressable onPress={() => void refresh()} hitSlop={8}>
            <Text style={[type.tiny, { color: colors.blueSoft }]}>Şimdi</Text>
          </Pressable>
        </View>
        <View style={styles.settingRow}>
          <Icon name="shield" size={16} color={colors.blueSoft} />
          <Text style={[type.body, { flex: 1, color: colors.textSoft }]}>KVKK ve gizlilik</Text>
          <Icon name="chevron" size={15} color={colors.muted2} />
        </View>`
  );
}

/* 3) Context'ten online/refresh + api base yardımcıları */
src = src.replace(
  "    setDemoRole,\n  } = useApp();",
  "    setDemoRole,\n    online,\n    refresh,\n  } = useApp();"
);

/* 4) importlar */
if (!src.includes('from "../lib/api"')) {
  src = src.replace(
    'import { useApp } from "../context/AppContext";',
    'import { useApp } from "../context/AppContext";\nimport { getBaseHint, setBase as persistBase } from "../lib/api";'
  );
}

/* 5) editServer fonksiyonu */
if (!src.includes("const editServer =")) {
  src = src.replace(
    "  if (!user) {",
    `  const editServer = () => {
    Alert.prompt?.(
      "Sunucu adresi",
      "API adresini gir (örn. https://api.medipolmec.com). Boş bırakırsan varsayılana döner.",
      async (value) => {
        const clean = (value ?? "").trim();
        await persistBase(clean.length ? clean : null);
        void refresh();
        Alert.alert("Kaydedildi", "Sunucu adresi güncellendi.");
      },
      "plain-text",
      getBaseHint()
    );
  };

  if (!user) {`
  );
}

fs.writeFileSync(file, src, "utf8");
console.log("ProfileScreen.tsx guncellendi");
