import React, { useCallback, useState } from "react";
import { StyleSheet, Text, TextInput, View } from "react-native";
import { CameraView, useCameraPermissions, BarcodeScanningResult } from "expo-camera";
import * as Haptics from "expo-haptics";
import { colors, fonts, radius, space, type } from "../theme";
import { Button, Card, Icon, Pill } from "../components/ui";
import { Screen } from "../components/Screen";
import { useApp } from "../context/AppContext";
import type { RootScreenProps } from "../navigation/types";

/**
 * İcra Ekibi / Yönetim Kurulu — QR bilet doğrulama.
 * Bu ekran SADECE mobilde bulunur; web sitesinde QR okutma yoktur.
 */
export default function ScannerScreen({ navigation }: RootScreenProps<"Scanner">) {
  const { user, verifyTicket, online } = useApp();
  const [permission, requestPermission] = useCameraPermissions();
  const [scanning, setScanning] = useState(false);
  const [manual, setManual] = useState("");
  const [result, setResult] = useState<{
    kind: "ok" | "warn" | "error";
    title: string;
    lines: string[];
  } | null>(null);

  const canUsePanel = user?.role === "BOARD" || user?.role === "CREW";

  const verify = useCallback(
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
              `Öğrenci: ${d?.holderStudentNo ?? "—"}`,
              d?.isVip ? "MEC Private · VIP" : "Standart Üye",
              `Bilet: ${d?.ticketCode ?? clean}`,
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
                `Öğrenci: ${d.holderStudentNo ?? "—"}`,
                d.checkedInAt ? `Giriş: ${new Date(d.checkedInAt).toLocaleTimeString("tr-TR")}` : "Giriş kaydı yok",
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

  const onBarcode = (r: BarcodeScanningResult) => {
    if (!scanning) return;
    setScanning(false);
    void verify(r.data);
  };

  if (!canUsePanel) {
    return (
      <Screen onBack={() => navigation.goBack()} title="Bilet doğrulama">
        <Card style={{ gap: 10 }}>
          <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
            <Icon name="lock" size={18} color={colors.blueSoft} />
            <Text style={[type.h4, { flex: 1 }]}>Yetkisiz erişim</Text>
          </View>
          <Text style={type.small}>
            Bu ekran yalnızca İcra Ekibi ve Yönetim Kurulu içindir. Profil ekranından demo
            rolünü değiştirerek deneyebilirsin.
          </Text>
          <Button
            label="Profile dön"
            icon="arrow"
            size="sm"
            style={{ marginTop: 6 }}
            onPress={() => navigation.navigate("Tabs", { screen: "Profile" })}
          />
        </Card>
      </Screen>
    );
  }

  return (
    <Screen onBack={() => navigation.goBack()} title="QR bilet doğrulama">
      <View style={{ flexDirection: "row", gap: 7, flexWrap: "wrap" }}>
        <Pill label="Mobil özel" tone="blue" icon="qr" />
        <Pill label="Kamera + manuel" icon="camera" />
        <Pill label={user?.role === "BOARD" ? "Yönetim Kurulu" : "İcra Ekibi"} tone="private" icon="shield" />
        <Pill
          label={online ? "Çevrimiçi" : "Çevrimdışı"}
          tone={online ? "green" : "default"}
          icon={online ? "globe" : "wifiOff"}
        />
      </View>

      <Card style={{ marginTop: 14, padding: 0, overflow: "hidden" }}>
        <View style={{ height: 300, backgroundColor: "#040A14" }}>
          {permission?.granted && scanning ? (
            <CameraView
              style={StyleSheet.absoluteFill}
              facing="back"
              barcodeScannerSettings={{ barcodeTypes: ["qr"] }}
              onBarcodeScanned={onBarcode}
            />
          ) : (
            <View style={styles.idle}>
              <Icon name="camera" size={32} color={colors.muted2} />
              <Text style={[type.small, { textAlign: "center", marginTop: 10 }]}>
                {permission?.granted
                  ? "Kamerayı başlat ve QR kodu çerçeveye getir."
                  : "Kamera izni gerekiyor."}
              </Text>
            </View>
          )}
          {scanning ? (
            <>
              <View style={styles.frame} pointerEvents="none" />
              <View style={styles.scanLine} pointerEvents="none" />
            </>
          ) : null}
        </View>
        <View style={{ flexDirection: "row", gap: 8, padding: 12, flexWrap: "wrap" }}>
          {!permission?.granted ? (
            <Button label="Kamera izni ver" size="sm" icon="camera" onPress={requestPermission} />
          ) : scanning ? (
            <Button
              label="Durdur"
              variant="ghost"
              size="sm"
              onPress={() => setScanning(false)}
            />
          ) : (
            <Button label="Kamerayı başlat" size="sm" icon="camera" onPress={() => setScanning(true)} />
          )}
          <Button
            label="Demo tara"
            variant="ghost"
            size="sm"
            icon="bolt"
            onPress={() => void verify("DEMO-20240112")}
          />
        </View>
      </Card>

      <Text style={[type.eyebrow, { marginTop: space.lg }]}>Manuel kod</Text>
      <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
        <TextInput
          value={manual}
          onChangeText={setManual}
          placeholder="MEC-XXXX-XXXX"
          placeholderTextColor={colors.muted2}
          autoCapitalize="characters"
          autoCorrect={false}
          style={styles.input}
        />
        <Button label="Doğrula" size="sm" loading={false} onPress={() => void verify(manual)} />
      </View>

      {result ? (
        <Card
          style={{
            marginTop: 14,
            borderColor:
              result.kind === "ok"
                ? "rgba(70,224,168,0.45)"
                : result.kind === "warn"
                ? "rgba(127,180,255,0.45)"
                : "rgba(255,107,129,0.45)",
            backgroundColor:
              result.kind === "ok"
                ? "rgba(70,224,168,0.07)"
                : result.kind === "warn"
                ? "rgba(127,180,255,0.07)"
                : "rgba(255,107,129,0.07)",
          }}
        >
          <View style={{ flexDirection: "row", alignItems: "center", gap: 9 }}>
            <Icon
              name={result.kind === "ok" ? "check" : result.kind === "warn" ? "clock" : "close"}
              size={18}
              color={
                result.kind === "ok" ? colors.green : result.kind === "warn" ? colors.blueSoft : colors.danger
              }
            />
            <Text style={[type.h4, { flex: 1 }]}>{result.title}</Text>
          </View>
          {result.lines.map((l, i) => (
            <Text key={i} style={[type.small, { marginTop: i === 0 ? 6 : 2 }]}>
              {l}
            </Text>
          ))}
        </Card>
      ) : null}

      <Text style={[type.tiny, { marginTop: 16, lineHeight: 16 }]}>
        QR okutma yalnızca mobil uygulamada bulunur. Web sitesindeki ekip paneli manuel kod
        doğrulaması yapar; aynı merkezi havuza bağlıdır.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  idle: { flex: 1, alignItems: "center", justifyContent: "center", padding: 24 },
  frame: {
    position: "absolute",
    left: "18%",
    right: "18%",
    top: "18%",
    bottom: "18%",
    borderWidth: 2,
    borderColor: "rgba(127,180,255,0.75)",
    borderRadius: 16,
  },
  scanLine: {
    position: "absolute",
    left: "20%",
    right: "20%",
    top: "50%",
    height: 1,
    backgroundColor: colors.blueSoft,
  },
  input: {
    flex: 1,
    minHeight: 42,
    borderRadius: 11,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(4,7,15,0.55)",
    paddingHorizontal: 12,
    color: colors.text,
    fontFamily: fonts.body,
    fontSize: 13,
  },
});
