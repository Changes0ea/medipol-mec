import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import * as Haptics from "expo-haptics";
import { colors, fonts, radius, space, type } from "../theme";
import { Button, Card, Icon, Pill } from "../components/ui";
import { Screen } from "../components/Screen";
import { GAMES, QUIZ } from "../data";
import { useApp } from "../context/AppContext";
import type { RootScreenProps } from "../navigation/types";

const buzz = (style: Haptics.ImpactFeedbackStyle = Haptics.ImpactFeedbackStyle.Light) =>
  Haptics.impactAsync(style).catch(() => undefined);

/* --------------------------------------------------------------- Reflex */

function ReflexGame({ onFinish }: { onFinish: (score: number) => void }) {
  const [target, setTarget] = useState(4);
  const [score, setScore] = useState(0);
  const [time, setTime] = useState(20);
  const [running, setRunning] = useState(true);

  useEffect(() => {
    if (!running) return;
    if (time <= 0) {
      setRunning(false);
      onFinish(score);
      return;
    }
    const id = setTimeout(() => setTime((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [time, running, score, onFinish]);

  const tap = (i: number) => {
    if (!running) return;
    if (i === target) {
      buzz(Haptics.ImpactFeedbackStyle.Medium);
      setScore((s) => s + 1);
      let next = target;
      while (next === target) next = Math.floor(Math.random() * 9);
      setTarget(next);
    } else {
      buzz(Haptics.ImpactFeedbackStyle.Heavy);
      setScore((s) => Math.max(0, s - 1));
    }
  };

  return (
    <View style={{ gap: 16 }}>
      <View style={styles.hudRow}>
        <Pill label={`SÜRE ${time}s`} tone={time <= 5 ? "blue" : "default"} icon="clock" />
        <Pill label={`SKOR ${score}`} tone="green" icon="bolt" />
      </View>
      <Text style={[type.h4, { textAlign: "center" }]}>Bozulan sunucuyu bul ve dokun.</Text>
      <View style={styles.grid9}>
        {Array.from({ length: 9 }).map((_, i) => {
          const on = i === target;
          return (
            <Pressable
              key={i}
              onPress={() => tap(i)}
              style={[styles.cell, on && styles.cellOn]}
              accessibilityRole="button"
              accessibilityLabel={on ? "Hedef" : "Boş hücre"}
            >
              {on ? <Icon name="bolt" size={22} color={colors.white} /> : <View style={styles.cellDot} />}
            </Pressable>
          );
        })}
      </View>
      <Text style={[type.tiny, { textAlign: "center" }]}>
        Doğru dokunuş +1, yanlış dokunuş -1. 20 saniyede kaç sunucu kurtarabilirsin?
      </Text>
    </View>
  );
}

/* ----------------------------------------------------------------- Quiz */

function QuizGame({ onFinish }: { onFinish: (score: number) => void }) {
  const [index, setIndex] = useState(0);
  const [selected, setSelected] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const q = QUIZ[index];

  const choose = (i: number) => {
    if (selected !== null) return;
    setSelected(i);
    const correct = i === q.answer;
    if (correct) {
      setScore((s) => s + 1);
      buzz(Haptics.ImpactFeedbackStyle.Light);
    } else {
      buzz(Haptics.ImpactFeedbackStyle.Heavy);
    }
    setTimeout(() => {
      if (index + 1 >= QUIZ.length) {
        onFinish(score + (correct ? 1 : 0));
      } else {
        setIndex((v) => v + 1);
        setSelected(null);
      }
    }, 900);
  };

  return (
    <View style={{ gap: 16 }}>
      <View style={styles.hudRow}>
        <Pill label={`SORU ${index + 1}/${QUIZ.length}`} icon="spark" />
        <Pill label={`SKOR ${score}`} tone="green" icon="trophy" />
      </View>
      <Text style={type.h3}>{q.q}</Text>
      <View style={{ gap: 8 }}>
        {q.options.map((opt, i) => {
          const isCorrect = selected !== null && i === q.answer;
          const isWrong = selected === i && i !== q.answer;
          return (
            <Pressable
              key={opt}
              onPress={() => choose(i)}
              style={[
                styles.option,
                isCorrect && { borderColor: colors.green, backgroundColor: "rgba(70,224,168,0.12)" },
                isWrong && { borderColor: colors.danger, backgroundColor: "rgba(255,107,129,0.1)" },
              ]}
              accessibilityRole="button"
            >
              <Text style={styles.optionKey}>{String.fromCharCode(65 + i)}</Text>
              <Text style={[type.body, { flex: 1, color: colors.textSoft }]}>{opt}</Text>
              {isCorrect ? <Icon name="check" size={16} color={colors.green} /> : null}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/* --------------------------------------------------------------- Memory */

const PAIRS = [
  { key: "seed", label: "Seed", icon: "spark" },
  { key: "series", label: "Series A", icon: "bolt" },
  { key: "ipo", label: "IPO", icon: "trophy" },
  { key: "exit", label: "Exit", icon: "arrow" },
];

type MemoryCard = { id: number; key: string; label: string; icon: string };

function buildDeck(): MemoryCard[] {
  const deck = PAIRS.flatMap((p, i) => [
    { id: i * 2, key: p.key, label: p.label, icon: p.icon },
    { id: i * 2 + 1, key: p.key, label: p.label, icon: p.icon },
  ]);
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  return deck;
}

function MemoryGame({ onFinish }: { onFinish: (score: number) => void }) {
  const [deck] = useState<MemoryCard[]>(buildDeck);
  const [flipped, setFlipped] = useState<number[]>([]);
  const [matched, setMatched] = useState<string[]>([]);
  const [moves, setMoves] = useState(0);
  const lock = useRef(false);

  const flip = (card: MemoryCard) => {
    if (lock.current || flipped.includes(card.id) || matched.includes(card.key)) return;
    const next = [...flipped, card.id];
    setFlipped(next);
    if (next.length === 2) {
      setMoves((m) => m + 1);
      const [a, b] = next.map((id) => deck.find((c) => c.id === id)!);
      if (a.key === b.key) {
        buzz(Haptics.ImpactFeedbackStyle.Light);
        const nextMatched = [...matched, a.key];
        setMatched(nextMatched);
        setFlipped([]);
        if (nextMatched.length === PAIRS.length) {
          setTimeout(() => onFinish(Math.max(1, 16 - moves)), 400);
        }
      } else {
        lock.current = true;
        setTimeout(() => {
          setFlipped([]);
          lock.current = false;
        }, 750);
      }
    }
  };

  return (
    <View style={{ gap: 16 }}>
      <View style={styles.hudRow}>
        <Pill label={`HAMLE ${moves}`} icon="refresh" />
        <Pill label={`${matched.length}/${PAIRS.length} EŞLEŞME`} tone="green" icon="check" />
      </View>
      <Text style={[type.h4, { textAlign: "center" }]}>Yatırımcı–girişimci eşlerini bul.</Text>
      <View style={styles.memoryGrid}>
        {deck.map((card) => {
          const open = flipped.includes(card.id) || matched.includes(card.key);
          return (
            <Pressable
              key={card.id}
              onPress={() => flip(card)}
              style={[styles.memoryCard, open && styles.memoryCardOpen]}
              accessibilityRole="button"
              accessibilityLabel={open ? card.label : "Kapalı kart"}
            >
              {open ? (
                <>
                  <Icon name={card.icon} size={20} color={colors.blueSoft} />
                  <Text style={styles.memoryLabel}>{card.label}</Text>
                </>
              ) : (
                <Text style={styles.memoryMark}>MEC</Text>
              )}
            </Pressable>
          );
        })}
      </View>
      <Text style={[type.tiny, { textAlign: "center" }]}>
        Daha az hamle, daha yüksek skor. Tüm eşleşmeler bulunca oyun biter.
      </Text>
    </View>
  );
}

/* ----------------------------------------------------------------- Main */

export default function GamePlayScreen({ route, navigation }: RootScreenProps<"GamePlay">) {
  const game = GAMES.find((g) => g.id === route.params.gameId) ?? GAMES[0];
  const { recordScore, bestScore } = useApp();
  const [result, setResult] = useState<number | null>(null);
  const [round, setRound] = useState(0);
  const recorded = useRef(false);

  const finish = useCallback(
    (score: number) => {
      setResult(score);
      if (!recorded.current) {
        recorded.current = true;
        recordScore(game.id, Math.max(0, Math.round(score)));
      }
    },
    [game.id, recordScore]
  );

  const restart = () => {
    recorded.current = false;
    setResult(null);
    setRound((r) => r + 1);
  };

  const body = useMemo(() => {
    if (!game.playable) {
      return (
        <View style={styles.locked}>
          <View style={styles.lockedIcon}>
            <Icon name="lock" size={26} color={colors.blueSoft} />
          </View>
          <Text style={[type.h3, { marginTop: 14, textAlign: "center" }]}>{game.name} yakında</Text>
          <Text style={[type.body, { textAlign: "center", marginTop: 8 }]}>
            Bu oyun paketinin bir sonraki sürümünde açılacak. Diğer oyunlar şimdiden çevrimdışı
            oynanabilir.
          </Text>
          <Button
            label="Oynanabilir oyunlara dön"
            icon="arrow"
            style={{ marginTop: 18, alignSelf: "center" }}
            onPress={() => navigation.goBack()}
          />
        </View>
      );
    }
    if (result !== null) {
      const best = Math.max(bestScore(game.id), result);
      return (
        <View style={styles.result}>
          <LinearGradient colors={["rgba(47,107,255,0.22)", "rgba(4,7,15,0.1)"]} style={styles.resultIcon}>
            <Icon name="trophy" size={30} color={colors.blueSoft} />
          </LinearGradient>
          <Text style={[type.eyebrow, { marginTop: 16 }]}>Oyun bitti</Text>
          <Text style={styles.resultScore}>{result}</Text>
          <Text style={type.small}>puan · en iyi {best}</Text>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 22 }}>
            <Button label="Tekrar oyna" icon="refresh" onPress={restart} />
            <Button label="Katalog" variant="ghost" onPress={() => navigation.goBack()} />
          </View>
          <View style={styles.offlineBadge}>
            <Icon name="wifiOff" size={13} color={colors.green} />
            <Text style={[type.tiny, { color: colors.green }]}>Çevrimdışı kaydedildi</Text>
          </View>
        </View>
      );
    }
    if (game.id === "g07") return <ReflexGame key={round} onFinish={finish} />;
    if (game.id === "g10") return <QuizGame key={round} onFinish={finish} />;
    return <MemoryGame key={round} onFinish={finish} />;
  }, [game, result, round, finish, navigation, bestScore]);

  return (
    <Screen onBack={() => navigation.goBack()} title={game.name}>
      <View style={styles.head}>
        <View style={[styles.headIcon, { borderColor: `${game.accent}66`, backgroundColor: `${game.accent}1A` }]}>
          <Icon name="gamepad" size={20} color={game.accent} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={type.h4}>{game.name}</Text>
          <Text style={type.tiny}>
            {game.genre} · {game.minutes} dk · çevrimdışı
          </Text>
        </View>
        <Pill label="OFFLINE" tone="green" icon="wifiOff" />
      </View>
      <Card style={{ marginTop: 16 }}>{body}</Card>
      <Text style={styles.note}>
        Skorlar cihazında SQLite/AsyncStorage içinde tutulur; internet geldiğinde liderlik
        tablosuna senkronize edilecek şekilde tasarlandı.
      </Text>
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: "row", alignItems: "center", gap: 12 },
  headIcon: {
    width: 44,
    height: 44,
    borderRadius: 13,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  hudRow: { flexDirection: "row", justifyContent: "space-between", gap: 8, flexWrap: "wrap" },
  grid9: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 8 },
  cell: {
    width: "31.4%",
    aspectRatio: 1,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(4,7,15,0.5)",
    alignItems: "center",
    justifyContent: "center",
  },
  cellOn: { backgroundColor: colors.blue, borderColor: colors.blueBright },
  cellDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: "rgba(127,180,255,0.28)" },
  option: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    padding: 13,
    borderRadius: 13,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(4,7,15,0.4)",
  },
  optionKey: {
    width: 22,
    height: 22,
    borderRadius: 11,
    textAlign: "center",
    lineHeight: 22,
    backgroundColor: "rgba(127,180,255,0.12)",
    color: colors.blueSoft,
    fontFamily: fonts.bodyBold,
    fontSize: 11,
    overflow: "hidden",
  },
  memoryGrid: { flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between", gap: 8 },
  memoryCard: {
    width: "23.4%",
    aspectRatio: 0.86,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: colors.line,
    backgroundColor: "rgba(4,7,15,0.5)",
    alignItems: "center",
    justifyContent: "center",
    gap: 5,
  },
  memoryCardOpen: {
    borderColor: "rgba(127,180,255,0.45)",
    backgroundColor: "rgba(47,107,255,0.14)",
  },
  memoryMark: { fontFamily: fonts.displayBold, fontSize: 11, color: "rgba(127,180,255,0.5)" },
  memoryLabel: { fontFamily: fonts.bodyMedium, fontSize: 9, color: colors.textSoft },
  locked: { alignItems: "center", paddingVertical: 24 },
  lockedIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "rgba(47,107,255,0.12)",
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.3)",
    alignItems: "center",
    justifyContent: "center",
  },
  result: { alignItems: "center", paddingVertical: 18 },
  resultIcon: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 1,
    borderColor: "rgba(127,180,255,0.35)",
    alignItems: "center",
    justifyContent: "center",
  },
  resultScore: { fontFamily: fonts.displayBold, fontSize: 48, color: colors.text, marginTop: 8, letterSpacing: -2 },
  offlineBadge: { flexDirection: "row", alignItems: "center", gap: 6, marginTop: 22 },
  note: { ...type.tiny, marginTop: 16, lineHeight: 16, textAlign: "center" },
});
