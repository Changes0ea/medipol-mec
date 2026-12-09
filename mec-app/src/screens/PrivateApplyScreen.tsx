import React, { useState } from "react";
import { Alert, StyleSheet, Text, View } from "react-native";
import { colors, fonts, radius, space, type } from "../theme";
import { Button, Card, Field, Icon, Pill } from "../components/ui";
import { Screen } from "../components/Screen";
import { isValidEmail, isValidPhone } from "../lib/format";
import { useApp } from "../context/AppContext";
import type { RootScreenProps } from "../navigation/types";

type Errors = Partial<Record<"name" | "email" | "phone" | "department" | "kvkk", string>>;

const EXPECTATIONS: Array<{ key: string; label: string }> = [
  { key: "network", label: "Network" },
  { key: "career", label: "Kariyer" },
  { key: "impact", label: "Sosyal etki" },
];

export default function PrivateApplyScreen({ navigation }: RootScreenProps<"PrivateApply">) {
  const { user, submitPrivate, privateApplication } = useApp();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState("");
  const [department, setDepartment] = useState(user?.department ?? "");
  const [expectation, setExpectation] = useState("");
  const [kvkk, setKvkk] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  if (privateApplication) {
    return (
      <Screen onBack={() => navigation.goBack()} title="Private başvurusu">
        <View style={styles.success}>
          <View style={styles.successIcon}>
            <Icon name="lock" size={26} color={colors.blueSoft} />
          </View>
          <Text style={[type.h2, { textAlign: "center", marginTop: 16 }]}>Başvurun alındı.</Text>
          <Text style={[type.body, { textAlign: "center", marginTop: 8 }]}>
            Başvurun yönetim kurulu tarafından değerlendirilir; sonuç e-posta ile bildirilir.
          </Text>
          <Pill label={privateApplication.code} tone="blue" style={{ marginTop: 16, alignSelf: "center" }} />
          <Button
            label="Private ayrıcalıklarına dön"
            variant="ghost"
            icon="arrow"
            style={{ marginTop: 20, alignSelf: "center" }}
            onPress={() => navigation.goBack()}
          />
        </View>
      </Screen>
    );
  }

  const validate = () => {
    const next: Errors = {};
    if (!name.trim()) next.name = "Ad soyad zorunlu.";
    if (!isValidEmail(email)) next.email = "Geçerli bir e-posta gir.";
    if (!isValidPhone(phone)) next.phone = "Geçerli bir telefon numarası gir.";
    if (!department.trim()) next.department = "Bölüm ve sınıf bilgisi zorunlu.";
    if (!kvkk) next.kvkk = "Devam etmek için KVKK onayını işaretle.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = async () => {
    if (!validate()) return;
    setBusy(true);
    try {
      await submitPrivate({
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        department: department.trim(),
        expectation: expectation || undefined,
      });
    } catch (err) {
      Alert.alert("Başvuru gönderilemedi", err instanceof Error ? err.message : "Tekrar dene.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen onBack={() => navigation.goBack()} title="Private başvurusu" contentStyle={{ paddingBottom: 40 }}>
      <Text style={type.eyebrow}>2026–2027 başvuru dönemi</Text>
      <Text style={[type.h2, { marginTop: 8 }]}>Çembere katıl.</Text>
      <Text style={[type.body, { marginTop: 10 }]}>
        Form yaklaşık 1 dakika sürer. Ad, bölüm ve iletişim bilgin yeterli; ek belge, referans veya
        geçmiş etkinlik şartı yok.
      </Text>

      <Card style={{ marginTop: 16, gap: 8 }}>
        <Text style={type.eyebrow}>Başvurmadan önce</Text>
        {[
          "Formu eksiksiz doldur; ad, bölüm ve iletişim yeterli.",
          "Beklentini tek cümleyle seç (opsiyonel).",
          "Sonucu e-posta üzerinden takip et.",
        ].map((t) => (
          <View key={t} style={styles.row}>
            <Icon name="check" size={12} color={colors.green} strokeWidth={2.4} />
            <Text style={[type.small, { flex: 1 }]}>{t}</Text>
          </View>
        ))}
      </Card>

      <View style={{ gap: 14, marginTop: 20 }}>
        <Field label="Ad soyad" required value={name} onChangeText={setName} placeholder="Adın ve soyadın" error={errors.name} />
        <Field
          label="E-posta"
          required
          value={email}
          onChangeText={setEmail}
          placeholder="ad@medipol.edu.tr"
          keyboardType="email-address"
          autoCapitalize="none"
          error={errors.email}
        />
        <Field
          label="Telefon"
          required
          value={phone}
          onChangeText={setPhone}
          placeholder="05XX XXX XX XX"
          keyboardType="phone-pad"
          error={errors.phone}
        />
        <Field
          label="Bölüm / sınıf"
          required
          value={department}
          onChangeText={setDepartment}
          placeholder="İşletme · 2. sınıf"
          error={errors.department}
        />
      </View>

      <Text style={[type.eyebrow, { marginTop: space.lg }]}>Beklentin (opsiyonel)</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
        {EXPECTATIONS.map((e) => (
          <Button
            key={e.key}
            label={e.label}
            size="sm"
            variant={expectation === e.key ? "primary" : "ghost"}
            onPress={() => setExpectation((v) => (v === e.key ? "" : e.key))}
          />
        ))}
      </View>

      <Button
        label={kvkk ? "KVKK onayı verildi" : "KVKK onayı ver"}
        variant="ghost"
        size="sm"
        icon={kvkk ? "check" : "shield"}
        style={{ marginTop: 16 }}
        onPress={() => {
          setKvkk((v) => !v);
          setErrors((e) => ({ ...e, kvkk: undefined }));
        }}
      />
      {errors.kvkk ? <Text style={styles.error}>{errors.kvkk}</Text> : null}
      <Text style={styles.note}>
        Kişisel verilerimin MEC Private başvuru süreci kapsamında işlenmesine izin veriyorum.
        Başvurun merkezi sistemde saklanır; hesabını silerek kaldırabilirsin.
      </Text>

      <Button label="Başvuruyu gönder" icon="arrow" block loading={busy} onPress={onSubmit} style={{ marginTop: 18 }} />

      <Text style={styles.contact}>
        Sorular için: private@medipolmec.com
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 8, alignItems: "flex-start" },
  error: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.danger, marginTop: 6 },
  note: { fontFamily: fonts.body, fontSize: 10.5, lineHeight: 16, color: colors.muted2, marginTop: 8 },
  contact: { ...type.tiny, textAlign: "center", marginTop: 16 },
  success: { alignItems: "center", paddingTop: 30 },
  successIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(47,107,255,0.14)",
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.32)",
  },
});
