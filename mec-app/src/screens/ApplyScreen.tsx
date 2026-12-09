import React, { useMemo, useState } from "react";
import { Alert, ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, fonts, radius, space, type } from "../theme";
import { Button, Field, Icon, Pill } from "../components/ui";
import { Screen } from "../components/Screen";

import { isValidEmail, isValidPhone, timeShort, dateLong } from "../lib/format";
import { useApp } from "../context/AppContext";
import type { RootScreenProps } from "../navigation/types";

type Errors = Partial<Record<"name" | "email" | "phone" | "department" | "kvkk", string>>;

export default function ApplyScreen({ route, navigation }: RootScreenProps<"Apply">) {
  const { user, submitApplication, events } = useApp();
  const ev = events.find((e) => e.slug === route.params.slug);
  const [name, setName] = useState(user?.name ?? "");
  const [email, setEmail] = useState(user?.email ?? "");
  const [phone, setPhone] = useState("");
  const [department, setDepartment] = useState(user?.department ?? "");
  const [kvkk, setKvkk] = useState(false);
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const waitlist = useMemo(
    () => !!ev && (!!ev.saveTheDate || (ev.seats > 0 && ev.filled >= ev.seats)),
    [ev]
  );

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

  if (!ev) {
    return (
      <Screen onBack={() => navigation.goBack()} title="Başvuru">
        <Text style={type.body}>Bu etkinlik bulunamadı. Etkinlikler listesinden tekrar dene.</Text>
        <Button
          label="Etkinliklere dön"
          icon="arrow"
          style={{ marginTop: 18 }}
          onPress={() => navigation.navigate("Tabs", { screen: "Events" })}
        />
      </Screen>
    );
  }

  const onSubmit = async () => {
    if (!user) {
      navigation.navigate("Auth", { redirect: "apply", slug: ev.slug });
      return;
    }
    if (!validate()) return;
    setBusy(true);
    try {
      const record = await submitApplication({
        eventSlug: ev.slug,
        eventTitle: ev.title,
        name: name.trim(),
        email: email.trim(),
        phone: phone.trim(),
        department: department.trim(),
      });
      navigation.replace("Ticket", { code: record.code });
    } catch (err) {
      const message = err instanceof Error ? err.message : "Başvuru gönderilemedi.";
      Alert.alert("Başvuru tamamlanamadı", message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen onBack={() => navigation.goBack()} title="Başvuru" scroll contentStyle={{ paddingBottom: 40 }}>
      <Text style={type.eyebrow}>Etkinlik başvurusu</Text>
      <Text style={[type.h2, { marginTop: 8 }]}>{ev.title}</Text>
      <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap", marginTop: 10 }}>
        <Pill label={dateLong(new Date(ev.date))} icon="calendar" />
        <Pill label={timeShort(new Date(ev.date))} icon="clock" />
        <Pill label={ev.location} icon="pin" />
        {waitlist ? <Pill label="Yedek liste" tone="blue" /> : null}
      </View>

      <View style={{ gap: 14, marginTop: 22 }}>
        <Field
          label="Ad soyad"
          required
          value={name}
          onChangeText={setName}
          placeholder="Adın ve soyadın"
          autoComplete="name"
          error={errors.name}
        />
        <Field
          label="E-posta"
          required
          value={email}
          onChangeText={setEmail}
          placeholder="ad@medipol.edu.tr"
          keyboardType="email-address"
          autoCapitalize="none"
          autoComplete="email"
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

      <View style={{ marginTop: 16 }}>
        <Button
          label={kvkk ? "Onay verildi" : "KVKK onayı ver"}
          variant={kvkk ? "ghost" : "ghost"}
          icon={kvkk ? "check" : "shield"}
          size="sm"
          onPress={() => {
            setKvkk((v) => !v);
            setErrors((e) => ({ ...e, kvkk: undefined }));
          }}
        />
        {errors.kvkk ? <Text style={styles.error}>{errors.kvkk}</Text> : null}
        <Text style={styles.note}>
          Başvurumun değerlendirilmesi için kişisel verilerimin işlenmesine izin veriyorum.
          Başvurun merkezi sistemde saklanır; hesabını silerek kaldırabilirsin.
        </Text>
      </View>

      <Button
        label={waitlist ? "Yedek listesine katıl" : "Başvuruyu gönder"}
        icon="arrow"
        block
        loading={busy}
        onPress={onSubmit}
        style={{ marginTop: 20 }}
      />

      <View style={styles.info}>
        <Icon name="ticket" size={16} color={colors.blueSoft} />
        <Text style={[type.tiny, { flex: 1 }]}>
          Kayıt sonrası dijital bilet kodu oluşturulur. Bilet “Profil → Biletlerim” altında saklanır.
        </Text>
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  error: { fontFamily: fonts.bodyMedium, fontSize: 11, color: colors.danger, marginTop: 6 },
  note: { fontFamily: fonts.body, fontSize: 10.5, lineHeight: 16, color: colors.muted2, marginTop: 8 },
  info: {
    flexDirection: "row",
    gap: 10,
    alignItems: "flex-start",
    marginTop: 18,
    padding: 12,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.02)",
  },
});
