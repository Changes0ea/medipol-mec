import React, { useState } from "react";
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, View } from "react-native";
import { colors, fonts, space, type } from "../theme";
import { Button, Field, Icon, Pill } from "../components/ui";
import { Screen } from "../components/Screen";
import { isValidEmail } from "../lib/format";
import { useApp } from "../context/AppContext";
import type { RootScreenProps } from "../navigation/types";

type Errors = Partial<Record<"name" | "email" | "department", string>>;

export default function AuthScreen({ route, navigation }: RootScreenProps<"Auth">) {
  const { signIn } = useApp();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [department, setDepartment] = useState("");
  const [errors, setErrors] = useState<Errors>({});
  const [busy, setBusy] = useState(false);

  const submit = async () => {
    const next: Errors = {};
    if (!name.trim()) next.name = "Ad soyad zorunlu.";
    if (!isValidEmail(email)) next.email = "Üniversite e-postanı gir.";
    if (!department.trim()) next.department = "Bölüm ve sınıf bilgisi zorunlu.";
    setErrors(next);
    if (Object.keys(next).length) return;

    setBusy(true);
    await signIn({ name, email, department });
    setBusy(false);

    const redirect = route.params?.redirect;
    const slug = route.params?.slug;
    if (redirect === "apply" && slug) {
      navigation.replace("Apply", { slug });
    } else {
      navigation.goBack();
    }
  };

  return (
    <Screen onBack={() => navigation.goBack()} title="Giriş" header>
      <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          <View style={styles.badgeRow}>
            <Pill label="Prototip giriş" tone="blue" icon="bolt" />
            <Text style={type.tiny}>Şifre gerekmez · veriler cihazda kalır</Text>
          </View>
          <Text style={[type.h1, { marginTop: 14, fontSize: 30 }]}>
            Kulübe{"\n"}
            <Text style={{ color: colors.blueSoft }}>hoş geldin.</Text>
          </Text>
          <Text style={[type.body, { marginTop: 10 }]}>
            Medipol e-postanla giriş yap; etkinlik başvuruları, dijital biletler ve Private
            başvurun tek profilde toplansın.
          </Text>

          <View style={{ gap: 14, marginTop: 22 }}>
            <Field label="Ad soyad" required value={name} onChangeText={setName} placeholder="Adın ve soyadın" error={errors.name} />
            <Field
              label="Medipol e-postası"
              required
              value={email}
              onChangeText={setEmail}
              placeholder="ad.soyad@medipol.edu.tr"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              error={errors.email}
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

          <Button label="Giriş yap" icon="arrow" block loading={busy} onPress={submit} style={{ marginTop: 20 }} />

          <View style={styles.note}>
            <Icon name="shield" size={15} color={colors.blueSoft} />
            <Text style={[type.tiny, { flex: 1 }]}>
              Üretim sürümünde e-posta doğrulama, Google ve Apple ile giriş, rol atama ve KVKK
              açık rıza kaydı burada devreye girer.
            </Text>
          </View>

          <Text style={styles.footer}>
            Giriş yaparak topluluk kurallarını ve KVKK aydınlatma metnini kabul etmiş olursun.
          </Text>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  badgeRow: { flexDirection: "row", alignItems: "center", gap: 8, flexWrap: "wrap" },
  note: {
    flexDirection: "row",
    gap: 9,
    alignItems: "flex-start",
    marginTop: 18,
    padding: 12,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(255,255,255,0.02)",
  },
  footer: {
    marginTop: 18,
    fontFamily: fonts.body,
    fontSize: 10,
    lineHeight: 15,
    color: colors.muted2,
    textAlign: "center",
    paddingHorizontal: space.md,
  },
});
