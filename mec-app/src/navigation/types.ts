import type { NativeStackScreenProps } from "@react-navigation/native-stack";
import type { BottomTabScreenProps } from "@react-navigation/bottom-tabs";
import type { CompositeScreenProps } from "@react-navigation/native";

export type TabParamList = {
  Feed: undefined;
  Reels: undefined;
  Events: undefined;
  Games: undefined;
  Profile: undefined;
};

export type RootStackParamList = {
  Tabs: { screen?: keyof TabParamList } | undefined;
  PostDetail: { slug: string };
  EventDetail: { slug: string };
  Apply: { slug: string };
  Ticket: { code: string };
  GamePlay: { gameId: string };
  Private: undefined;
  PrivateApply: undefined;
  Saved: undefined;
  Scanner: undefined;
  Auth: { redirect?: "apply"; slug?: string } | undefined;
};

export type RootScreenProps<T extends keyof RootStackParamList> = NativeStackScreenProps<
  RootStackParamList,
  T
>;

export type TabScreenProps<T extends keyof TabParamList> = CompositeScreenProps<
  BottomTabScreenProps<TabParamList, T>,
  NativeStackScreenProps<RootStackParamList>
>;
