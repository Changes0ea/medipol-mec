import React, { useEffect, useState } from "react";
import { StatusBar } from "expo-status-bar";
import { useFonts } from "expo-font";
import * as SplashScreen from "expo-splash-screen";
import { View, ActivityIndicator, StyleSheet } from "react-native";
import { NavigationContainer, DarkTheme } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";
import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { GestureHandlerRootView } from "react-native-gesture-handler";

import { AppProvider, useApp } from "./src/context/AppContext";
import { colors, fonts } from "./src/theme";
import { Icon } from "./src/components/ui";
import LaunchSplash from "./src/components/LaunchSplash";
import GlobalOverlays from "./src/components/GlobalOverlays";
import type { RootStackParamList, TabParamList } from "./src/navigation/types";

import FeedScreen from "./src/screens/FeedScreen";
import PostDetailScreen from "./src/screens/PostDetailScreen";
import ReelsScreen from "./src/screens/ReelsScreen";
import EventsScreen from "./src/screens/EventsScreen";
import EventDetailScreen from "./src/screens/EventDetailScreen";
import ApplyScreen from "./src/screens/ApplyScreen";
import TicketScreen from "./src/screens/TicketScreen";
import GamePlayScreen from "./src/screens/GamePlayScreen";
import PrivateScreen from "./src/screens/PrivateScreen";
import PrivateApplyScreen from "./src/screens/PrivateApplyScreen";
import GamesScreen from "./src/screens/GamesScreen";
import ProfileScreen from "./src/screens/ProfileScreen";
import AuthScreen from "./src/screens/AuthScreen";
import SavedScreen from "./src/screens/SavedScreen";
import ScannerScreen from "./src/screens/ScannerScreen";

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<TabParamList>();

// Açılış animasyonu ilk karesini çizene kadar yerel splash ekranda kalsın.
SplashScreen.preventAutoHideAsync().catch(() => undefined);

const SPLASH_HARD_CAP_MS = 12000;

const TAB_ICON: Record<keyof TabParamList, string> = {
  Feed: "home",
  Reels: "play",
  Events: "calendar",
  Games: "gamepad",
  Profile: "user",
};

function Tabs() {
  return (
    <Tab.Navigator
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarActiveTintColor: colors.blueSoft,
        tabBarInactiveTintColor: colors.muted2,
        tabBarStyle: {
          backgroundColor: "rgba(6,11,23,0.98)",
          borderTopColor: colors.line,
          borderTopWidth: 1,
          height: 82,
          paddingTop: 8,
          paddingBottom: 24,
        },
        tabBarLabelStyle: {
          fontFamily: fonts.bodyMedium,
          fontSize: 10,
          letterSpacing: 0.2,
        },
        tabBarIcon: ({ color, size }) => (
          <Icon name={TAB_ICON[route.name]} size={size - 2} color={color} />
        ),
      })}
    >
      <Tab.Screen name="Feed" component={FeedScreen} options={{ title: "Akış" }} />
      <Tab.Screen name="Reels" component={ReelsScreen} options={{ title: "Reels" }} />
      <Tab.Screen name="Events" component={EventsScreen} options={{ title: "Etkinlikler" }} />
      <Tab.Screen name="Games" component={GamesScreen} options={{ title: "Oyunlar" }} />
      <Tab.Screen name="Profile" component={ProfileScreen} options={{ title: "Profil" }} />
    </Tab.Navigator>
  );
}

function Root() {
  const { ready } = useApp();
  const [splashDone, setSplashDone] = useState(false);

  // Güvenlik ağı: video veya hazırlık takılırsa splash'i yine de kapat.
  useEffect(() => {
    const timer = setTimeout(() => setSplashDone(true), SPLASH_HARD_CAP_MS);
    return () => clearTimeout(timer);
  }, []);

  const hideNativeSplash = () => {
    SplashScreen.hideAsync().catch(() => undefined);
  };

  return (
    <View style={styles.root}>
      {ready ? (
        <NavigationContainer
          theme={{
            ...DarkTheme,
            colors: {
              ...DarkTheme.colors,
              background: colors.bg,
              card: colors.panel,
              text: colors.text,
              border: colors.line,
              primary: colors.blue,
            },
          }}
        >
          <Stack.Navigator
            screenOptions={{
              headerShown: false,
              contentStyle: { backgroundColor: colors.bg },
              animation: "slide_from_right",
            }}
          >
            <Stack.Screen name="Tabs" component={Tabs} />
            <Stack.Screen name="PostDetail" component={PostDetailScreen} />
            <Stack.Screen name="EventDetail" component={EventDetailScreen} />
            <Stack.Screen
              name="Apply"
              component={ApplyScreen}
              options={{ presentation: "modal", animation: "slide_from_bottom" }}
            />
            <Stack.Screen
              name="Ticket"
              component={TicketScreen}
              options={{ presentation: "modal", animation: "slide_from_bottom" }}
            />
            <Stack.Screen name="GamePlay" component={GamePlayScreen} />
            <Stack.Screen name="Private" component={PrivateScreen} />
            <Stack.Screen name="PrivateApply" component={PrivateApplyScreen} />
            <Stack.Screen name="Saved" component={SavedScreen} />
            <Stack.Screen
              name="Scanner"
              component={ScannerScreen}
              options={{ presentation: "modal" }}
            />
            <Stack.Screen
              name="Auth"
              component={AuthScreen}
              options={{ presentation: "modal", animation: "slide_from_bottom" }}
            />
          </Stack.Navigator>
        </NavigationContainer>
      ) : (
        <View style={styles.boot}>
          <ActivityIndicator color={colors.blue} />
        </View>
      )}

      <GlobalOverlays />

      {!splashDone ? (
        <LaunchSplash
          waitFor={!ready}
          onFirstFrame={hideNativeSplash}
          onDone={() => {
            // Kullanıcı videoyu ilk kareden önce atlarsa yerel splash de kapansın.
            hideNativeSplash();
            setSplashDone(true);
          }}
        />
      ) : null}
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Sora_400: require("./assets/fonts/Sora-Regular.ttf"),
    Sora_600: require("./assets/fonts/Sora-SemiBold.ttf"),
    Sora_700: require("./assets/fonts/Sora-Bold.ttf"),
    Inter_400: require("./assets/fonts/Inter-Regular.ttf"),
    Inter_500: require("./assets/fonts/Inter-Medium.ttf"),
    Inter_600: require("./assets/fonts/Inter-SemiBold.ttf"),
    Inter_700: require("./assets/fonts/Inter-Bold.ttf"),
  });

  useEffect(() => {
    // Fontlar bir sorun nedeniyle yüklenemezse yerel splash ekranda kalmasın.
    const timer = setTimeout(() => {
      SplashScreen.hideAsync().catch(() => undefined);
    }, 4000);
    return () => clearTimeout(timer);
  }, []);

  if (!fontsLoaded) {
    return (
      <View style={styles.boot}>
        <ActivityIndicator color={colors.blue} />
      </View>
    );
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <AppProvider>
          <StatusBar style="light" />
          <Root />
        </AppProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    backgroundColor: colors.bg,
  },
  boot: {
    flex: 1,
    backgroundColor: colors.bg,
    alignItems: "center",
    justifyContent: "center",
  },
});
