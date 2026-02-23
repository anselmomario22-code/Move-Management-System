import { useState, useEffect } from "react";
import { StyleSheet, View, Text, ScrollView, Pressable, TextInput, Alert, Platform, Image, Modal, FlatList } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { StatusBar } from "expo-status-bar";
import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { useAuth } from "@/contexts/AuthContext";
import { useLanguage } from "@/contexts/LanguageContext";
import { useTheme } from "@/contexts/ThemeContext";
import { router } from "expo-router";
import Colors from "@/constants/colors";
import { getVehicleImage } from "@/constants/vehicleImages";
import { apiRequest, getApiUrl } from "@/lib/query-client";
import { fetch } from "expo/fetch";
import { countryCodes } from "@/constants/countries";

export default function EditProfileScreen() {
  const insets = useSafeAreaInsets();
  const { driver, updateProfile } = useAuth();
  const { t } = useLanguage();
  const { colors, isDark } = useTheme();

  const [firstName, setFirstName] = useState(driver?.firstName || "");
  const [lastName, setLastName] = useState(driver?.lastName || "");
  const [phone, setPhone] = useState(driver?.phone || "");
  const [countryCode, setCountryCode] = useState(driver?.countryCode || "+55");
  const [documentNumber, setDocumentNumber] = useState(driver?.documentNumber || "");
  const [vehiclePlate, setVehiclePlate] = useState(driver?.vehiclePlate || "");
  const [vehicleModel, setVehicleModel] = useState(driver?.vehicleModel || "");
  const [vehicleColor, setVehicleColor] = useState(driver?.vehicleColor || "");
  const [vehicleYear, setVehicleYear] = useState(driver?.vehicleYear || "");
  const [vehicleTypeId, setVehicleTypeId] = useState<number | null>(driver?.vehicleTypeId || null);
  const [vehicleTypes, setVehicleTypes] = useState<{id: number; type: string; name: string; description: string | null; icon: string | null}[]>([]);
  const [photoUrl, setPhotoUrl] = useState(driver?.photoUrl || "");
  const [driverLicenseNumber, setDriverLicenseNumber] = useState(driver?.driverLicenseNumber || "");
  const [driverLicenseExpiry, setDriverLicenseExpiry] = useState(driver?.driverLicenseExpiry || "");
  const [dateOfBirth, setDateOfBirth] = useState(driver?.dateOfBirth || "");
  const [city, setCity] = useState(driver?.city || "");
  const [state, setState] = useState(driver?.state || "");
  const [address, setAddress] = useState(driver?.address || "");
  const [emergencyContactName, setEmergencyContactName] = useState(driver?.emergencyContactName || "");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState(driver?.emergencyContactPhone || "");
  const [showCountryPicker, setShowCountryPicker] = useState(false);
  const [countrySearch, setCountrySearch] = useState("");
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const selectedCountry = countryCodes.find((c) => c.code === countryCode);
  const filteredCountries = countrySearch.trim()
    ? countryCodes.filter(
        (c) =>
          c.label.toLowerCase().includes(countrySearch.toLowerCase()) ||
          c.code.includes(countrySearch)
      )
    : countryCodes;

  useEffect(() => {
    const loadVehicleTypes = async () => {
      try {
        const res = await fetch(new URL("/api/vehicle-types", getApiUrl()).toString());
        if (res.ok) {
          const data = await res.json();
          setVehicleTypes(data);
        }
      } catch (e) {
        console.error("Failed to load vehicle types:", e);
      }
    };
    loadVehicleTypes();
  }, []);

  if (!driver) return null;

  const handlePickPhoto = async () => {
    if (Platform.OS === "web") {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
        quality: 0.7,
        base64: true,
      });
      if (!result.canceled && result.assets[0]) {
        const asset = result.assets[0];
        if (asset.base64) {
          const dataUrl = `data:image/jpeg;base64,${asset.base64}`;
          setPhotoUrl(dataUrl);
        } else {
          setPhotoUrl(asset.uri);
        }
      }
      return;
    }

    const showOptions = () => {
      Alert.alert(
        t.profile.changePhoto,
        "",
        [
          {
            text: t.profile.takePhoto,
            onPress: async () => {
              const { status } = await ImagePicker.requestCameraPermissionsAsync();
              if (status !== "granted") return;
              const result = await ImagePicker.launchCameraAsync({
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.7,
                base64: true,
              });
              if (!result.canceled && result.assets[0]) {
                const asset = result.assets[0];
                if (asset.base64) {
                  setPhotoUrl(`data:image/jpeg;base64,${asset.base64}`);
                } else {
                  setPhotoUrl(asset.uri);
                }
              }
            },
          },
          {
            text: t.profile.chooseFromLibrary,
            onPress: async () => {
              const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
              if (status !== "granted") return;
              const result = await ImagePicker.launchImageLibraryAsync({
                mediaTypes: ["images"],
                allowsEditing: true,
                aspect: [1, 1],
                quality: 0.7,
                base64: true,
              });
              if (!result.canceled && result.assets[0]) {
                const asset = result.assets[0];
                if (asset.base64) {
                  setPhotoUrl(`data:image/jpeg;base64,${asset.base64}`);
                } else {
                  setPhotoUrl(asset.uri);
                }
              }
            },
          },
          ...(photoUrl ? [{
            text: t.profile.removePhoto,
            style: "destructive" as const,
            onPress: () => setPhotoUrl(""),
          }] : []),
          { text: t.profile.cancel, style: "cancel" as const },
        ]
      );
    };

    showOptions();
  };

  const handleSave = async () => {
    if (!firstName.trim() || !lastName.trim()) {
      if (Platform.OS === "web") {
        window.alert(t.register.fillAllFields);
      } else {
        Alert.alert("", t.register.fillAllFields);
      }
      return;
    }

    setSaving(true);
    try {
      await updateProfile({
        firstName: firstName.trim(),
        lastName: lastName.trim(),
        phone: phone.trim(),
        countryCode: countryCode.trim(),
        documentNumber: documentNumber.trim(),
        vehiclePlate: vehiclePlate.trim() || null,
        vehicleModel: vehicleModel.trim() || null,
        vehicleColor: vehicleColor.trim() || null,
        vehicleYear: vehicleYear.trim() || null,
        vehicleTypeId: vehicleTypeId,
        photoUrl: photoUrl || null,
        driverLicenseNumber: driverLicenseNumber.trim() || null,
        driverLicenseExpiry: driverLicenseExpiry.trim() || null,
        dateOfBirth: dateOfBirth.trim() || null,
        city: city.trim() || null,
        state: state.trim() || null,
        address: address.trim() || null,
        emergencyContactName: emergencyContactName.trim() || null,
        emergencyContactPhone: emergencyContactPhone.trim() || null,
      });

      if (vehicleTypeId !== driver?.vehicleTypeId) {
        if (vehicleTypeId) {
          await apiRequest("PUT", `/api/drivers/${driver.id}/vehicle-type`, { vehicleTypeId });
        }
      }

      if (Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      }

      setSaved(true);
      setTimeout(() => {
        setSaved(false);
        router.back();
      }, 1200);
    } catch (e) {
      if (Platform.OS === "web") {
        window.alert(t.profile.profileUpdateError);
      } else {
        Alert.alert("", t.profile.profileUpdateError);
      }
    } finally {
      setSaving(false);
    }
  };

  const renderInput = (label: string, value: string, onChange: (v: string) => void, opts?: {
    editable?: boolean;
    keyboardType?: "default" | "phone-pad" | "email-address";
    autoCapitalize?: "none" | "words" | "sentences";
    placeholder?: string;
  }) => (
    <View style={styles.inputGroup}>
      <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{label}</Text>
      <TextInput
        style={[
          styles.input,
          {
            backgroundColor: colors.inputBg,
            color: opts?.editable === false ? colors.textMuted : colors.text,
          },
        ]}
        value={value}
        onChangeText={onChange}
        editable={opts?.editable !== false}
        keyboardType={opts?.keyboardType || "default"}
        autoCapitalize={opts?.autoCapitalize || "words"}
        placeholder={opts?.placeholder}
        placeholderTextColor={colors.textMuted}
      />
    </View>
  );

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <StatusBar style={isDark ? "light" : "dark"} />

      <View style={[styles.header, { paddingTop: Platform.OS === "web" ? 67 : insets.top + 8 }]}>
        <Pressable onPress={() => router.back()} hitSlop={12} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.text }]}>{t.profile.editProfile}</Text>
        <View style={{ width: 40 }} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[styles.content, { paddingBottom: Platform.OS === "web" ? 118 : insets.bottom + 40 }]}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable onPress={handlePickPhoto} style={styles.photoSection}>
          <View style={[styles.avatarLarge, { backgroundColor: colors.surfaceElevated }]}>
            {photoUrl ? (
              <Image source={{ uri: photoUrl }} style={styles.avatarImage} />
            ) : (
              <Ionicons name="person" size={48} color={colors.textMuted} />
            )}
          </View>
          <View style={[styles.cameraBtn, { backgroundColor: Colors.primary }]}>
            <Ionicons name="camera" size={16} color="#FFF" />
          </View>
          <Text style={[styles.changePhotoText, { color: Colors.primary }]}>{t.profile.changePhoto}</Text>
        </Pressable>

        {driver.isVerified !== undefined && (
          <View style={[styles.verificationBadge, { backgroundColor: driver.isVerified ? Colors.primary + "18" : colors.warning + "18" }]}>
            <Ionicons
              name={driver.isVerified ? "shield-checkmark" : "shield-outline"}
              size={18}
              color={driver.isVerified ? Colors.primary : colors.warning}
            />
            <Text style={[styles.verificationText, { color: driver.isVerified ? Colors.primary : colors.warning }]}>
              {driver.isVerified ? t.profile.verified : t.profile.notVerified}
            </Text>
          </View>
        )}

        <View style={[styles.sectionCard, { backgroundColor: colors.surface, boxShadow: isDark ? "0px 1px 8px rgba(0,0,0,0.2)" : "0px 1px 8px rgba(0,0,0,0.04)" } as any]}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{t.profile.personalData}</Text>
          {renderInput(t.profile.firstName, firstName, setFirstName)}
          {renderInput(t.profile.lastName, lastName, setLastName)}
          {renderInput(t.profile.email, driver.email, () => {}, { editable: false })}

          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>{t.profile.phone}</Text>
            <View style={styles.phoneRow}>
              <Pressable
                style={[styles.countryCodeBox, { backgroundColor: colors.inputBg }]}
                onPress={() => {
                  setShowCountryPicker(true);
                  if (Platform.OS !== "web") {
                    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                  }
                }}
              >
                <Text style={[styles.countryFlag, { color: colors.textSecondary }]}>{selectedCountry?.flag}</Text>
                <Text style={[styles.countryCodeText, { color: colors.text }]}>{countryCode}</Text>
                <Ionicons name="chevron-down" size={12} color={colors.textMuted} />
              </Pressable>
              <TextInput
                style={[styles.input, styles.phoneInput, { backgroundColor: colors.inputBg, color: colors.text }]}
                value={phone}
                onChangeText={setPhone}
                keyboardType="phone-pad"
                placeholderTextColor={colors.textMuted}
              />
            </View>
          </View>

          {renderInput(t.profile.documentNumber, documentNumber, setDocumentNumber)}
        </View>

        <View style={[styles.sectionCard, { backgroundColor: colors.surface, boxShadow: isDark ? "0px 1px 8px rgba(0,0,0,0.2)" : "0px 1px 8px rgba(0,0,0,0.04)" } as any]}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{t.profile.vehicle}</Text>
          {renderInput(t.profile.model, vehicleModel, setVehicleModel)}
          {renderInput(t.profile.color, vehicleColor, setVehicleColor)}
          {renderInput(t.profile.plate, vehiclePlate, setVehiclePlate, { autoCapitalize: "none" })}
          {renderInput(t.profile.vehicleYear, vehicleYear, setVehicleYear, { keyboardType: "phone-pad" })}
          <Text style={[styles.inputLabel, { color: colors.textSecondary, marginTop: 4 }]}>{t.profile.vehicleType}</Text>
          {vehicleTypes.length > 0 && (
            <View style={styles.vehicleGrid}>
              {vehicleTypes.map((vt) => {
                const isSelected = vehicleTypeId === vt.id;
                const vehicleImg = getVehicleImage(vt.type);
                return (
                  <Pressable
                    key={vt.id}
                    style={[
                      styles.vehicleCard,
                      {
                        backgroundColor: colors.inputBg,
                        borderColor: isSelected ? Colors.primary : colors.border,
                        borderWidth: isSelected ? 2 : 1,
                      },
                    ]}
                    onPress={() => {
                      setVehicleTypeId(isSelected ? null : vt.id);
                      if (Platform.OS !== "web") {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      }
                    }}
                  >
                    {isSelected && (
                      <View style={styles.vehicleCheckmark}>
                        <Ionicons name="checkmark-circle" size={18} color={Colors.primary} />
                      </View>
                    )}
                    {vehicleImg ? (
                      <Image source={vehicleImg} style={styles.vehicleImage} resizeMode="contain" />
                    ) : (
                      <Ionicons name="cube" size={24} color={isSelected ? Colors.primary : colors.textMuted} />
                    )}
                    <Text style={[styles.vehicleCardName, { color: isSelected ? Colors.primary : colors.text }]}>{vt.name}</Text>
                    {vt.description && (
                      <Text style={[styles.vehicleCardDesc, { color: colors.textMuted }]} numberOfLines={2}>{vt.description}</Text>
                    )}
                  </Pressable>
                );
              })}
            </View>
          )}
        </View>

        <View style={[styles.sectionCard, { backgroundColor: colors.surface, boxShadow: isDark ? "0px 1px 8px rgba(0,0,0,0.2)" : "0px 1px 8px rgba(0,0,0,0.04)" } as any]}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{t.profile.personalData}</Text>
          {renderInput(t.profile.dateOfBirth, dateOfBirth, setDateOfBirth, { placeholder: "YYYY-MM-DD" })}
          {renderInput(t.profile.driverLicenseNumber, driverLicenseNumber, setDriverLicenseNumber)}
          {renderInput(t.profile.driverLicenseExpiry, driverLicenseExpiry, setDriverLicenseExpiry, { placeholder: "YYYY-MM-DD" })}
        </View>

        <View style={[styles.sectionCard, { backgroundColor: colors.surface, boxShadow: isDark ? "0px 1px 8px rgba(0,0,0,0.2)" : "0px 1px 8px rgba(0,0,0,0.04)" } as any]}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{t.profile.location}</Text>
          {renderInput(t.profile.address, address, setAddress)}
          {renderInput(t.profile.city, city, setCity)}
          {renderInput(t.profile.state, state, setState)}
        </View>

        <View style={[styles.sectionCard, { backgroundColor: colors.surface, boxShadow: isDark ? "0px 1px 8px rgba(0,0,0,0.2)" : "0px 1px 8px rgba(0,0,0,0.04)" } as any]}>
          <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{t.profile.emergency}</Text>
          {renderInput(t.profile.emergencyContactName, emergencyContactName, setEmergencyContactName)}
          {renderInput(t.profile.emergencyContactPhone, emergencyContactPhone, setEmergencyContactPhone, { keyboardType: "phone-pad" })}
        </View>

        {(driver.driverLicenseUrl || driver.vehicleRegistrationUrl || driver.insuranceUrl) && (
          <View style={[styles.sectionCard, { backgroundColor: colors.surface, boxShadow: isDark ? "0px 1px 8px rgba(0,0,0,0.2)" : "0px 1px 8px rgba(0,0,0,0.04)" } as any]}>
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{t.profile.documents}</Text>
            {driver.driverLicenseUrl && (
              <View style={styles.documentRow}>
                <View style={[styles.docIconBg, { backgroundColor: Colors.primary + "14" }]}>
                  <Ionicons name="card-outline" size={20} color={Colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.docLabel, { color: colors.text }]}>{t.profile.driverLicense}</Text>
                  <Text style={[styles.docStatus, { color: Colors.primary }]}>{t.profile.viewDocument}</Text>
                </View>
                <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
              </View>
            )}
            {driver.vehicleRegistrationUrl && (
              <View style={styles.documentRow}>
                <View style={[styles.docIconBg, { backgroundColor: Colors.primary + "14" }]}>
                  <Ionicons name="document-text-outline" size={20} color={Colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.docLabel, { color: colors.text }]}>{t.profile.vehicleRegistration}</Text>
                  <Text style={[styles.docStatus, { color: Colors.primary }]}>{t.profile.viewDocument}</Text>
                </View>
                <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
              </View>
            )}
            {driver.insuranceUrl && (
              <View style={styles.documentRow}>
                <View style={[styles.docIconBg, { backgroundColor: Colors.primary + "14" }]}>
                  <Ionicons name="shield-checkmark-outline" size={20} color={Colors.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.docLabel, { color: colors.text }]}>{t.profile.insurance}</Text>
                  <Text style={[styles.docStatus, { color: Colors.primary }]}>{t.profile.viewDocument}</Text>
                </View>
                <Ionicons name="checkmark-circle" size={20} color={Colors.primary} />
              </View>
            )}
          </View>
        )}

        <Pressable
          onPress={handleSave}
          disabled={saving || saved}
          style={({ pressed }) => [
            styles.saveBtn,
            {
              backgroundColor: saved ? Colors.primary : saving ? Colors.primaryDark : Colors.primary,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          {saving ? (
            <Text style={styles.saveBtnText}>{t.profile.saving}</Text>
          ) : saved ? (
            <View style={styles.savedRow}>
              <Ionicons name="checkmark-circle" size={22} color="#FFF" />
              <Text style={styles.saveBtnText}>{t.profile.saved}</Text>
            </View>
          ) : (
            <Text style={styles.saveBtnText}>{t.profile.save}</Text>
          )}
        </Pressable>
      </ScrollView>

      <Modal
        visible={showCountryPicker}
        transparent
        animationType="slide"
        onRequestClose={() => setShowCountryPicker(false)}
      >
        <Pressable
          style={styles.modalOverlay}
          onPress={() => { setShowCountryPicker(false); setCountrySearch(""); }}
        >
          <Pressable
            style={[
              styles.modalContent,
              {
                backgroundColor: colors.surface,
                paddingBottom: Platform.OS === "web" ? 34 : insets.bottom + 12,
              },
            ]}
            onPress={() => {}}
          >
            <View style={styles.modalHandle}>
              <View style={[styles.handleBar, { backgroundColor: colors.border }]} />
            </View>
            <Text style={[styles.modalTitle, { color: colors.text }]}>
              {t.register.selectCountry}
            </Text>
            <View style={[styles.searchBox, { backgroundColor: isDark ? "#1E2328" : "#F0F1F3" }]}>
              <Ionicons name="search" size={18} color={colors.textMuted} />
              <TextInput
                style={[styles.searchInput, { color: colors.text }]}
                value={countrySearch}
                onChangeText={setCountrySearch}
                placeholder={t.register.selectCountry}
                placeholderTextColor={colors.textMuted}
                autoCorrect={false}
              />
              {countrySearch.length > 0 && (
                <Pressable onPress={() => setCountrySearch("")} hitSlop={8}>
                  <Ionicons name="close-circle" size={18} color={colors.textMuted} />
                </Pressable>
              )}
            </View>
            <FlatList
              data={filteredCountries}
              keyExtractor={(item, index) => item.code + index}
              showsVerticalScrollIndicator={false}
              style={styles.countryList}
              renderItem={({ item }) => {
                const isSelected = countryCode === item.code;
                return (
                  <Pressable
                    style={({ pressed }) => [
                      styles.countryItem,
                      {
                        backgroundColor: isSelected
                          ? Colors.primary + "12"
                          : pressed
                          ? colors.surfaceElevated
                          : "transparent",
                        borderColor: isSelected ? Colors.primary + "30" : colors.border,
                      },
                    ]}
                    onPress={() => {
                      setCountryCode(item.code);
                      setShowCountryPicker(false);
                      if (Platform.OS !== "web") {
                        Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
                      }
                    }}
                  >
                    <Text style={styles.countryItemFlag}>{item.flag}</Text>
                    <View style={styles.countryItemInfo}>
                      <Text style={[styles.countryItemLabel, { color: colors.text }]}>
                        {item.label}
                      </Text>
                      <Text style={[styles.countryItemCode, { color: colors.textSecondary }]}>
                        {item.code}
                      </Text>
                    </View>
                    {isSelected && (
                      <Ionicons name="checkmark-circle" size={22} color={Colors.primary} />
                    )}
                  </Pressable>
                );
              }}
            />
          </Pressable>
        </Pressable>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    paddingBottom: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 18,
  },
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
  },
  photoSection: {
    alignItems: "center",
    marginBottom: 20,
  },
  avatarLarge: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  avatarImage: {
    width: 100,
    height: 100,
    borderRadius: 50,
  },
  cameraBtn: {
    position: "absolute",
    bottom: 24,
    right: "35%",
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 2,
    borderColor: "#FFF",
  },
  changePhotoText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
    marginTop: 8,
  },
  verificationBadge: {
    flexDirection: "row",
    alignItems: "center",
    alignSelf: "center",
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 12,
    gap: 6,
    marginBottom: 20,
  },
  verificationText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
  },
  sectionCard: {
    borderRadius: 16,
    padding: 20,
    marginBottom: 16,
  },
  sectionTitle: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 13,
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginBottom: 16,
  },
  inputGroup: {
    marginBottom: 14,
  },
  inputLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    marginBottom: 6,
  },
  input: {
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 13,
  },
  saveBtn: {
    borderRadius: 14,
    paddingVertical: 16,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 8,
    marginBottom: 20,
  },
  saveBtnText: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    color: "#FFF",
  },
  savedRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  phoneRow: {
    flexDirection: "row",
    gap: 10,
    alignItems: "center",
  },
  countryCodeBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    borderRadius: 12,
    height: 48,
  },
  countryFlag: {
    fontFamily: "Inter_700Bold",
    fontSize: 12,
  },
  countryCodeText: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
  },
  phoneInput: {
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: "rgba(0,0,0,0.5)",
    justifyContent: "flex-end",
  },
  modalContent: {
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    maxHeight: "70%",
  },
  modalHandle: {
    alignItems: "center",
    paddingTop: 12,
    paddingBottom: 4,
  },
  handleBar: {
    width: 40,
    height: 4,
    borderRadius: 2,
  },
  modalTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 18,
    paddingHorizontal: 20,
    paddingVertical: 16,
  },
  searchBox: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginHorizontal: 16,
    marginBottom: 12,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 12,
  },
  searchInput: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 15,
    padding: 0,
    height: 24,
  },
  countryList: {
    paddingHorizontal: 16,
  },
  countryItem: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 8,
  },
  countryItemFlag: {
    fontFamily: "Inter_700Bold",
    fontSize: 16,
    width: 32,
    textAlign: "center",
  },
  countryItemInfo: {
    flex: 1,
  },
  countryItemLabel: {
    fontFamily: "Inter_500Medium",
    fontSize: 15,
  },
  countryItemCode: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    marginTop: 2,
  },
  vehicleGrid: { flexDirection: "row", flexWrap: "wrap", gap: 10 },
  vehicleImage: { width: 70, height: 52, alignSelf: "center" as const },
  vehicleCard: { width: "47%", borderRadius: 14, padding: 14, gap: 6, position: "relative" as const, alignItems: "center" as const },
  vehicleCheckmark: { position: "absolute" as const, top: 8, right: 8 },
  vehicleCardName: { fontFamily: "Inter_600SemiBold", fontSize: 13 },
  vehicleCardDesc: { fontFamily: "Inter_400Regular", fontSize: 11, lineHeight: 15 },
  documentRow: { flexDirection: "row", alignItems: "center", gap: 12, paddingVertical: 12, borderBottomWidth: 0.5, borderBottomColor: "rgba(0,0,0,0.06)" },
  docIconBg: { width: 38, height: 38, borderRadius: 11, alignItems: "center", justifyContent: "center" },
  docLabel: { fontFamily: "Inter_500Medium", fontSize: 14 },
  docStatus: { fontFamily: "Inter_400Regular", fontSize: 12, marginTop: 2 },
});
