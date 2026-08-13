import { useRef, useState, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Pressable,
  Alert,
  Linking,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { Image } from 'expo-image';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { useTheme } from '@/hooks/use-theme';
import { Spacing, BottomTabInset } from '@/constants/theme';

// ── Filter types ──────────────────────────────────────────────
type FilterType = 'normal' | 'bw' | 'vivid';

interface FilterOption {
  key: FilterType;
  label: string;
  labelTH: string;
  icon: string;
}

const FILTERS: FilterOption[] = [
  { key: 'normal', label: 'Normal', labelTH: 'ปกติ', icon: '📷' },
  { key: 'bw', label: 'B&W', labelTH: 'ขาวดำ', icon: '🌑' },
  { key: 'vivid', label: 'Vivid', labelTH: 'สดใส', icon: '🌈' },
];

// ── Filter styles for preview overlay ─────────────────────────
function getFilterStyle(filter: FilterType) {
  switch (filter) {
    case 'bw':
      return { opacity: 0.95, tintColor: undefined }; // We'll use a CSS-like approach
    case 'vivid':
      return { opacity: 1 };
    case 'normal':
    default:
      return { opacity: 1 };
  }
}

// ── Permission denied component ───────────────────────────────
function PermissionDeniedView({
  canAskAgain,
  onRetry,
  type,
}: {
  canAskAgain: boolean;
  onRetry: () => void;
  type: 'camera' | 'gallery';
}) {
  const theme = useTheme();

  return (
    <View style={styles.permissionContainer}>
      <View style={styles.permissionCard}>
        <ThemedText style={styles.permissionIcon}>
          {type === 'camera' ? '📸' : '🖼️'}
        </ThemedText>
        <ThemedText type="subtitle" style={styles.permissionTitle}>
          {type === 'camera' ? 'ต้องการใช้กล้อง' : 'ต้องการเข้าถึงรูปภาพ'}
        </ThemedText>
        <ThemedText
          type="small"
          themeColor="textSecondary"
          style={styles.permissionDesc}>
          {type === 'camera'
            ? 'แอปต้องการเข้าถึงกล้องเพื่อถ่ายรูปกิจกรรมของคุณ'
            : 'แอปต้องการเข้าถึงคลังรูปภาพเพื่อเลือกรูปกิจกรรมของคุณ'}
        </ThemedText>

        {canAskAgain ? (
          <Pressable
            style={({ pressed }) => [
              styles.permissionButton,
              styles.primaryButton,
              pressed && styles.pressed,
            ]}
            onPress={onRetry}>
            <ThemedText style={styles.buttonText}>อนุญาต</ThemedText>
          </Pressable>
        ) : (
          <View style={styles.permissionActions}>
            <Pressable
              style={({ pressed }) => [
                styles.permissionButton,
                styles.primaryButton,
                pressed && styles.pressed,
              ]}
              onPress={() => Linking.openSettings()}>
              <ThemedText style={styles.buttonText}>
                เปิดการตั้งค่า
              </ThemedText>
            </Pressable>
            <ThemedText
              type="small"
              themeColor="textSecondary"
              style={styles.permissionHint}>
              กรุณาอนุญาตการเข้าถึง{type === 'camera' ? 'กล้อง' : 'รูปภาพ'}
              ในการตั้งค่าแอป
            </ThemedText>
          </View>
        )}
      </View>
    </View>
  );
}

// ── Action Sheet component ────────────────────────────────────
function ActionSheet({
  visible,
  onTakePhoto,
  onChooseFromGallery,
  onCancel,
}: {
  visible: boolean;
  onTakePhoto: () => void;
  onChooseFromGallery: () => void;
  onCancel: () => void;
}) {
  if (!visible) return null;

  return (
    <View style={styles.actionSheetOverlay}>
      <Pressable style={styles.actionSheetBackdrop} onPress={onCancel} />
      <View style={styles.actionSheetContainer}>
        <View style={styles.actionSheetCard}>
          <ThemedText type="small" style={styles.actionSheetTitle}>
            เพิ่มรูปภาพ
          </ThemedText>

          <Pressable
            style={({ pressed }) => [
              styles.actionSheetOption,
              pressed && styles.actionSheetOptionPressed,
            ]}
            onPress={onTakePhoto}>
            <ThemedText style={styles.actionSheetOptionIcon}>📸</ThemedText>
            <ThemedText style={styles.actionSheetOptionText}>
              ถ่ายรูป
            </ThemedText>
          </Pressable>

          <View style={styles.actionSheetDivider} />

          <Pressable
            style={({ pressed }) => [
              styles.actionSheetOption,
              pressed && styles.actionSheetOptionPressed,
            ]}
            onPress={onChooseFromGallery}>
            <ThemedText style={styles.actionSheetOptionIcon}>🖼️</ThemedText>
            <ThemedText style={styles.actionSheetOptionText}>
              เลือกจากคลัง
            </ThemedText>
          </Pressable>
        </View>

        <Pressable
          style={({ pressed }) => [
            styles.actionSheetCancel,
            pressed && styles.actionSheetOptionPressed,
          ]}
          onPress={onCancel}>
          <ThemedText style={styles.actionSheetCancelText}>ยกเลิก</ThemedText>
        </Pressable>
      </View>
    </View>
  );
}

// ── Main Camera Screen ────────────────────────────────────────
export default function CameraScreen() {
  const theme = useTheme();
  const insets = useSafeAreaInsets();

  // Camera permission
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();

  // State
  const [draftImageUri, setDraftImageUri] = useState<string | null>(null);
  const [selectedFilter, setSelectedFilter] = useState<FilterType>('normal');
  const [showActionSheet, setShowActionSheet] = useState(false);
  const [showCamera, setShowCamera] = useState(false);
  const [facing, setFacing] = useState<'front' | 'back'>('back');
  const [isProcessing, setIsProcessing] = useState(false);
  const [uploadSimulated, setUploadSimulated] = useState(false);

  const cameraRef = useRef<React.ComponentRef<typeof CameraView>>(null);

  // ── Permission handlers ──────────────────────────────────
  const handleCameraPermission = useCallback(async () => {
    const result = await requestCameraPermission();
    if (result.granted) {
      setShowCamera(true);
    }
  }, [requestCameraPermission]);

  // ── Take photo ───────────────────────────────────────────
  const takePhoto = useCallback(async () => {
    if (!cameraRef.current) return;
    setIsProcessing(true);
    try {
      const photo = await cameraRef.current.takePictureAsync({ quality: 0.8 });
      if (photo) {
        setDraftImageUri(photo.uri);
        setShowCamera(false);
      }
    } catch (err) {
      Alert.alert('ข้อผิดพลาด', 'ไม่สามารถถ่ายรูปได้ กรุณาลองใหม่');
    } finally {
      setIsProcessing(false);
    }
  }, []);

  // ── Choose from gallery ──────────────────────────────────
  const chooseFromGallery = useCallback(async () => {
    const permission =
      await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      if (!permission.canAskAgain) {
        Alert.alert(
          'ไม่สามารถเข้าถึงรูปภาพ',
          'กรุณาอนุญาตการเข้าถึงรูปภาพในการตั้งค่า',
          [
            { text: 'ยกเลิก', style: 'cancel' },
            { text: 'เปิดการตั้งค่า', onPress: () => Linking.openSettings() },
          ],
        );
      }
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      quality: 0.8,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];

      // Client-side validation
      if (asset.fileSize && asset.fileSize > 10 * 1024 * 1024) {
        Alert.alert('ไฟล์ใหญ่เกินไป', 'กรุณาเลือกรูปที่มีขนาดไม่เกิน 10MB');
        return;
      }

      setDraftImageUri(asset.uri);
    }
  }, []);

  // ── Action sheet handlers ────────────────────────────────
  const handleTakePhoto = useCallback(async () => {
    setShowActionSheet(false);

    if (!cameraPermission?.granted) {
      const result = await requestCameraPermission();
      if (!result.granted) {
        return;
      }
    }
    setShowCamera(true);
  }, [cameraPermission, requestCameraPermission]);

  const handleChooseFromGallery = useCallback(() => {
    setShowActionSheet(false);
    chooseFromGallery();
  }, [chooseFromGallery]);

  // ── Remove photo ─────────────────────────────────────────
  const removePhoto = useCallback(() => {
    setDraftImageUri(null);
    setUploadSimulated(false);
    setSelectedFilter('normal');
  }, []);

  // ── Simulate upload ──────────────────────────────────────
  const simulateUpload = useCallback(async () => {
    setIsProcessing(true);
    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 2000));
    setUploadSimulated(true);
    setIsProcessing(false);
    Alert.alert(
      'อัพโหลดสำเร็จ (จำลอง)',
      'รูปภาพถูกอัพโหลดเรียบร้อยแล้ว\n\n' +
        '💡 URI ชั่วคราว vs ไฟล์ที่อัพโหลด:\n' +
        '• URI ชั่วคราว: เก็บในเครื่อง มีอายุจนกว่าจะถูกล้าง cache\n' +
        '• ไฟล์ที่อัพโหลด: เก็บบน server ถาวร เข้าถึงได้จากทุกอุปกรณ์',
    );
  }, []);

  // ── Toggle camera facing ─────────────────────────────────
  const toggleFacing = useCallback(() => {
    setFacing((prev) => (prev === 'back' ? 'front' : 'back'));
  }, []);

  // ══════════════════════════════════════════════════════════
  // RENDER: Full-screen Camera View
  // ══════════════════════════════════════════════════════════
  if (showCamera) {
    if (cameraPermission && !cameraPermission.granted) {
      return (
        <ThemedView style={styles.container}>
          <PermissionDeniedView
            canAskAgain={cameraPermission.canAskAgain}
            onRetry={handleCameraPermission}
            type="camera"
          />
          <Pressable
            style={[styles.backButton, { top: insets.top + 10 }]}
            onPress={() => setShowCamera(false)}>
            <ThemedText style={styles.backButtonText}>✕</ThemedText>
          </Pressable>
        </ThemedView>
      );
    }

    return (
      <View style={styles.cameraFullScreen}>
        <CameraView
          ref={cameraRef}
          style={styles.camera}
          facing={facing}
          mode="picture">
          {/* Top bar */}
          <View style={[styles.cameraTopBar, { paddingTop: insets.top + 10 }]}>
            <Pressable
              style={({ pressed }) => [
                styles.cameraControlButton,
                pressed && styles.pressed,
              ]}
              onPress={() => setShowCamera(false)}>
              <ThemedText style={styles.cameraControlText}>✕</ThemedText>
            </Pressable>
            <Pressable
              style={({ pressed }) => [
                styles.cameraControlButton,
                pressed && styles.pressed,
              ]}
              onPress={toggleFacing}>
              <ThemedText style={styles.cameraControlText}>🔄</ThemedText>
            </Pressable>
          </View>

          {/* Bottom bar */}
          <View
            style={[
              styles.cameraBottomBar,
              { paddingBottom: insets.bottom + 20 },
            ]}>
            {/* Filter selector in camera */}
            <View style={styles.cameraFilterRow}>
              {FILTERS.map((filter) => (
                <Pressable
                  key={filter.key}
                  style={[
                    styles.cameraFilterChip,
                    selectedFilter === filter.key &&
                      styles.cameraFilterChipActive,
                  ]}
                  onPress={() => setSelectedFilter(filter.key)}>
                  <ThemedText style={styles.cameraFilterIcon}>
                    {filter.icon}
                  </ThemedText>
                  <ThemedText
                    style={[
                      styles.cameraFilterLabel,
                      selectedFilter === filter.key &&
                        styles.cameraFilterLabelActive,
                    ]}>
                    {filter.labelTH}
                  </ThemedText>
                </Pressable>
              ))}
            </View>

            {/* Shutter button */}
            <View style={styles.shutterRow}>
              <View style={styles.shutterSpacer} />
              <Pressable
                style={({ pressed }) => [
                  styles.shutterButton,
                  pressed && styles.shutterButtonPressed,
                ]}
                onPress={takePhoto}
                disabled={isProcessing}>
                {isProcessing ? (
                  <ActivityIndicator color="#fff" size="large" />
                ) : (
                  <View style={styles.shutterInner} />
                )}
              </Pressable>
              <View style={styles.shutterSpacer} />
            </View>
          </View>
        </CameraView>
      </View>
    );
  }

  // ══════════════════════════════════════════════════════════
  // RENDER: Preview mode (has draft image)
  // ══════════════════════════════════════════════════════════
  if (draftImageUri) {
    return (
      <ThemedView style={styles.container}>
        <View
          style={[
            styles.previewContainer,
            { paddingTop: insets.top + 10, paddingBottom: insets.bottom + BottomTabInset + 10 },
          ]}>
          {/* Header */}
          <View style={styles.previewHeader}>
            <ThemedText type="subtitle" style={styles.previewTitle}>
              ตัวอย่างรูปภาพ
            </ThemedText>
            {uploadSimulated && (
              <View style={styles.uploadedBadge}>
                <ThemedText style={styles.uploadedBadgeText}>
                  ✓ อัพโหลดแล้ว
                </ThemedText>
              </View>
            )}
          </View>

          {/* Image preview with filter */}
          <View style={styles.previewImageWrapper}>
            <Image
              source={{ uri: draftImageUri }}
              style={[
                styles.previewImage,
                selectedFilter === 'bw' && { filter: 'grayscale(1)' } as any,
                selectedFilter === 'vivid' && {
                  filter: 'saturate(1.8) contrast(1.15)',
                } as any,
              ]}
              contentFit="contain"
            />
            {/* Filter overlay for B&W on native (expo-image doesn't support CSS filters natively) */}
            {selectedFilter === 'bw' && Platform.OS !== 'web' && (
              <View style={styles.bwOverlay} />
            )}
          </View>

          {/* Filter selector */}
          <View style={styles.filterContainer}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.filterLabel}>
              ฟิลเตอร์
            </ThemedText>
            <View style={styles.filterRow}>
              {FILTERS.map((filter) => (
                <Pressable
                  key={filter.key}
                  style={({ pressed }) => [
                    styles.filterChip,
                    selectedFilter === filter.key && styles.filterChipActive,
                    pressed && styles.pressed,
                  ]}
                  onPress={() => setSelectedFilter(filter.key)}>
                  <ThemedText style={styles.filterChipIcon}>
                    {filter.icon}
                  </ThemedText>
                  <ThemedText
                    style={[
                      styles.filterChipText,
                      selectedFilter === filter.key &&
                        styles.filterChipTextActive,
                    ]}>
                    {filter.labelTH}
                  </ThemedText>
                </Pressable>
              ))}
            </View>
          </View>

          {/* Action buttons */}
          <View style={styles.previewActions}>
            <Pressable
              style={({ pressed }) => [
                styles.actionButton,
                styles.secondaryActionButton,
                pressed && styles.pressed,
              ]}
              onPress={() => {
                setDraftImageUri(null);
                setShowCamera(true);
              }}>
              <ThemedText style={styles.secondaryActionText}>
                📸 ถ่ายใหม่
              </ThemedText>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.actionButton,
                styles.secondaryActionButton,
                pressed && styles.pressed,
              ]}
              onPress={() => {
                setDraftImageUri(null);
                chooseFromGallery();
              }}>
              <ThemedText style={styles.secondaryActionText}>
                🖼️ เลือกใหม่
              </ThemedText>
            </Pressable>

            <Pressable
              style={({ pressed }) => [
                styles.actionButton,
                styles.dangerActionButton,
                pressed && styles.pressed,
              ]}
              onPress={removePhoto}>
              <ThemedText style={styles.dangerActionText}>
                🗑️ ลบรูป
              </ThemedText>
            </Pressable>
          </View>

          {/* Upload button */}
          {!uploadSimulated && (
            <Pressable
              style={({ pressed }) => [
                styles.uploadButton,
                pressed && styles.pressed,
                isProcessing && styles.uploadButtonDisabled,
              ]}
              onPress={simulateUpload}
              disabled={isProcessing}>
              {isProcessing ? (
                <View style={styles.uploadingRow}>
                  <ActivityIndicator color="#fff" size="small" />
                  <ThemedText style={styles.uploadButtonText}>
                    กำลังอัพโหลด...
                  </ThemedText>
                </View>
              ) : (
                <ThemedText style={styles.uploadButtonText}>
                  ⬆️ จำลองอัพโหลด
                </ThemedText>
              )}
            </Pressable>
          )}

          {/* URI info */}
          <View style={styles.uriInfoCard}>
            <ThemedText type="small" themeColor="textSecondary">
              💡 URI ชั่วคราว — รูปนี้ยังอยู่ในเครื่องเท่านั้น จะหายไปเมื่อล้าง
              cache ของแอป ควรอัพโหลดไปยัง server ก่อน submit form
            </ThemedText>
          </View>
        </View>
      </ThemedView>
    );
  }

  // ══════════════════════════════════════════════════════════
  // RENDER: Empty state (no image yet)
  // ══════════════════════════════════════════════════════════
  return (
    <ThemedView style={styles.container}>
      <View
        style={[
          styles.emptyContainer,
          { paddingTop: insets.top + 20, paddingBottom: insets.bottom + BottomTabInset + 20 },
        ]}>
        {/* Hero section */}
        <View style={styles.heroSection}>
          <View style={styles.heroIconContainer}>
            <ThemedText style={styles.heroIcon}>📸</ThemedText>
          </View>
          <ThemedText type="subtitle" style={styles.heroTitle}>
            Event Photo
          </ThemedText>
          <ThemedText
            type="small"
            themeColor="textSecondary"
            style={styles.heroSubtitle}>
            ถ่ายรูปหรือเลือกจากคลังเพื่อเพิ่มรูปภาพกิจกรรม
          </ThemedText>
        </View>

        {/* Add photo button */}
        <Pressable
          style={({ pressed }) => [
            styles.addPhotoButton,
            pressed && styles.addPhotoButtonPressed,
          ]}
          onPress={() => setShowActionSheet(true)}>
          <ThemedText style={styles.addPhotoButtonIcon}>+</ThemedText>
          <ThemedText style={styles.addPhotoButtonText}>เพิ่มรูป</ThemedText>
        </Pressable>

        {/* Feature cards */}
        <View style={styles.featureCards}>
          <View style={[styles.featureCard, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText style={styles.featureCardIcon}>🎨</ThemedText>
            <ThemedText type="small" style={styles.featureCardTitle}>
              3 ฟิลเตอร์
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.featureCardDesc}>
              ปกติ • ขาวดำ • สดใส
            </ThemedText>
          </View>

          <View style={[styles.featureCard, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText style={styles.featureCardIcon}>✂️</ThemedText>
            <ThemedText type="small" style={styles.featureCardTitle}>
              ครอปรูป
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.featureCardDesc}>
              ปรับขนาดก่อนบันทึก
            </ThemedText>
          </View>

          <View style={[styles.featureCard, { backgroundColor: theme.backgroundElement }]}>
            <ThemedText style={styles.featureCardIcon}>🔒</ThemedText>
            <ThemedText type="small" style={styles.featureCardTitle}>
              ปลอดภัย
            </ThemedText>
            <ThemedText type="small" themeColor="textSecondary" style={styles.featureCardDesc}>
              ขออนุญาตก่อนเข้าถึง
            </ThemedText>
          </View>
        </View>
      </View>

      {/* Action Sheet */}
      <ActionSheet
        visible={showActionSheet}
        onTakePhoto={handleTakePhoto}
        onChooseFromGallery={handleChooseFromGallery}
        onCancel={() => setShowActionSheet(false)}
      />
    </ThemedView>
  );
}

// ══════════════════════════════════════════════════════════════
// STYLES
// ══════════════════════════════════════════════════════════════
const styles = StyleSheet.create({
  container: {
    flex: 1,
  },

  // ── Empty state ────────────────────────────────────────
  emptyContainer: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    justifyContent: 'center',
    alignItems: 'center',
    gap: Spacing.five,
  },
  heroSection: {
    alignItems: 'center',
    gap: Spacing.three,
  },
  heroIconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: 'rgba(59, 130, 246, 0.1)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  heroIcon: {
    fontSize: 48,
  },
  heroTitle: {
    textAlign: 'center',
  },
  heroSubtitle: {
    textAlign: 'center',
    maxWidth: 280,
  },

  // ── Add photo button ──────────────────────────────────
  addPhotoButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    backgroundColor: '#3B82F6',
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.five,
    borderRadius: Spacing.four,
    minWidth: 200,
    ...Platform.select({
      ios: {
        shadowColor: '#3B82F6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 8,
      },
    }),
  },
  addPhotoButtonPressed: {
    opacity: 0.85,
    transform: [{ scale: 0.97 }],
  },
  addPhotoButtonIcon: {
    fontSize: 24,
    color: '#fff',
    fontWeight: '700',
  },
  addPhotoButtonText: {
    fontSize: 18,
    color: '#fff',
    fontWeight: '600',
  },

  // ── Feature cards ──────────────────────────────────────
  featureCards: {
    flexDirection: 'row',
    gap: Spacing.two,
    paddingHorizontal: Spacing.two,
  },
  featureCard: {
    flex: 1,
    alignItems: 'center',
    gap: Spacing.one,
    padding: Spacing.three,
    borderRadius: Spacing.three,
  },
  featureCardIcon: {
    fontSize: 28,
  },
  featureCardTitle: {
    fontWeight: '600',
    textAlign: 'center',
  },
  featureCardDesc: {
    textAlign: 'center',
    fontSize: 11,
  },

  // ── Action Sheet ───────────────────────────────────────
  actionSheetOverlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'flex-end',
    zIndex: 100,
  },
  actionSheetBackdrop: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  actionSheetContainer: {
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.four,
    gap: Spacing.two,
  },
  actionSheetCard: {
    backgroundColor: '#fff',
    borderRadius: Spacing.three,
    overflow: 'hidden',
  },
  actionSheetTitle: {
    textAlign: 'center',
    color: '#8E8E93',
    paddingVertical: Spacing.two,
    fontWeight: '600',
  },
  actionSheetOption: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: Spacing.three,
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  actionSheetOptionPressed: {
    backgroundColor: '#f0f0f0',
  },
  actionSheetOptionIcon: {
    fontSize: 24,
  },
  actionSheetOptionText: {
    fontSize: 18,
    color: '#007AFF',
    fontWeight: '500',
  },
  actionSheetDivider: {
    height: StyleSheet.hairlineWidth,
    backgroundColor: '#C6C6C8',
    marginHorizontal: Spacing.four,
  },
  actionSheetCancel: {
    backgroundColor: '#fff',
    borderRadius: Spacing.three,
    paddingVertical: Spacing.three,
    alignItems: 'center',
  },
  actionSheetCancelText: {
    fontSize: 18,
    color: '#007AFF',
    fontWeight: '600',
  },

  // ── Camera View ────────────────────────────────────────
  cameraFullScreen: {
    flex: 1,
    backgroundColor: '#000',
  },
  camera: {
    flex: 1,
  },
  cameraTopBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.four,
  },
  cameraControlButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  cameraControlText: {
    fontSize: 20,
    color: '#fff',
  },
  cameraBottomBar: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    gap: Spacing.four,
    paddingTop: Spacing.four,
    backgroundColor: 'rgba(0,0,0,0.4)',
  },
  cameraFilterRow: {
    flexDirection: 'row',
    gap: Spacing.three,
  },
  cameraFilterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.four,
    backgroundColor: 'rgba(255,255,255,0.2)',
  },
  cameraFilterChipActive: {
    backgroundColor: 'rgba(59,130,246,0.8)',
  },
  cameraFilterIcon: {
    fontSize: 16,
  },
  cameraFilterLabel: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.8)',
  },
  cameraFilterLabelActive: {
    color: '#fff',
    fontWeight: '600',
  },
  shutterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  shutterSpacer: {
    flex: 1,
  },
  shutterButton: {
    width: 76,
    height: 76,
    borderRadius: 38,
    backgroundColor: 'rgba(255,255,255,0.3)',
    justifyContent: 'center',
    alignItems: 'center',
    borderWidth: 4,
    borderColor: '#fff',
  },
  shutterButtonPressed: {
    opacity: 0.7,
    transform: [{ scale: 0.95 }],
  },
  shutterInner: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#fff',
  },

  // ── Preview ────────────────────────────────────────────
  previewContainer: {
    flex: 1,
    paddingHorizontal: Spacing.four,
    gap: Spacing.three,
  },
  previewHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  previewTitle: {
    fontSize: 24,
  },
  uploadedBadge: {
    backgroundColor: '#10B981',
    paddingVertical: Spacing.one,
    paddingHorizontal: Spacing.two,
    borderRadius: Spacing.two,
  },
  uploadedBadgeText: {
    color: '#fff',
    fontSize: 12,
    fontWeight: '600',
  },
  previewImageWrapper: {
    flex: 1,
    borderRadius: Spacing.three,
    overflow: 'hidden',
    backgroundColor: '#000',
    minHeight: 200,
  },
  previewImage: {
    flex: 1,
    width: '100%',
  },
  bwOverlay: {
    ...StyleSheet.absoluteFill,
    backgroundColor: 'rgba(0,0,0,0)',
    // On native, we use tintColor approach via Image component
    // This overlay is a fallback visual cue
  },

  // ── Filters ────────────────────────────────────────────
  filterContainer: {
    gap: Spacing.two,
  },
  filterLabel: {
    fontWeight: '600',
  },
  filterRow: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  filterChip: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.three,
    borderWidth: 2,
    borderColor: 'rgba(128,128,128,0.2)',
  },
  filterChipActive: {
    borderColor: '#3B82F6',
    backgroundColor: 'rgba(59,130,246,0.1)',
  },
  filterChipIcon: {
    fontSize: 18,
  },
  filterChipText: {
    fontSize: 14,
    fontWeight: '500',
    color: '#888',
  },
  filterChipTextActive: {
    color: '#3B82F6',
    fontWeight: '700',
  },

  // ── Preview Actions ────────────────────────────────────
  previewActions: {
    flexDirection: 'row',
    gap: Spacing.two,
  },
  actionButton: {
    flex: 1,
    paddingVertical: Spacing.two,
    borderRadius: Spacing.three,
    alignItems: 'center',
    justifyContent: 'center',
  },
  secondaryActionButton: {
    backgroundColor: 'rgba(59,130,246,0.1)',
  },
  secondaryActionText: {
    color: '#3B82F6',
    fontWeight: '600',
    fontSize: 13,
  },
  dangerActionButton: {
    backgroundColor: 'rgba(239,68,68,0.1)',
  },
  dangerActionText: {
    color: '#EF4444',
    fontWeight: '600',
    fontSize: 13,
  },

  // ── Upload ─────────────────────────────────────────────
  uploadButton: {
    backgroundColor: '#3B82F6',
    paddingVertical: Spacing.three,
    borderRadius: Spacing.three,
    alignItems: 'center',
    ...Platform.select({
      ios: {
        shadowColor: '#3B82F6',
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 8,
      },
      android: {
        elevation: 6,
      },
    }),
  },
  uploadButtonDisabled: {
    opacity: 0.6,
  },
  uploadButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  uploadingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
  },

  // ── URI Info Card ──────────────────────────────────────
  uriInfoCard: {
    backgroundColor: 'rgba(59,130,246,0.08)',
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.three,
    borderRadius: Spacing.two,
    borderLeftWidth: 3,
    borderLeftColor: '#3B82F6',
  },

  // ── Permission ─────────────────────────────────────────
  permissionContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.four,
  },
  permissionCard: {
    alignItems: 'center',
    gap: Spacing.three,
    maxWidth: 320,
  },
  permissionIcon: {
    fontSize: 64,
  },
  permissionTitle: {
    textAlign: 'center',
  },
  permissionDesc: {
    textAlign: 'center',
  },
  permissionActions: {
    alignItems: 'center',
    gap: Spacing.two,
  },
  permissionButton: {
    paddingVertical: Spacing.two,
    paddingHorizontal: Spacing.five,
    borderRadius: Spacing.three,
    minWidth: 160,
    alignItems: 'center',
  },
  primaryButton: {
    backgroundColor: '#3B82F6',
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  permissionHint: {
    textAlign: 'center',
    maxWidth: 260,
  },

  // ── General ────────────────────────────────────────────
  pressed: {
    opacity: 0.7,
  },
  backButton: {
    position: 'absolute',
    left: 20,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  backButtonText: {
    color: '#fff',
    fontSize: 18,
  },
});
