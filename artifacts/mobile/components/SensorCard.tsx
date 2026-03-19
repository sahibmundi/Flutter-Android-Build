import React from "react";
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  useColorScheme,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import type { SensorReading } from "@/context/AppContext";

interface Props {
  sensor: SensorReading;
  onPress?: () => void;
}

const STATUS_COLORS = {
  safe: Colors.safe,
  moderate: Colors.accentYellow,
  danger: Colors.accentRed,
  unknown: Colors.unknown,
};

const STATUS_LABELS = {
  safe: "Safe",
  moderate: "Moderate",
  danger: "Danger",
  unknown: "N/A",
};

export function SensorCard({ sensor, onPress }: Props) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme !== "light";
  const theme = isDark ? Colors.dark : Colors.light;

  const scale = useSharedValue(1);
  const animStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const statusColor = STATUS_COLORS[sensor.status];
  const statusLabel = STATUS_LABELS[sensor.status];

  const handlePressIn = () => {
    scale.value = withSpring(0.96, { damping: 20, stiffness: 400 });
  };

  const handlePressOut = () => {
    scale.value = withSpring(1, { damping: 20, stiffness: 400 });
  };

  const handlePress = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    onPress?.();
  };

  const displayValue =
    sensor.value !== null
      ? sensor.value.toFixed(1)
      : "--";

  return (
    <Animated.View style={animStyle}>
      <Pressable
        onPress={handlePress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={[
          styles.card,
          {
            backgroundColor: isDark ? Colors.dark.card : Colors.light.card,
            borderColor: isDark ? Colors.dark.border : Colors.light.border,
          },
        ]}
      >
        {/* Status bar at top */}
        <View
          style={[styles.statusBar, { backgroundColor: statusColor }]}
        />

        {/* Icon */}
        <View style={[styles.iconContainer, { backgroundColor: `${statusColor}22` }]}>
          <MaterialCommunityIcons
            name={sensor.icon as any}
            size={22}
            color={statusColor}
          />
        </View>

        {/* Name */}
        <Text style={[styles.sensorName, { color: theme.textSecondary }]}>
          {sensor.name}
        </Text>

        {/* Value */}
        <View style={styles.valueRow}>
          <Text style={[styles.value, { color: theme.text }]}>
            {displayValue}
          </Text>
          <Text style={[styles.unit, { color: theme.textMuted }]}>
            {sensor.unit}
          </Text>
        </View>

        {/* Status badge */}
        <View
          style={[
            styles.badge,
            { backgroundColor: `${statusColor}22`, borderColor: `${statusColor}55` },
          ]}
        >
          <View style={[styles.badgeDot, { backgroundColor: statusColor }]} />
          <Text style={[styles.badgeText, { color: statusColor }]}>
            {statusLabel}
          </Text>
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    alignItems: "flex-start",
    overflow: "hidden",
    gap: 8,
  },
  statusBar: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 3,
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
  },
  iconContainer: {
    width: 40,
    height: 40,
    borderRadius: 12,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 4,
  },
  sensorName: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
    letterSpacing: 0.5,
  },
  valueRow: {
    flexDirection: "row",
    alignItems: "baseline",
    gap: 3,
  },
  value: {
    fontSize: 22,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  unit: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  badge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 20,
    borderWidth: 1,
  },
  badgeDot: {
    width: 5,
    height: 5,
    borderRadius: 3,
  },
  badgeText: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.3,
  },
});
