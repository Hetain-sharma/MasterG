import React, { useState } from 'react';
import {
  View,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Alert,
} from 'react-native';
import MaterialCommunityIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import AppSafeArea from '../../components/common/AppSafeArea';
import AppText from '../../components/common/AppText';
import AppButton from '../../components/common/AppButton';
import GoBackHeader from '../../components/common/GoBackHeader';
import LegalWebviewModal from '../../components/common/LegalWebviewModal';
import { colors } from '../../theme/colors';
import { logLogout } from '../../utils/analytics';
import * as Sentry from '@sentry/react-native';
import { spacing } from '../../theme/spacing';
import { typography } from '../../theme/typography';
import { useNavigation } from '@react-navigation/native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { clearAuthData, getAuthData } from '../../utils/secureStore';
import { deleteNotificationToken } from '../../config/notifications';
import { Platform, ToastAndroid } from 'react-native';
import { useDispatch } from 'react-redux';
import { clearRetailerProfile } from '../../features/profile/retailerSlice';
import { BASE_URL } from '../../api/apiClient';

const SettingsScreen = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();

  const [modalVisible, setModalVisible] = useState(false);
  const [modalUrl, setModalUrl] = useState('');
  const [modalTitle, setModalTitle] = useState('');

  const openModal = (url, title) => {
    setModalUrl(url);
    setModalTitle(title);
    setModalVisible(true);
  };

  const handleLogout = () => {
    Alert.alert(
      'Confirm Logout',
      'Are you sure you want to logout?',
      [
        {
          text: 'Cancel',
          style: 'cancel',
        },
        {
          text: 'Logout',
          style: 'destructive',
          onPress: async () => {
            try {
              // 1️⃣ Delete FCM token before clearing auth
              await deleteNotificationToken();

              // 2️⃣ Clear secure storage
              await clearAuthData();
              logLogout();

              // 3️⃣ Clear AsyncStorage
              await AsyncStorage.clear();

              // 4️⃣ Clear Redux
              dispatch(clearRetailerProfile());

              // 5️⃣ Navigate
              navigation.replace('Auth');

              if (Platform.OS === 'android') {
                ToastAndroid.show(
                  'Logged out successfully',
                  ToastAndroid.SHORT,
                );
              }
            } catch (error) {
              console.log('Logout Error:', error);
            }
          },
        },
      ],
      { cancelable: true },
    );
  };

  const handleDeleteProfile = () => {
    Alert.alert(
      'Delete Account',
      'Your account and all associated data will be permanently deleted after 90 days.\n\nDuring this period you can reactivate your account by logging in again.',

      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Yes, Delete My Account',
          style: 'destructive',
          onPress: async () => {
            try {
              const authData = await getAuthData();
              const token = await authData.token; // adjust key if needed
              if (!token) throw new Error('User not authenticated');
              console.log(token);

              // 2️⃣ Call delete API
              const response = await fetch(`${BASE_URL}/retailer/delete`, {
                method: 'POST',
                headers: {
                  Authorization: `Bearer ${token}`,
                  'Content-Type': 'application/json',
                },
                body: JSON.stringify({}),
              });

              if (!response.ok) {
                const errorText = await response.text();
                throw new Error(`Delete failed: ${errorText}`);
              }

              // 3️⃣ Delete FCM token
              await deleteNotificationToken();

              // 4️⃣ Clear secure storage
              await clearAuthData();

              // 5️⃣ Clear AsyncStorage
              await AsyncStorage.clear();

              // 6️⃣ Clear Redux
              dispatch(clearRetailerProfile());

              // 7️⃣ Navigate to Auth
              navigation.replace('Auth');

              // 8️⃣ Show confirmation
              if (Platform.OS === 'android') {
                ToastAndroid.show(
                  'Profile deleted successfully',
                  ToastAndroid.SHORT,
                );
              }
            } catch (error) {
              Sentry.captureException(error);
              console.log('Delete Profile Error:', error);
              Alert.alert('Error', error.message || 'Something went wrong');
            }
          },
        },
      ],
      { cancelable: true },
    );
  };

  const handleReportIssue = () =>
    openModal('https://masterg.ai/help-center.html', 'Help Center');
  const handleFaq = () => openModal('https://masterg.ai/faq.html', 'FAQ');
  const handleContactUs = () =>
    openModal('https://masterg.ai/contact-us.html', 'Contact Us');

  const SettingItem = ({
    icon,
    label,
    onPress,
    rightElement,
    disabled = false,
  }) => (
    <TouchableOpacity
      style={styles.settingItem}
      onPress={disabled ? null : onPress}
      activeOpacity={disabled ? 1 : 0.7}
      disabled={disabled}
    >
      <View style={styles.settingLeft}>
        <MaterialCommunityIcons
          name={icon}
          size={24}
          color={colors.primary}
          style={styles.settingIcon}
        />
        <AppText style={styles.settingLabel}>{label}</AppText>
      </View>
      {!disabled &&
        (rightElement || (
          <MaterialCommunityIcons
            name="chevron-right"
            size={24}
            color={colors.textSecondary}
          />
        ))}
    </TouchableOpacity>
  );

  const SectionTitle = ({ title }) => (
    <AppText style={styles.sectionTitle}>{title}</AppText>
  );

  return (
    <AppSafeArea style={styles.container}>
      <GoBackHeader title="Settings" showSearch={false} />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Account Settings Section */}
        <View style={styles.section}>
          <SectionTitle title="ACCOUNT" />
          <View style={styles.sectionContent}>
            <SettingItem
              icon="account-circle"
              label="Edit Profile"
              onPress={() => navigation.navigate('EditProfile')}
            />
            <SettingItem
              icon="account-remove-outline"
              label="Delete Profile"
              onPress={handleDeleteProfile}
            />
          </View>
        </View>

        {/* Help & Support Section */}
        <View style={styles.section}>
          <SectionTitle title="HELP & SUPPORT" />
          <View style={styles.sectionContent}>
            <SettingItem icon="help-circle" label="FAQ" onPress={handleFaq} />
            <SettingItem
              icon="chat"
              label="Contact Us"
              onPress={handleContactUs}
            />
            <SettingItem
              icon="bug-report"
              label="Help Center"
              onPress={handleReportIssue}
            />
          </View>
        </View>

        {/* Legal Section */}
        <View style={styles.section}>
          <SectionTitle title="LEGAL" />
          <View style={styles.sectionContent}>
            <SettingItem
              icon="file-document"
              label="Terms & Conditions"
              onPress={() =>
                openModal(
                  'https://masterg.ai/terms-and-conditions.html',
                  'Terms & Conditions',
                )
              }
            />
            <SettingItem
              icon="shield-account"
              label="Privacy Policy"
              onPress={() =>
                openModal(
                  'https://masterg.ai/privacy-policy.html',
                  'Privacy Policy',
                )
              }
            />
          </View>
        </View>

        {/* About Section */}
        <View style={styles.section}>
          <SectionTitle title="ABOUT" />
          <View style={styles.sectionContent}>
            <SettingItem icon="information" label="About App" disabled />
            <View style={styles.versionInfo}>
              <AppText color="textSecondary" style={styles.versionText}>
                MasterG
              </AppText>
              <AppText color="textSecondary" style={styles.versionText}>
                MasterG App v1.0.0 (1)
              </AppText>
              <AppText color="textSecondary" style={styles.versionText}>
                MasterG Retail Private Limited
              </AppText>
              <AppText color="textSecondary" style={styles.versionText}>
                © 2026 All rights reserved
              </AppText>
            </View>
          </View>
        </View>

        {/* Logout Button */}
        <AppButton
          title="Logout"
          onPress={handleLogout}
          style={styles.logoutButton}
          variant="secondary"
        />

        <View style={{ height: spacing.lg }} />
      </ScrollView>

      <LegalWebviewModal
        visible={modalVisible}
        url={modalUrl}
        title={modalTitle}
        onClose={() => setModalVisible(false)}
      />
    </AppSafeArea>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
  },
  section: {
    marginBottom: spacing.lg,
  },
  sectionTitle: {
    fontSize: typography.fontSize.xs,
    fontWeight: '600',
    color: colors.textMuted,
    marginBottom: spacing.sm,
    letterSpacing: 0.5,
  },
  sectionContent: {
    backgroundColor: colors.surface,
    borderRadius: 12,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
  },
  settingItem: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  settingItemLast: {
    borderBottomWidth: 0,
  },
  settingLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  settingIcon: {
    marginRight: spacing.md,
    width: 24,
  },
  settingLabel: {
    fontSize: typography.fontSize.md,
    color: colors.textPrimary,
    fontWeight: '500',
  },
  versionInfo: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  versionText: {
    fontSize: typography.fontSize.sm,
    textAlign: 'center',
  },
  logoutButton: {
    marginVertical: spacing.lg,
    paddingVertical: spacing.md,
    // backgroundColor: colors.error,
    borderWidth: 1,
    borderColor: colors.error,
    borderRadius: 8,
  },
});

export default SettingsScreen;
