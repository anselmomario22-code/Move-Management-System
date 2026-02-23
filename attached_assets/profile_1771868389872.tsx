import { StyleSheet, View, Text, ScrollView, Pressable, Alert, Platform, Image } from "react-native";
import { useCallback } from "react";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useAuth } from "@/contexts/AuthContext";
import { useDriver } from "@/contexts/DriverContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { router, useFocusEffect } from "expo-router";
import Colors from "@/constants/colors";
import { formatCurrencyShort } from "@/constants/currency";
import { useCurrency } from "@/contexts/CurrencyContext";

interface MenuItemProps {
  icon: string;
  label: string;
  value?: string;
  onPress?: () => void;
  color?: string;
  isLast?: boolean;
  colors: any;
}

function MenuItem({
  icon,
  label,
  value,
  onPress,
  color,
  isLast,
  colors,
}: MenuItemProps) {
  return (
    <Pressable
      style={({ pressed }) => [
        menuStyles.item,
        !isLast && { borderBottomWidth: 1, borderBottomColor: colors.border },
        pressed && onPress && { backgroundColor: colors.surfaceElevated },
      ]}
      onPress={onPress}
    >
      <View style={menuStyles.left}>
        <View style={[menuStyles.iconBg, { backgroundColor: (color || Colors.primary) + "14" }]}>
          <Ionicons name={icon as any} size={20} color={color || Colors.primary} />
        </View>
        <Text style={[menuStyles.label, { color: color || colors.text }]}>
          {label}
        </Text>
      </View>
      {value ? (
        <Text style={[menuStyles.value, { color: colors.textSecondary }]}>{value}</Text>
      ) : onPress ? (
        <Ionicons name="chevron-forward" size={18} color={colors.textMuted} />
      ) : null}
    </Pressable>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { driver, logout, refreshProfile } = useAuth();

  useFocusEffect(
    useCallback(() => {
      refreshProfile();
    }, [])
  );
  const { completedServices, totalEarnings, notificationsEnabled, requestNotificationPermission } = useDriver();
  const { t } = useLanguage();
  const { colors, isDark, toggleTheme } = useTheme();
  const { currency } = useCurrency();

  const completedCount = completedServices.filter((s) => s.status === "completed").length;

  const handleNotificationToggle = async () => {
    await requestNotificationPermission();
  };

  const handleLogout = () => {
    if (Platform.OS === "web") {
      const confirmed = window.confirm(t.profile.logoutConfirm);
      if (confirmed) {
        logout().then(() => router.replace("/"));
      }
      return;
    }
    Alert.alert(t.profile.logoutTitle, t.profile.logoutConfirm, [
      { text: t.profile.cancel, style: "cancel" },
      {
        text: t.profile.logout,
        style: "destructive",
        onPress: async () => {
          Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning);
          await logout();
          router.replace("/");
        },
      },
    ]);
  };

  if (!driver) return null;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? "light" : "dark"} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.content,
          {
            paddingTop: Platform.OS === "web" ? 67 : insets.top + 8,
            paddingBottom: Platform.OS === "web" ? 118 : insets.bottom + 100,
          },
        ]}
      >
        <Text style={[styles.title, { color: colors.text }]}>{t.profile.title}</Text>

        <Pressable onPress={() => router.push("/edit-profile")} style={styles.profileCardWrapper}>
          <LinearGradient
            colors={[Colors.primary + "12", Colors.primaryDark + "08", "transparent"]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.profileGradient}
          />
          <View
            style={[
              styles.profileCard,
              {
                backgroundColor: colors.surface,
                boxShadow: isDark
                  ? "0px 2px 12px rgba(0,0,0,0.3)"
                  : "0px 2px 12px rgba(0,0,0,0.06)",
              } as any,
            ]}
          >
            <View style={styles.avatarContainer}>
              <View style={[styles.avatar, { backgroundColor: colors.surfaceElevated }]}>
                {driver.photoUrl ? (
                  <Image source={{ uri: driver.photoUrl }} style={styles.avatarImage} />
                ) : (
                  <Ionicons name="person" size={42} color={colors.textMuted} />
                )}
              </View>
              <View style={[styles.ratingBadge, { backgroundColor: Colors.primary, borderColor: colors.surface }]}>
                <Ionicons name="thumbs-up" size={12} color="#FFF" />
                <Text style={styles.ratingText}>{Math.round((driver.rating / 5) * 100)}%</Text>
              </View>
            </View>
            <Text style={[styles.driverName, { color: colors.text }]}>{driver.firstName} {driver.lastName}</Text>
            <Text style={[styles.driverEmail, { color: colors.textSecondary }]}>{driver.email}</Text>

            {driver.isVerified !== undefined && (
              <View style={[styles.verifiedBadge, { backgroundColor: driver.isVerified ? Colors.primary + "14" : colors.warning + "14" }]}>
                <Ionicons
                  name={driver.isVerified ? "shield-checkmark" : "shield-outline"}
                  size={14}
                  color={driver.isVerified ? Colors.primary : colors.warning}
                />
                <Text style={[styles.verifiedText, { color: driver.isVerified ? Colors.primary : colors.warning }]}>
                  {driver.isVerified ? t.profile.verified : t.profile.notVerified}
                </Text>
              </View>
            )}

            <View style={[styles.statsRow, { borderTopColor: colors.border }]}>
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.text }]}>{completedCount}</Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t.profile.trips}</Text>
              </View>
              <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.text }]}>{Math.round((driver.rating / 5) * 100)}%</Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t.profile.rating}</Text>
              </View>
              <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
              <View style={styles.statItem}>
                <Text style={[styles.statValue, { color: colors.text }]}>{formatCurrencyShort(totalEarnings, currency)}</Text>
                <Text style={[styles.statLabel, { color: colors.textSecondary }]}>{t.profile.totalLabel}</Text>
              </View>
            </View>

            <View style={styles.editHint}>
              <Ionicons name="create-outline" size={14} color={Colors.primary} />
              <Text style={[styles.editHintText, { color: Colors.primary }]}>{t.profile.editProfile}</Text>
            </View>
          </View>
        </Pressable>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{t.profile.vehicle}</Text>
          <View
            style={[
              styles.menuCard,
              {
                backgroundColor: colors.surface,
                boxShadow: isDark
                  ? "0px 1px 8px rgba(0,0,0,0.2)"
                  : "0px 1px 8px rgba(0,0,0,0.04)",
              } as any,
            ]}
          >
            <MenuItem icon="car-sport" label={t.profile.model} value={driver.vehicleModel ?? "--"} onPress={() => router.push("/edit-profile")} colors={colors} />
            <MenuItem icon="color-palette" label={t.profile.color} value={driver.vehicleColor ?? "--"} onPress={() => router.push("/edit-profile")} colors={colors} />
            <MenuItem icon="document-text" label={t.profile.plate} value={driver.vehiclePlate ?? "--"} onPress={() => router.push("/edit-profile")} colors={colors} />
            <MenuItem icon="calendar-outline" label={t.profile.vehicleYear} value={driver.vehicleYear ?? "--"} onPress={() => router.push("/edit-profile")} isLast colors={colors} />
          </View>
        </View>

        {(driver.city || driver.state || driver.address) && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{t.profile.location}</Text>
            <View
              style={[
                styles.menuCard,
                {
                  backgroundColor: colors.surface,
                  boxShadow: isDark
                    ? "0px 1px 8px rgba(0,0,0,0.2)"
                    : "0px 1px 8px rgba(0,0,0,0.04)",
                } as any,
              ]}
            >
              {driver.address && <MenuItem icon="home-outline" label={t.profile.address} value={driver.address} colors={colors} />}
              {driver.city && <MenuItem icon="business-outline" label={t.profile.city} value={driver.city} colors={colors} />}
              {driver.state && <MenuItem icon="map-outline" label={t.profile.state} value={driver.state} isLast colors={colors} />}
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{t.profile.account}</Text>
          <View
            style={[
              styles.menuCard,
              {
                backgroundColor: colors.surface,
                boxShadow: isDark
                  ? "0px 1px 8px rgba(0,0,0,0.2)"
                  : "0px 1px 8px rgba(0,0,0,0.04)",
              } as any,
            ]}
          >
            <MenuItem icon="person-outline" label={t.profile.personalData} onPress={() => router.push("/edit-profile")} colors={colors} />
            <MenuItem icon="lock-closed-outline" label={t.profile.changePassword} onPress={() => router.push("/change-password")} colors={colors} />
            <MenuItem icon="wallet-outline" label={t.banking.title} onPress={() => router.push("/bank-details")} colors={colors} />
            <MenuItem icon="document-outline" label={t.profile.documents} value={driver.documentNumber || "--"} onPress={() => router.push("/edit-profile")} colors={colors} />
            <MenuItem icon="notifications-outline" label={t.profile.notifications} value={notificationsEnabled ? t.notifications.enabled : t.notifications.disabled} onPress={handleNotificationToggle} isLast colors={colors} />
          </View>
        </View>

        {(driver.emergencyContactName || driver.emergencyContactPhone) && (
          <View style={styles.section}>
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{t.profile.emergency}</Text>
            <View
              style={[
                styles.menuCard,
                {
                  backgroundColor: colors.surface,
                  boxShadow: isDark
                    ? "0px 1px 8px rgba(0,0,0,0.2)"
                    : "0px 1px 8px rgba(0,0,0,0.04)",
                } as any,
              ]}
            >
              {driver.emergencyContactName && <MenuItem icon="person-circle-outline" label={t.profile.emergencyContactName} value={driver.emergencyContactName} colors={colors} />}
              {driver.emergencyContactPhone && <MenuItem icon="call-outline" label={t.profile.emergencyContactPhone} value={driver.emergencyContactPhone} isLast colors={colors} />}
            </View>
          </View>
        )}

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{t.profile.support}</Text>
          <View
            style={[
              styles.menuCard,
              {
                backgroundColor: colors.surface,
                boxShadow: isDark
                  ? "0px 1px 8px rgba(0,0,0,0.2)"
                  : "0px 1px 8px rgba(0,0,0,0.04)",
              } as any,
            ]}
          >
            <MenuItem icon="help-circle-outline" label={t.profile.helpCenter} onPress={() => {}} colors={colors} />
            <MenuItem icon="chatbubble-outline" label={t.profile.contactUs} onPress={() => {}} isLast colors={colors} />
          </View>
        </View>

        <View style={styles.section}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{t.profile.theme}</Text>
          <View
            style={[
              styles.menuCard,
              {
                backgroundColor: colors.surface,
                boxShadow: isDark
                  ? "0px 1px 8px rgba(0,0,0,0.2)"
                  : "0px 1px 8px rgba(0,0,0,0.04)",
              } as any,
            ]}
          >
            <MenuItem
              icon={isDark ? "sunny-outline" : "moon-outline"}
              label={isDark ? t.profile.lightMode : t.profile.darkMode}
              onPress={toggleTheme}
              isLast
              colors={colors}
            />
          </View>
        </View>

        <View style={styles.logoutSection}>
          <View
            style={[
              styles.menuCard,
              {
                backgroundColor: colors.surface,
                boxShadow: isDark
                  ? "0px 1px 8px rgba(0,0,0,0.2)"
                  : "0px 1px 8px rgba(0,0,0,0.04)",
              } as any,
            ]}
          >
            <MenuItem
              icon="log-out-outline"
              label={t.profile.logout}
              color={colors.error}
              onPress={handleLogout}
              isLast
              colors={colors}
            />
          </View>
        </View>

        <Text style={[styles.version, { color: colors.textMuted }]}>MAAV Driver v1.0.0</Text>
      </ScrollView>
    </View>
  );
}

const menuStyles = StyleSheet.create({
  item: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 16,
    minHeight: 56,
  },
  left: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
  },
  iconBg: {
    width: 38,
    height: 38,
    borderRadius: 11,
    alignItems: "center",
    justifyContent: "center",
  },
  label: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
  },
  value: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    maxWidth: 180,
    textAlign: "right",
  },
});

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 20,
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 28,
    marginBottom: 24,
  },
  profileCardWrapper: {
    position: "relative",
    marginBottom: 28,
  },
  profileGradient: {
    position: "absolute",
    top: -10,
    left: -10,
    right: -10,
    bottom: -10,
    borderRadius: 28,
  },
  profileCard: {
    borderRadius: 22,
    padding: 28,
    alignItems: "center",
  },
  avatarContainer: {
    position: "relative",
    marginBottom: 16,
  },
  avatar: {
    width: 96,
    height: 96,
    borderRadius: 48,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: 96,
    height: 96,
    borderRadius: 48,
  },
  ratingBadge: {
    position: "absolute",
    bottom: -4,
    right: -4,
    flexDirection: "row",
    alignItems: "center",
    gap: 3,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
    borderWidth: 2,
  },
  ratingText: {
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    color: "#FFF",
  },
  verifiedBadge: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 8,
    marginTop: 8,
  },
  verifiedText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
  },
  driverName: {
    fontFamily: "Inter_700Bold",
    fontSize: 24,
  },
  driverEmail: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    marginTop: 4,
  },
  editHint: {
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
    marginTop: 16,
  },
  editHintText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
  },
  statsRow: {
    flexDirection: "row",
    alignItems: "center",
    marginTop: 24,
    paddingTop: 24,
    borderTopWidth: 1,
    width: "100%",
  },
  statItem: {
    flex: 1,
    alignItems: "center",
  },
  statValue: {
    fontFamily: "Inter_700Bold",
    fontSize: 20,
  },
  statLabel: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    marginTop: 4,
  },
  statDivider: {
    width: 1,
    height: 32,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    marginBottom: 8,
    marginLeft: 4,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  menuCard: {
    borderRadius: 16,
    overflow: "hidden",
  },
  logoutSection: {
    marginTop: 8,
    marginBottom: 20,
  },
  version: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    textAlign: "center",
    marginTop: 4,
    marginBottom: 8,
  },
});
