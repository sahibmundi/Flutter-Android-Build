import React, { useEffect } from "react";
import { StyleSheet, Text, View, useColorScheme } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  Easing,
} from "react-native-reanimated";
import Colors from "@/constants/colors";
import type { AQIInfo } from "@/context/AppContext";

interface Props {
  aqi: AQIInfo;
}

const AQI_COLORS = {
  safe: Colors.safe,
  moderate: Colors.accentYellow,
  danger: Colors.accentRed,
  unknown: Colors.unknown,
};

const AQI_RANGES = [
  { label: "Good", max: 50, color: Colors.safe },
  { label: "Moderate", max: 100, color: Colors.accentYellow },
  { label: "Sensitive", max: 150, color: "#FF9800" },
  { label: "Unhealthy", max: 200, color: Colors.accentRed },
  { label: "Hazardous", max: 300, color: "#9C27B0" },
];

export function AQIGauge({ aqi }: Props) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme !== "light";
  const theme = isDark ? Colors.dark : Colors.light;

  const fillWidth = useSharedValue(0);
  const aqiColor = AQI_COLORS[aqi.status];

  useEffect(() => {
    const pct = Math.min((aqi.value / 300) * 100, 100);
    fillWidth.value = withTiming(pct, {
      duration: 1200,
      easing: Easing.out(Easing.cubic),
    });
  }, [aqi.value]);

  const animStyle = useAnimatedStyle(() => ({
    width: `${fillWidth.value}%`,
  }));

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: isDark ? Colors.dark.card : Colors.light.card,
          borderColor: isDark ? Colors.dark.border : Colors.light.border,
        },
      ]}
    >
      <View style={styles.header}>
        <View>
          <Text style={[styles.label, { color: theme.textSecondary }]}>
            Air Quality Index
          </Text>
          <Text style={[styles.aqiLabel, { color: aqiColor }]}>
            {aqi.label}
          </Text>
        </View>
        <View style={[styles.aqiValueBox, { borderColor: `${aqiColor}44`, backgroundColor: `${aqiColor}15` }]}>
          <Text style={[styles.aqiValue, { color: aqiColor }]}>
            {aqi.value}
          </Text>
          <Text style={[styles.aqiUnit, { color: theme.textMuted }]}>AQI</Text>
        </View>
      </View>

      {/* Progress bar */}
      <View style={[styles.trackContainer, { backgroundColor: isDark ? Colors.dark.border : Colors.light.border }]}>
        <Animated.View
          style={[styles.fill, animStyle, { backgroundColor: aqiColor }]}
        />
      </View>

      {/* Scale labels */}
      <View style={styles.scaleRow}>
        {AQI_RANGES.map((r) => (
          <View key={r.label} style={styles.scaleItem}>
            <View style={[styles.scaleDot, { backgroundColor: r.color }]} />
            <Text style={[styles.scaleLabel, { color: theme.textMuted }]}>
              {r.label}
            </Text>
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    gap: 14,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  label: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  aqiLabel: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.3,
  },
  aqiValueBox: {
    alignItems: "center",
    justifyContent: "center",
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 2,
  },
  aqiValue: {
    fontSize: 24,
    fontFamily: "Inter_700Bold",
    letterSpacing: -1,
  },
  aqiUnit: {
    fontSize: 10,
    fontFamily: "Inter_500Medium",
    marginTop: -2,
  },
  trackContainer: {
    height: 8,
    borderRadius: 4,
    overflow: "hidden",
  },
  fill: {
    height: "100%",
    borderRadius: 4,
  },
  scaleRow: {
    flexDirection: "row",
    justifyContent: "space-between",
  },
  scaleItem: {
    alignItems: "center",
    gap: 3,
  },
  scaleDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  scaleLabel: {
    fontSize: 8,
    fontFamily: "Inter_400Regular",
  },
});
