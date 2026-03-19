import React from "react";
import {
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
  useColorScheme,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as Speech from "expo-speech";
import Colors from "@/constants/colors";
import { useApp } from "@/context/AppContext";

interface RowProps {
  label: string;
  sublabel?: string;
  icon: string;
  iconColor?: string;
  right?: React.ReactNode;
  onPress?: () => void;
}

function SettingRow({ label, sublabel, icon, iconColor, right, onPress }: RowProps) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme !== "light";
  const theme = isDark ? Colors.dark : Colors.light;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        {
          backgroundColor: isDark ? Colors.dark.card : Colors.light.card,
          opacity: pressed && onPress ? 0.7 : 1,
        },
      ]}
    >
      <View
        style={[
          styles.rowIcon,
          { backgroundColor: `${iconColor ?? Colors.primary}22` },
        ]}
      >
        <MaterialCommunityIcons
          name={icon as any}
          size={18}
          color={iconColor ?? Colors.primary}
        />
      </View>
      <View style={styles.rowContent}>
        <Text style={[styles.rowLabel, { color: theme.text }]}>{label}</Text>
        {sublabel && (
          <Text style={[styles.rowSublabel, { color: theme.textMuted }]}>
            {sublabel}
          </Text>
        )}
      </View>
      {right}
    </Pressable>
  );
}

function SectionHeader({ title }: { title: string }) {
  const colorScheme = useColorScheme();
  const isDark = colorScheme !== "light";
  const theme = isDark ? Colors.dark : Colors.light;
  return (
    <Text style={[styles.sectionHeader, { color: theme.textSecondary }]}>
      {title}
    </Text>
  );
}

type ThemeOption = "dark" | "light" | "system";
type FontOption = "small" | "medium" | "large";

export default function SettingsScreen() {
  const colorScheme = useColorScheme();
  const isDark = colorScheme !== "light";
  const theme = isDark ? Colors.dark : Colors.light;
  const insets = useSafeAreaInsets();
  const isWeb = Platform.OS === "web";
  const topInset = isWeb ? 67 : insets.top;
  const bottomInset = isWeb ? 34 : 0;

  const { settings, updateSettings } = useApp();

  const handleToggle = (key: keyof typeof settings, val: boolean) => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    updateSettings({ [key]: val });
  };

  const cycleTheme = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const themes: ThemeOption[] = ["dark", "light", "system"];
    const idx = themes.indexOf(settings.theme);
    updateSettings({ theme: themes[(idx + 1) % themes.length] });
  };

  const cycleFont = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const sizes: FontOption[] = ["small", "medium", "large"];
    const idx = sizes.indexOf(settings.fontSize);
    updateSettings({ fontSize: sizes[(idx + 1) % sizes.length] });
  };

  const cycleRefresh = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
    const intervals = [10, 30, 60, 120, 300];
    const idx = intervals.indexOf(settings.refreshInterval);
    updateSettings({ refreshInterval: intervals[(idx + 1) % intervals.length] });
  };

  const testTTS = () => {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    Speech.speak(
      "AirSense monitoring system is active. All sensors are online.",
      { rate: 0.9, language: "en-US" }
    );
  };

  const stopTTS = () => {
    Speech.stop();
  };

  const formatRefresh = (s: number) => {
    if (s < 60) return `${s}s`;
    return `${s / 60}m`;
  };

  const ChipToggle = ({ value }: { value: string }) => (
    <View
      style={[
        styles.chip,
        {
          backgroundColor: `${Colors.primary}22`,
          borderColor: `${Colors.primary}44`,
        },
      ]}
    >
      <Text style={[styles.chipText, { color: Colors.primary }]}>{value}</Text>
    </View>
  );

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
        <Text style={[styles.title, { color: theme.text }]}>Settings</Text>
        <Text style={[styles.subtitle, { color: theme.textSecondary }]}>
          Configure your monitoring experience
        </Text>

        {/* Appearance */}
        <SectionHeader title="APPEARANCE" />
        <View style={[styles.group, { borderColor: isDark ? Colors.dark.border : Colors.light.border }]}>
          <SettingRow
            label="Theme"
            sublabel="App color scheme"
            icon="theme-light-dark"
            iconColor="#8B5CF6"
            onPress={cycleTheme}
            right={<ChipToggle value={settings.theme} />}
          />
          <View style={[styles.divider, { backgroundColor: isDark ? Colors.dark.border : Colors.light.border }]} />
          <SettingRow
            label="Font Size"
            sublabel="Text size preference"
            icon="format-size"
            iconColor={Colors.primary}
            onPress={cycleFont}
            right={<ChipToggle value={settings.fontSize} />}
          />
        </View>

        {/* Data & Refresh */}
        <SectionHeader title="DATA" />
        <View style={[styles.group, { borderColor: isDark ? Colors.dark.border : Colors.light.border }]}>
          <SettingRow
            label="Auto Refresh"
            sublabel="Fetch data automatically"
            icon="refresh-auto"
            iconColor={Colors.accentGreen}
            right={
              <Switch
                value={settings.autoRefresh}
                onValueChange={(v) => handleToggle("autoRefresh", v)}
                trackColor={{
                  false: isDark ? Colors.dark.border : Colors.light.border,
                  true: Colors.primary,
                }}
                thumbColor="#fff"
              />
            }
          />
          {settings.autoRefresh && (
            <>
              <View style={[styles.divider, { backgroundColor: isDark ? Colors.dark.border : Colors.light.border }]} />
              <SettingRow
                label="Refresh Interval"
                sublabel="How often to fetch data"
                icon="timer-outline"
                onPress={cycleRefresh}
                right={<ChipToggle value={formatRefresh(settings.refreshInterval)} />}
              />
            </>
          )}
          <View style={[styles.divider, { backgroundColor: isDark ? Colors.dark.border : Colors.light.border }]} />
          <SettingRow
            label="Imperial Units"
            sublabel="Use °F instead of °C"
            icon="thermometer"
            iconColor={Colors.accentRed}
            right={
              <Switch
                value={settings.useImperial}
                onValueChange={(v) => handleToggle("useImperial", v)}
                trackColor={{
                  false: isDark ? Colors.dark.border : Colors.light.border,
                  true: Colors.primary,
                }}
                thumbColor="#fff"
              />
            }
          />
        </View>

        {/* Notifications */}
        <SectionHeader title="ALERTS" />
        <View style={[styles.group, { borderColor: isDark ? Colors.dark.border : Colors.light.border }]}>
          <SettingRow
            label="Notifications"
            sublabel="Alert on hazard detection"
            icon="bell-ring-outline"
            iconColor={Colors.accentYellow}
            right={
              <Switch
                value={settings.notifications}
                onValueChange={(v) => handleToggle("notifications", v)}
                trackColor={{
                  false: isDark ? Colors.dark.border : Colors.light.border,
                  true: Colors.primary,
                }}
                thumbColor="#fff"
              />
            }
          />
        </View>

        {/* Voice / TTS */}
        <SectionHeader title="VOICE" />
        <View style={[styles.group, { borderColor: isDark ? Colors.dark.border : Colors.light.border }]}>
          <SettingRow
            label="Test Voice Readout"
            sublabel="Speak sensor summary"
            icon="microphone"
            iconColor={Colors.accent}
            onPress={testTTS}
          />
          <View style={[styles.divider, { backgroundColor: isDark ? Colors.dark.border : Colors.light.border }]} />
          <SettingRow
            label="Stop Speaking"
            sublabel="Stop any voice output"
            icon="stop-circle-outline"
            iconColor={Colors.accentRed}
            onPress={stopTTS}
          />
        </View>

        {/* Channel info */}
        <SectionHeader title="DATA SOURCE" />
        <View
          style={[
            styles.infoCard,
            {
              backgroundColor: isDark ? Colors.dark.card : Colors.light.card,
              borderColor: isDark ? Colors.dark.border : Colors.light.border,
            },
          ]}
        >
          {[
            { label: "Channel", value: "3016373" },
            { label: "API Key", value: "352S3YA****47C4EP" },
            { label: "Platform", value: "ThingSpeak IoT" },
            { label: "Protocol", value: "HTTPS REST" },
          ].map((item, i) => (
            <React.Fragment key={item.label}>
              <View style={styles.infoRow}>
                <Text style={[styles.infoLabel, { color: theme.textMuted }]}>
                  {item.label}
                </Text>
                <Text style={[styles.infoValue, { color: theme.text }]}>
                  {item.value}
                </Text>
              </View>
              {i < 3 && (
                <View
                  style={[
                    styles.divider,
                    { backgroundColor: isDark ? Colors.dark.border : Colors.light.border },
                  ]}
                />
              )}
            </React.Fragment>
          ))}
        </View>

        <Text style={[styles.footer, { color: theme.textMuted }]}>
          AirSense v1.0.0 — Professional IoT Monitoring
        </Text>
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
  title: {
    fontSize: 28,
    fontFamily: "Inter_700Bold",
    letterSpacing: -0.5,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: -4,
    marginBottom: 8,
  },
  sectionHeader: {
    fontSize: 11,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1.2,
    marginTop: 8,
    marginBottom: 2,
  },
  group: {
    borderRadius: 16,
    overflow: "hidden",
    borderWidth: 1,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    padding: 14,
    gap: 12,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: "center",
    justifyContent: "center",
  },
  rowContent: {
    flex: 1,
  },
  rowLabel: {
    fontSize: 14,
    fontFamily: "Inter_500Medium",
  },
  rowSublabel: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    marginTop: 1,
  },
  divider: {
    height: 1,
    marginLeft: 62,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    borderWidth: 1,
  },
  chipText: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
  },
  infoCard: {
    borderRadius: 16,
    borderWidth: 1,
    overflow: "hidden",
  },
  infoRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  infoLabel: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
  },
  infoValue: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
  },
  footer: {
    fontSize: 11,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
    marginTop: 16,
    marginBottom: 8,
  },
});
