import React, { useMemo, useState } from "react";
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import Colors from "@/constants/colors";
import { useApp, SENSORS, FeedEntry } from "@/context/AppContext";

type SortDir = "asc" | "desc";

function generateCSV(data: FeedEntry[]): string {
  const header = ["Timestamp", ...SENSORS.map((s) => s.name)].join(",");
  const rows = data.map((row) => {
    const time = new Date(row.created_at).toISOString();
    const vals = SENSORS.map((s) => {
      const v = row[s.key as keyof FeedEntry];
      return v !== undefined && v !== null ? parseFloat(v).toFixed(2) : "";
    });
    return [time, ...vals].join(",");
  });
  return [header, ...rows].join("\n");
}

export default function DataScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme !== "light";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topInset = isWeb ? 67 : insets.top;
  const bottomInset = isWeb ? 34 : 0;

  const { historicalData } = useApp();
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const sorted = useMemo(() => {
    return [...historicalData].sort((a, b) => {
      const ta = new Date(a.created_at).getTime();
      const tb = new Date(b.created_at).getTime();
      return sortDir === "desc" ? tb - ta : ta - tb;
    });
  }, [historicalData, sortDir]);

  const handleExport = () => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
    const csv = generateCSV(historicalData);
    if (Platform.OS === "web") {
      const blob = new Blob([csv], { type: "text/csv" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `airsense_${Date.now()}.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } else {
      Alert.alert(
        "Export CSV",
        `${historicalData.length} records ready.\n\nCSV preview:\n${csv.slice(0, 200)}...`,
        [{ text: "OK" }]
      );
    }
  };

  const renderItem = ({ item, index }: { item: FeedEntry; index: number }) => {
    const time = new Date(item.created_at);
    const timeStr = `${time.toLocaleDateString([], { month: "short", day: "numeric" })} ${time.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}`;

    return (
      <View
        style={[
          styles.row,
          {
            backgroundColor:
              index % 2 === 0
                ? isDark
                  ? Colors.dark.card
                  : Colors.light.card
                : isDark
                ? Colors.dark.surface
                : Colors.light.surface,
          },
        ]}
      >
        <Text style={[styles.cellTime, { color: theme.textSecondary }]} numberOfLines={1}>
          {timeStr}
        </Text>
        {SENSORS.map((s) => {
          const raw = item[s.key as keyof FeedEntry];
          const val =
            raw !== undefined && raw !== null ? parseFloat(raw).toFixed(1) : "--";
          return (
            <Text key={s.key} style={[styles.cell, { color: theme.text }]}>
              {val}
            </Text>
          );
        })}
      </View>
    );
  };

  return (
    <View style={[styles.flex, { backgroundColor: theme.background }]}>
      <View
        style={[
          styles.headerContainer,
          {
            paddingTop: topInset + 12,
            backgroundColor: theme.background,
          },
        ]}
      >
        <View style={styles.topRow}>
          <View>
            <Text style={[styles.title, { color: theme.text }]}>Data Log</Text>
            <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
              {historicalData.length} records
            </Text>
          </View>
          <View style={styles.headerActions}>
            <Pressable
              onPress={() => setSortDir((d) => (d === "desc" ? "asc" : "desc"))}
              style={({ pressed }) => [
                styles.iconBtn,
                {
                  backgroundColor: isDark ? Colors.dark.card : Colors.light.card,
                  borderColor: isDark ? Colors.dark.border : Colors.light.border,
                  opacity: pressed ? 0.7 : 1,
                },
              ]}
            >
              <MaterialCommunityIcons
                name={sortDir === "desc" ? "sort-descending" : "sort-ascending"}
                size={18}
                color={Colors.primary}
              />
            </Pressable>
            <Pressable
              onPress={handleExport}
              style={({ pressed }) => [
                styles.exportBtn,
                { opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <MaterialCommunityIcons
                name="download"
                size={16}
                color="#fff"
              />
              <Text style={styles.exportText}>CSV</Text>
            </Pressable>
          </View>
        </View>

        {/* Column headers */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.tableHeaderScroll}
        >
          <View
            style={[
              styles.tableHeader,
              {
                backgroundColor: isDark ? Colors.dark.border : Colors.light.border,
              },
            ]}
          >
            <Text style={[styles.headerCell, styles.headerTime, { color: theme.textSecondary }]}>
              Time
            </Text>
            {SENSORS.map((s) => (
              <Text key={s.key} style={[styles.headerCell, { color: theme.textSecondary }]}>
                {s.name}
              </Text>
            ))}
          </View>
        </ScrollView>
      </View>

      {/* Data rows */}
      {historicalData.length === 0 ? (
        <View style={styles.empty}>
          <MaterialCommunityIcons name="table-off" size={48} color={theme.textMuted} />
          <Text style={[styles.emptyText, { color: theme.textMuted }]}>
            No data available
          </Text>
        </View>
      ) : (
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <FlatList
            data={sorted}
            keyExtractor={(_, i) => String(i)}
            renderItem={renderItem}
            contentContainerStyle={{ paddingBottom: bottomInset + 100 }}
            showsVerticalScrollIndicator={false}
          />
        </ScrollView>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  headerContainer: {
    paddingHorizontal: 16,
    paddingBottom: 0,
    gap: 12,
  },
  topRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  headerActions: {
    flexDirection: "row",
    gap: 8,
    alignItems: "center",
  },
  iconBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  exportBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    backgroundColor: Colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  exportText: {
    color: "#fff",
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  tableHeaderScroll: {
    marginHorizontal: -16,
    paddingHorizontal: 16,
  },
  tableHeader: {
    flexDirection: "row",
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    gap: 4,
  },
  headerCell: {
    width: 80,
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.5,
    textAlign: "center",
  },
  headerTime: {
    width: 120,
    textAlign: "left",
  },
  row: {
    flexDirection: "row",
    paddingVertical: 10,
    paddingHorizontal: 16,
    alignItems: "center",
    gap: 4,
  },
  cell: {
    width: 80,
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
  cellTime: {
    width: 120,
    fontSize: 11,
    fontFamily: "Inter_400Regular",
  },
  empty: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  emptyText: {
    fontSize: 15,
    fontFamily: "Inter_400Regular",
  },
});
