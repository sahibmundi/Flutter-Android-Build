import React, { useMemo, useState } from "react";
import {
  Dimensions,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { LineChart } from "react-native-chart-kit";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import Colors from "@/constants/colors";
import { useApp, SENSORS } from "@/context/AppContext";

const { width: SCREEN_WIDTH } = Dimensions.get("window");

const CHART_POINTS = 20;

export default function GraphScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme !== "light";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topInset = isWeb ? 67 : insets.top;
  const bottomInset = isWeb ? 34 : 0;

  const { historicalData } = useApp();
  const [selectedField, setSelectedField] = useState("field1");

  const selectedSensor = SENSORS.find((s) => s.key === selectedField)!;

  const chartData = useMemo(() => {
    const recent = historicalData.slice(-CHART_POINTS);
    const values = recent.map((f) => {
      const raw = f[selectedField as keyof typeof f];
      const v = raw ? parseFloat(raw) : 0;
      return isNaN(v) ? 0 : v;
    });

    const labels = recent.map((f, i) => {
      if (i % 5 !== 0) return "";
      const d = new Date(f.created_at);
      return `${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`;
    });

    return { values, labels };
  }, [historicalData, selectedField]);

  const hasData = chartData.values.some((v) => v > 0);

  const chartWidth = SCREEN_WIDTH - 32;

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
      >
        {/* Header */}
        <Text style={[styles.title, { color: theme.text }]}>Graphs</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Last {CHART_POINTS} readings
        </Text>

        {/* Sensor selector */}
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={styles.selectorScroll}
          contentContainerStyle={styles.selectorContent}
        >
          {SENSORS.map((s) => {
            const active = s.key === selectedField;
            return (
              <Pressable
                key={s.key}
                onPress={() => setSelectedField(s.key)}
                style={[
                  styles.selectorChip,
                  {
                    backgroundColor: active
                      ? Colors.primary
                      : isDark
                      ? Colors.dark.card
                      : Colors.light.card,
                    borderColor: active
                      ? Colors.primary
                      : isDark
                      ? Colors.dark.border
                      : Colors.light.border,
                  },
                ]}
              >
                <MaterialCommunityIcons
                  name={s.icon as any}
                  size={14}
                  color={active ? "#fff" : theme.textSecondary}
                />
                <Text
                  style={[
                    styles.chipText,
                    { color: active ? "#fff" : theme.textSecondary },
                  ]}
                >
                  {s.name}
                </Text>
              </Pressable>
            );
          })}
        </ScrollView>

        {/* Chart */}
        <View
          style={[
            styles.chartCard,
            {
              backgroundColor: isDark ? Colors.dark.card : Colors.light.card,
              borderColor: isDark ? Colors.dark.border : Colors.light.border,
            },
          ]}
        >
          <Text style={[styles.chartTitle, { color: theme.text }]}>
            {selectedSensor.name} ({selectedSensor.unit})
          </Text>

          {hasData && historicalData.length > 1 ? (
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              <LineChart
                data={{
                  labels: chartData.labels,
                  datasets: [{ data: chartData.values.length > 0 ? chartData.values : [0] }],
                }}
                width={Math.max(chartWidth, chartData.values.length * 30)}
                height={220}
                chartConfig={{
                  backgroundColor: isDark ? Colors.dark.card : Colors.light.card,
                  backgroundGradientFrom: isDark ? Colors.dark.card : Colors.light.card,
                  backgroundGradientTo: isDark ? Colors.dark.card : Colors.light.card,
                  decimalPlaces: 1,
                  color: (opacity = 1) => `rgba(0, 210, 255, ${opacity})`,
                  labelColor: (opacity = 1) =>
                    isDark
                      ? `rgba(139, 163, 199, ${opacity})`
                      : `rgba(61, 85, 128, ${opacity})`,
                  style: { borderRadius: 0 },
                  propsForDots: {
                    r: "4",
                    strokeWidth: "2",
                    stroke: Colors.primary,
                    fill: Colors.primaryDark,
                  },
                  propsForBackgroundLines: {
                    strokeDasharray: "5,5",
                    stroke: isDark ? Colors.dark.border : Colors.light.border,
                  },
                }}
                bezier
                style={{ borderRadius: 12, marginLeft: -8 }}
              />
            </ScrollView>
          ) : (
            <View style={styles.emptyChart}>
              <MaterialCommunityIcons
                name="chart-line"
                size={48}
                color={theme.textMuted}
              />
              <Text style={[styles.emptyText, { color: theme.textMuted }]}>
                Waiting for data...
              </Text>
            </View>
          )}
        </View>

        {/* Stats summary */}
        {hasData && (
          <View style={styles.statsRow}>
            {[
              {
                label: "Min",
                val: Math.min(...chartData.values.filter((v) => v > 0)),
              },
              {
                label: "Max",
                val: Math.max(...chartData.values),
              },
              {
                label: "Avg",
                val:
                  chartData.values.reduce((a, b) => a + b, 0) /
                  (chartData.values.filter((v) => v > 0).length || 1),
              },
            ].map((stat) => (
              <View
                key={stat.label}
                style={[
                  styles.statBox,
                  {
                    backgroundColor: isDark ? Colors.dark.card : Colors.light.card,
                    borderColor: isDark ? Colors.dark.border : Colors.light.border,
                  },
                ]}
              >
                <Text style={[styles.statLabel, { color: theme.textSecondary }]}>
                  {stat.label}
                </Text>
                <Text style={[styles.statVal, { color: Colors.primary }]}>
                  {stat.val.toFixed(1)}
                </Text>
                <Text style={[styles.statUnit, { color: theme.textMuted }]}>
                  {selectedSensor.unit}
                </Text>
              </View>
            ))}
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  flex: { flex: 1 },
  content: {
    paddingHorizontal: 16,
    gap: 12,
  },
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: -6,
  },
  selectorScroll: {
    marginHorizontal: -16,
  },
  selectorContent: {
    paddingHorizontal: 16,
    gap: 8,
    flexDirection: "row",
  },
  selectorChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingVertical: 8,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontFamily: "Inter_500Medium",
  },
  chartCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 16,
    gap: 12,
  },
  chartTitle: {
    fontSize: 15,
    fontFamily: "Inter_600SemiBold",
  },
  emptyChart: {
    height: 200,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
  },
  emptyText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  statsRow: {
    flexDirection: "row",
    gap: 10,
  },
  statBox: {
    flex: 1,
    borderRadius: 14,
    borderWidth: 1,
    padding: 14,
    alignItems: "center",
    gap: 2,
  },
  statLabel: {
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 0.8,
  },
  statVal: {
    fontSize: 20,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  statUnit: {
    fontSize: 10,
    fontFamily: "Inter_400Regular",
  },
});
