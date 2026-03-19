import React, { useState } from "react";
import {
  StyleSheet,
  Text,
  View,
  Pressable,
  useColorScheme,
} from "react-native";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import type { Warning } from "@/context/AppContext";

interface Props {
  warning: Warning;
}

export function WarningCard({ warning }: Props) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme !== "light";
  const theme = isDark ? Colors.dark : Colors.light;
  const [expanded, setExpanded] = useState(false);

  const color =
    warning.status === "danger" ? Colors.accentRed : Colors.accentYellow;
  const icon =
    warning.status === "danger" ? "alert-circle" : "alert";

  return (
    <Pressable
      onPress={() => setExpanded((e) => !e)}
      style={[
        styles.card,
        {
          backgroundColor: `${color}12`,
          borderColor: `${color}33`,
        },
      ]}
    >
      <View style={styles.header}>
        <View style={styles.leftRow}>
          <MaterialCommunityIcons name={icon as any} size={18} color={color} />
          <View>
            <Text style={[styles.sensor, { color }]}>{warning.sensor}</Text>
            <Text style={[styles.message, { color: theme.text }]}>
              {warning.message}
            </Text>
          </View>
        </View>
        <MaterialCommunityIcons
          name={expanded ? "chevron-up" : "chevron-down"}
          size={18}
          color={theme.textMuted}
        />
      </View>

      {expanded && (
        <View style={[styles.symptomsContainer, { borderTopColor: `${color}22` }]}>
          <Text style={[styles.symptomsTitle, { color: theme.textSecondary }]}>
            Health Effects:
          </Text>
          {warning.symptoms.map((s, i) => (
            <View key={i} style={styles.symptomRow}>
              <View style={[styles.bullet, { backgroundColor: color }]} />
              <Text style={[styles.symptom, { color: theme.text }]}>{s}</Text>
            </View>
          ))}
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    gap: 10,
  },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  leftRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    flex: 1,
  },
  sensor: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
  },
  message: {
    fontSize: 13,
    fontFamily: "Inter_500Medium",
  },
  symptomsContainer: {
    borderTopWidth: 1,
    paddingTop: 10,
    gap: 6,
  },
  symptomsTitle: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.3,
    marginBottom: 2,
  },
  symptomRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  bullet: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
  symptom: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
});
