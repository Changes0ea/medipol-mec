import React, { useState } from "react";
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, fonts, radius, space, type } from "../theme";
import { Button, Field, Icon, Pill } from "../components/ui";
import { Screen } from "../components/Screen";
import { isValidEmail } from "../lib/format";
import { useApp } from "../context/AppContext";
import type { RootScreenProps } from "../navigation/types";

type Mode = "login" | "register";

type Errors = Partial<Record<"name" | "email" | "password" | "department" | "studentNo", string>>;

const DEMO = [
  { label: "Süper Admin", email: "admin@medipolmec.com", role: "Tüm sistem" },
  { label: "Yönetici", email: "yonetim@medipolmec.com", role: "Onay + rapor" },
  { label: "İcra Ekibi", email: "icra@medipolmec.com", role: "QR doğrulama" },
  { label: "Private", email: "private@medipolmec.com", role: "VIP erişim" },
];

export default function AuthScreen({ route, navigation }: RootScreenProps<"Auth">) {
  const { signIn } = useApp();
  const [mode, setMode] = useState<Mode>("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [studentNo, setStudentNo] = useState("");
  const [department, setDepartment] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const afterSignIn = () => {
    const redirect = route.params?.redirect;
    const slug = route.params?.slug;
    if (redirect === "apply" && slug) navigation.replace("Apply", { slug });
    else navigation.goBack();
  };

  const validate = () => {
    const next: Errors = {};
    if (mode === "register" && name.trim().length < 2) next.name = "Ad soyad zorunlu.";
    if (!isValidEmail(email)) next.email = "Geçerli bir e-posta gir.";
    if (password.trim().length < 8) next.password = "En az 8 karakter.";
    if (mode === "register" && studentNo.trim().length < 5) next.studentNo = "Öğrenci numarası en az 5 hane.";
    if (mode === "register" && !department.trim()) next.department = "Bölüm bilgisi zorunlu.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const submit = async () => {
    if (!validate()) return;
    setBusy(true);
    try {
      const res = await signIn({
        mode,
        email,
        password,
        name,
        studentNo: studentNo || undefined,
        department,
      });
      if (!res.online) {
        Alert.alert("Çevrimdışı oturum", "Sunucuya bağlanılamadı, cihaz üzerinde devam ediyorsun.");
      }
      afterSignIn();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Giriş yapılamadı.";
      setErrors({ password: message });
      Alert.alert(mode === "login" ? "Giriş başarısız" : "Kayıt başarısız", message);
    } finally {
      setBusy(false);
    }
  };

  const demoLogin = async (demoEmail: string) => {
    setBusy(true);
    try {
      await signIn({ mode: "login", email: demoEmail, password: "MecDemo!2026" });
      afterSignIn();
    } catch (err) {
      const message = err instanceof Error ? err.message : "Demo giriş başarısız.";
      Alert.alert("Demo giriş", message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen onBack={() => navigation.goBack()} title="Hesap">
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.segment}>
            {(["login", "register"] as const).map((m) => (
              <Pressable
                key={m}
                onPress={() => {
                  setMode(m);
                  setErrors({});
                }}
                style={[styles.segmentItem, mode === m && styles.segmentItemOn]}
                accessibilityRole="button"
                accessibilityState={{ selected: mode === m }}
              >
                <Text style={[styles.segmentText, mode === m && { color: "#fff" }]}>
                  {m === "login" ? "Giriş yap" : "Kayıt ol"}
                </Text>
              </Pressable>
            ))}
          </View>

          <Text style={[type.h1, { marginTop: 18, fontSize: 28 }]}>
            {mode === "login" ? "Kulübe" : "Aramıza"}{"\n"}
            <Text style={{ color: colors.blueSoft }}>hoş geldin.</Text>
          </Text>
          <Text style={[type.body, { marginTop: 10 }]}>
            {mode === "login"
              ? "Etkinlik başvuruları, QR biletlerin ve Private durumun tek hesapta."
              : "Medipol e-postanla kaydol; başvurular ve biletler merkezi havuzda tutulur."}
          </Text>

          <View style={{ gap: 14, marginTop: 20 }}>
            {mode === "register" ? (
              <Field
                label="Ad soyad"
                required
                value={name}
                onChangeText={setName}
                placeholder="Adın ve soyadın"
                error={errors.name}
              />
            ) : null}

            <Field
              label="E-posta"
              required
              value={email}
              onChangeText={setEmail}
              placeholder="ad.soyad@medipol.edu.tr"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              error={errors.email}
            />

            <Field
              label="Şifre"
              required
              value={password}
              onChangeText={setPassword}
              placeholder="En az 8 karakter"
              secureTextEntry
              autoCapitalize="none"
              autoComplete={mode === "login" ? "current-password" : "new-password"}
              error={errors.password}
            />

            {mode === "register" ? (
              <>
                <Field
                  label="Öğrenci numarası"
                  required
                  value={studentNo}
                  onChangeText={setStudentNo}
                  placeholder="2024XXXXX"
                  keyboardType="number-pad"
                  error={errors.studentNo}
                />
                <Field
                  label="Bölüm / sınıf"
                  required
                  value={department}
                  onChangeText={setDepartment}
                  placeholder="İşletme · 2. sınıf"
                  error={errors.department}
                />
              </>
            ) : null}
          </View>

          <Button
            label={mode === "login" ? "Giriş yap" : "Hesap oluştur"}
            icon="arrow"
            block
            loading={busy}
            onPress={submit}
            style={{ marginTop: 20 }}
          />

          <View style={styles.netNote}>
            <Icon name="globe" size={14} color={colors.blueSoft} />
            <Text style={[type.tiny, { flex: 1 }]}>
              Giriş merkezi API üzerinden yapılır. Sunucuya ulaşılamazsa aşağıdaki demo
              girişlerle cihazda devam edebilirsin.
            </Text>
          </View>

          <Text style={[type.eyebrow, { marginTop: space.xl }]}>Demo hesaplar</Text>
          <Text style={[type.tiny, { marginTop: 6, marginBottom: 10 }]}>
            Şifre: <Text style={{ color: colors.blueSoft, fontFamily: fonts.bodySemi }}>MecDemo!2026</Text>
          </Text>
          <View style={{ gap: 8 }}>
            {DEMO.map((d) => (
              <Pressable
                key={d.email}
                onPress={() => demoLogin(d.email)}
                disabled={busy}
                style={styles.demoRow}
                accessibilityRole="button"
                accessibilityLabel={`${d.label} olarak giriş yap`}
              >
                <View style={styles.demoIcon}>
                  <Icon name="shield" size={15} color={colors.blueSoft} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[type.h4, { fontSize: 13 }]}>{d.label}</Text>
                  <Text style={type.tiny}>{d.role}</Text>
                </View>
                <Icon name="chevron" size={15} color={colors.muted2} />
              </Pressable>
            ))}
          </View>

          <Pressable
            onPress={async () => {
              setBusy(true);
              try {
                await signIn({
                  mode: "demo",
                  email: email.trim() || "misafir@medipol.edu.tr",
                  name: name.trim() || "Misafir Öğrenci",
                  department: department.trim() || "İşletme",
                });
                afterSignIn();
              } finally {
                setBusy(false);
              }
            }}
            style={{ marginTop: 14, alignSelf: "center" }}
          >
            <Text style={[type.tiny, { color: colors.muted2 }]}>Sunucusuz devam et (çevrimdışı)</Text>
          </Pressable>

          <Text style={styles.footer}>
            Giriş yaparak topluluk kurallarını ve KVKK aydınlatma metnini kabul etmiş olursun.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  segment: {
    flexDirection: "row",
    padding: 4,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(4,7,15,0.55)",
  },
  segmentItem: {
    flex: 1,
    paddingVertical: 9,
    borderRadius: 999,
    alignItems: "center",
  },
  segmentItemOn: { backgroundColor: colors.blue },
  segmentText: { fontFamily: fonts.bodySemi, fontSize: 13, color: colors.muted },
  netNote: {
    flexDirection: "row",
    gap: 9,
    alignItems: "flex-start",
    marginTop: 16,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.02)",
  },
  demoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(4,7,15,0.4)",
  },
  demoIcon: {
    width: 34,
    height: 34,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(47,107,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.24)",
  },
  footer: {
    marginTop: 20,
    fontFamily: fonts.body,
    fontSize: 10,
    lineHeight: 15,
    color: colors.muted2,
    textAlign: "center",
  },
});
