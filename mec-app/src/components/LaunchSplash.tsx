import React, { useCallback, useEffect, useRef, useState } from "react";
import { Animated, Easing, Pressable, StyleSheet } from "react-native";
import { useVideoPlayer, VideoView } from "expo-video";

type Props = {
  /** Video bittiğinde (veya atlandığında) çağrılır. Yanlışlıkla iki kez çağrılmaz. */
  onDone: () => void;
  /** İlk kare ekrana geldiğinde çağrılır; yerel splash bu anda gizlenir. */
  onFirstFrame?: () => void;
  /** true ise video bitse de uygulama hazır olana kadar bekler. */
  waitFor?: boolean;
};

const MAX_MS = 9000; // video oynatılamazsa bu süre sonunda devam et
const MIN_MS = 1200; // çok hızlı geçişte animasyon görünür kalsın
const FIRST_FRAME_FALLBACK_MS = 1500;
const VIDEO = require("../../assets/splash/launch.mp4");

/**
 * Açılış animasyonu: tam ekran, sessiz, tek seferlik video.
 *
 * - Arka plan #04070F; video ilk karesine kadar yerel splash görünür (beyaz parlama yok).
 * - Dokununca atlanır.
 * - Video bitince, hata alırsa veya zaman aşımında yumuşak fade ile kapanır.
 */
export default function LaunchSplash({ onDone, onFirstFrame, waitFor = false }: Props) {
  const startedAt = useRef(Date.now());
  const finished = useRef(false);
  const firstFrameSent = useRef(false);
  const [videoDone, setVideoDone] = useState(false);
  const [hidden, setHidden] = useState(false);
  const opacity = useRef(new Animated.Value(1)).current;

  const signalFirstFrame = useCallback(() => {
    if (firstFrameSent.current) return;
    firstFrameSent.current = true;
    onFirstFrame?.();
  }, [onFirstFrame]);

  const finish = useCallback(() => {
    if (finished.current) return;
    finished.current = true;
    Animated.timing(opacity, {
      toValue: 0,
      duration: 420,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start(() => {
      setHidden(true);
      onDone();
    });
  }, [onDone, opacity]);

  const markVideoDone = useCallback(() => {
    setVideoDone(true);
    const elapsed = Date.now() - startedAt.current;
    if (elapsed < MIN_MS) {
      setTimeout(() => {
        if (!waitFor) finish();
      }, MIN_MS - elapsed);
    } else if (!waitFor) {
      finish();
    }
  }, [finish, waitFor]);

  const player = useVideoPlayer(VIDEO, (p) => {
    p.muted = true;
    p.loop = false;
    p.play();
  });

  useEffect(() => {
    const endSub = player.addListener("playToEnd", markVideoDone);
    const statusSub = player.addListener("statusChange", ({ status, error }) => {
      if (status === "error" || (status === "idle" && error)) {
        markVideoDone();
      }
      if (status === "readyToPlay") {
        signalFirstFrame();
      }
    });

    const maxTimer = setTimeout(markVideoDone, MAX_MS);
    const firstFrameTimer = setTimeout(signalFirstFrame, FIRST_FRAME_FALLBACK_MS);

    return () => {
      endSub.remove();
      statusSub.remove();
      clearTimeout(maxTimer);
      clearTimeout(firstFrameTimer);
    };
  }, [player, markVideoDone, signalFirstFrame]);

  // Uygulama hazırsa video bitince kapat.
  useEffect(() => {
    if (videoDone && !waitFor) finish();
  }, [videoDone, waitFor, finish]);

  if (hidden) return null;

  return (
    <Animated.View style={[styles.root, { opacity }]} pointerEvents="auto" accessibilityViewIsModal>
      <Pressable
        style={StyleSheet.absoluteFill}
        onPress={finish}
        accessibilityLabel="Açılış animasyonunu atla"
      >
        <VideoView
          player={player}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          nativeControls={false}
          fullscreenOptions={{ enable: false }}
          allowsPictureInPicture={false}
          onFirstFrameRender={signalFirstFrame}
          pointerEvents="none"
        />
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  root: {
    position: "absolute",
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    backgroundColor: "#04070F",
    zIndex: 999,
  },
});
