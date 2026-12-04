import React, { useState } from "react";
import { StyleSheet, Text, View } from "react-native";
import { colors, fonts, radius, space, type } from "../theme";
import { Button, Card, Field, Icon, Pill } from "../components/ui";
import { Screen } from "../components/Screen";
import { isValidEmail, isValidPhone } from "../lib/format";
import { useApp } from "../context/AppContext";
import type { RootScreenProps } from "../navigation/types";

type Errors = Partial<Record<"name" | "email" | "phone" | "department" | "motivation" | "kvkk", string>>;

export default function PrivateApplyScreen({ navigation }: RootScreenProps<"PrivateApply">) {
  const { user, submitPrivate, privateApplication } = useApp();
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState("");
  const [department, setDepartment] = useState(user?.department ?? "");
  const [linkedin, setLinkedin] = useState("");
  const [motivation, setMotivation] = useState("");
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
            Private ekibi formunu 2 iş günü içinde inceleyecek. Kısa görüşme daveti e-posta ile gelecek.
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
    if (motivation.trim().length < 60) next.motivation = "En az 60 karakter yaz.";
    if (!kvkk) next.kvkk = "Devam etmek için KVKK onayını işaretle.";
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const onSubmit = () => {
    if (!validate()) return;
    setBusy(true);
    setTimeout(() => {
      submitPrivate({ name: name.trim(), email: email.trim(), motivation: motivation.trim() });
      setBusy(false);
    }, 500);
  };

  return (
    <Screen onBack={() => navigation.goBack()} title="Private başvurusu" contentStyle={{ paddingBottom: 40 }}>
      <Text style={type.eyebrow}>2026–2027 başvuru dönemi</Text>
      <Text style={[type.h2, { marginTop: 8 }]}>Çembere katıl.</Text>
      <Text style={[type.body, { marginTop: 10 }]}>
        Form yaklaşık 3 dakika sürer. Private üyelik; aktif katılım, merak ve topluluğa katkı
        üzerinden değerlendirilir.
      </Text>

      <Card style={{ marginTop: 16, gap: 8 }}>
        <Text style={type.eyebrow}>Başvurmadan önce</Text>
        {[
          "Formu eksiksiz doldur; eksik başvurular değerlendirmeye alınmaz.",
          "Motivasyon metninde somut bir katkı alanı belirt.",
          "Etkinlik geçmişini ve varsa referansını ekle.",
          "Görüşme davetini 5 iş günü içinde e-postandan takip et.",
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
        <Field
          label="LinkedIn / portfolyo (opsiyonel)"
          value={linkedin}
          onChangeText={setLinkedin}
          placeholder="https://linkedin.com/in/…"
          autoCapitalize="none"
          keyboardType="url"
        />
        <Field
          label="Neden MEC Private?"
          required
          value={motivation}
          onChangeText={setMotivation}
          placeholder="Topluluğa nasıl katkı sunmak istediğini ve beklentini kısaca anlat."
          multiline
          error={errors.motivation}
          hint={`${motivation.trim().length}/60 karakter · en az 60`}
        />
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
        Prototipte veriler yalnızca cihazında tutulur.
      </Text>

      <Button label="Başvuruyu gönder" icon="arrow" block loading={busy} onPress={onSubmit} style={{ marginTop: 18 }} />

      <Text style={styles.contact}>
        Sorular için: private@medipolmec.com · Yanıt süresi 2 iş günü.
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
