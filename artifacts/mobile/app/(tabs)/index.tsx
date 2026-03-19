import React, { useCallback } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Speech from "expo-speech";
import { LinearGradient } from "expo-linear-gradient";

import Colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";
import { SensorCard } from "@/components/SensorCard";
import { AQIGauge } from "@/components/AQIGauge";
import { WarningCard } from "@/components/WarningCard";

export default function DashboardScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme !== "light";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";

  const { sensors, aqi, warnings, isLoading, isRefreshing, error, lastUpdated, refreshData } =
    useApp();

  // Text-to-Speech summary
  const speakSummary = useCallback(() => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    const summary = [
      `Air quality is ${aqi.label} with an index of ${aqi.value}.`,
      ...sensors
        .filter((s) => s.value !== null)
        .map((s) => `${s.name}: ${s.value?.toFixed(1)} ${s.unit}, status ${s.status}.`),
    ].join(" ");

    const warningText =
      warnings.length > 0
        ? " Warnings: " + warnings.map((w) => w.message).join(". ")
        : " No warnings detected.";

    Speech.speak(summary + warningText, { rate: 0.9, language: "en-US" });
  }, [aqi, sensors, warnings]);

  const formattedTime = lastUpdated
    ? lastUpdated.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })
    : null;

  const topInset = isWeb ? 67 : insets.top;
  const bottomInset = isWeb ? 34 : 0;

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <ScrollView
        style={styles.flex}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: topInset + 12,
            paddingBottom: bottomInset + 100,
          },
        ]}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={refreshData}
            tintColor={Colors.primary}
          />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>AirSense</Text>
            {formattedTime && (
              <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
                Updated at {formattedTime}
              </Text>
            )}
          </View>
          <Pressable
            onPress={speakSummary}
            style={({ pressed }) => [
              styles.speakBtn,
              {
                backgroundColor: isDark ? Colors.dark.card : Colors.light.card,
                borderColor: isDark ? Colors.dark.border : Colors.light.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}
          >
            <MaterialCommunityIcons
              name="volume-high"
              size={20}
              color={Colors.primary}
            />
          </Pressable>
        </View>

        {/* Error state */}
        {error && (
          <View style={[styles.errorBox, { borderColor: `${Colors.accentRed}44`, backgroundColor: `${Colors.accentRed}11` }]}>
            <MaterialCommunityIcons name="wifi-off" size={18} color={Colors.accentRed} />
            <Text style={[styles.errorText, { color: Colors.accentRed }]}>
              {error}
            </Text>
            <Pressable onPress={refreshData}>
              <Text style={[styles.retryText, { color: Colors.primary }]}>Retry</Text>
            </Pressable>
          </View>
        )}

        {/* AQI Gauge */}
        <View style={styles.section}>
          <AQIGauge aqi={aqi} />
        </View>

        {/* Warnings */}
        {warnings.length > 0 && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
              ACTIVE ALERTS
            </Text>
            <View style={styles.warningsList}>
              {warnings.map((w, i) => (
                <WarningCard key={i} warning={w} />
              ))}
            </View>
          </View>
        )}

        {/* Sensor grid */}
        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: theme.textSecondary }]}>
            SENSORS
          </Text>
          <View style={styles.grid}>
            {sensors.map((sensor) => (
              <View key={sensor.key} style={styles.gridItem}>
                <SensorCard sensor={sensor} />
              </View>
            ))}
          </View>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    paddingHorizontal: 16,
    gap: 8,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  speakBtn: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  errorBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    borderRadius: 12,
    borderWidth: 1,
    padding: 12,
    marginBottom: 4,
  },
  errorText: {
    flex: 1,
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  retryText: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  section: {
    gap: 10,
    marginTop: 12,
  },
  sectionTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.2,
  },
  warningsList: {
    gap: 8,
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 10,
  },
  gridItem: {
    width: "47.5%",
  },
});
