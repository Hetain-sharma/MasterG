import React, { useRef, useState, useEffect } from 'react';
import {
  TextInput,
  Alert,
  View,
  StyleSheet,
  Image,
  Animated,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  Text,
  ActivityIndicator,
} from 'react-native';
import LegalWebviewModal from '../../components/common/LegalWebviewModal';

import AppSafeArea from '../../components/common/AppSafeArea';
import AppText from '../../components/common/AppText';
import AppButton from '../../components/common/AppButton';
import AppView from '../../components/common/AppView';

import LinearGradient from 'react-native-linear-gradient';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';

import { BASE_URL } from '../../api/apiClient';
import { getAppType } from '../../config/appConfig';
import { logOtpRequested } from '../../utils/analytics';
import * as Sentry from '@sentry/react-native';

export default function LoginScreen({ navigation }) {
  const [mobile, setMobile] = useState('');
  const [loading, setLoading] = useState(false);
  const [legalModalVisible, setLegalModalVisible] = useState(false);
  const [legalUrl, setLegalUrl] = useState('');
  const [legalTitle, setLegalTitle] = useState('');
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const openLegal = (url, title) => {
    setLegalUrl(url);
    setLegalTitle(title);
    setLegalModalVisible(true);
  };

  const logo = require('../../assets/images/light-logo.png');

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 1200,
      useNativeDriver: true,
    }).start();
  }, []);

  const isValidIndianNumber = number => /^[6-9]\d{9}$/.test(number);

  const handleGetOtp = async () => {
    if (!isValidIndianNumber(mobile)) {
      Alert.alert('Invalid Number', 'Enter a valid Indian mobile number');
      return;
    }

    try {
      setLoading(true);

      const response = await fetch(`${BASE_URL}/auth/send-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-App-Type': getAppType(),
        },
        body: JSON.stringify({
          mobile: mobile, // API expects without +91
        }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error('Failed to send OTP , Please try again later');
      }

      // Navigate to OTP screen
      logOtpRequested({ mobile });
      navigation.navigate('Otp', {
        mobile: mobile,
      });
    } catch (error) {
      Sentry.captureException(error);
      console.log('OTP Send Error:', error);

      let errorMessage = 'Something went wrong';

      if (error.message?.toLowerCase().includes('10')) {
        errorMessage = 'Next OTP available after 10 minutes';
      } else if (error.message?.toLowerCase().includes('already')) {
        errorMessage = 'OTP already sent. Please wait before requesting again.';
      } else if (error.message) {
        errorMessage = error.message;
      }

      Alert.alert('Error', errorMessage);
    } finally {
      setLoading(false);
    }
  };

  return (
    <AppSafeArea style={{ padding: spacing.lg }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <Animated.View style={[styles.content, { opacity: fadeAnim }]}>
          <Image source={logo} style={styles.logo} resizeMode="contain" />
          <LinearGradient
            colors={['#000000', '#FFFFFF', '#FFFFFF', '#000000']}
            locations={[0, 0.25, 0.5, 1]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 0 }}
            style={styles.divider}
          />
          <AppText style={styles.subtitle}>B2B Voice Ordering Platform</AppText>
        </Animated.View>

        <AppView
          style={{
            borderWidth: 1,
            borderColor: colors.border,
            borderRadius: 14,
            padding: spacing.lg,
            marginBottom: spacing.lg,
          }}
        >
          <AppText style={styles.title}>Login With Mobile</AppText>

          <AppView style={[styles.inputRow, { borderColor: colors.border }]}>
            <AppText style={styles.countryCode}>+91</AppText>

            <TextInput
              placeholder="Enter mobile number"
              placeholderTextColor={colors.textMuted}
              keyboardType="number-pad"
              maxLength={10}
              value={mobile}
              onChangeText={setMobile}
              style={[styles.input, { color: colors.textPrimary }]}
            />
          </AppView>

          <TouchableOpacity
            style={[styles.OtpButton, loading && styles.buttonDisabled]}
            onPress={handleGetOtp}
            activeOpacity={0.8}
            disabled={loading}
          >
            {loading ? (
              <View style={styles.loaderRow}>
                <ActivityIndicator size="small" color="#000000" />
                <Text style={styles.OtpButtonTextSelected}>
                  {'  '}Sending OTP
                </Text>
              </View>
            ) : (
              <Text style={styles.OtpButtonTextSelected}>Get OTP</Text>
            )}
          </TouchableOpacity>

          <AppText style={styles.consentText}>
            By continuing, you agree to our{' '}
            <Text
              style={styles.link}
              onPress={() =>
                openLegal(
                  'https://masterg.ai/terms-and-conditions.html',
                  'Terms & Conditions',
                )
              }
            >
              Terms & Conditions
            </Text>{' '}
            and{' '}
            <Text
              style={styles.link}
              onPress={() =>
                openLegal(
                  'https://masterg.ai/privacy-policy.html',
                  'Privacy Policy',
                )
              }
            >
              Privacy Policy
            </Text>
          </AppText>

          {/* <TouchableOpacity
            style={styles.languageButton}
            onPress={() => navigation.navigate('App')}
          >
            <Text style={styles.languageButtonText}>Skip</Text>
          </TouchableOpacity> */}
        </AppView>
        <LegalWebviewModal
          visible={legalModalVisible}
          url={legalUrl}
          title={legalTitle}
          onClose={() => setLegalModalVisible(false)}
        />
      </KeyboardAvoidingView>
    </AppSafeArea>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },

  logo: {
    width: 300,
    height: 90,
  },

  title: {
    fontSize: 20,
    marginBottom: 16,
  },

  subtitle: {
    fontSize: 14,
    letterSpacing: 1,
    marginBottom: 20,
  },

  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1.5,
    borderRadius: 10,
    paddingHorizontal: 12,
    marginBottom: 16,
  },

  countryCode: {
    fontSize: 16,
    marginRight: 8,
  },

  input: {
    flex: 1,
    height: 48,
    fontSize: 16,
  },

  button: {
    fontSize: 20,
    marginBottom: 20,
  },
  divider: {
    width: 160,
    height: 1,
    marginBottom: 12,
    opacity: 0.9,
    transform: [{ scaleX: 0.85 }],
  },

  languageButton: {
    paddingVertical: 16,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: 'transparent',
    alignItems: 'center',
    marginBottom: 10,
  },
  OtpButton: {
    paddingVertical: 16,
    paddingHorizontal: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.white,
    alignItems: 'center',
    marginBottom: 10,
  },

  languageButtonSelected: {
    backgroundColor: colors.white,
    borderColor: colors.white,
  },

  languageButtonText: {
    fontSize: 18,
    fontWeight: '600',
    color: colors.white,
  },

  OtpButtonTextSelected: {
    color: '#000000',
    fontSize: 18,
    fontWeight: '600',
  },
  buttonDisabled: {
    opacity: 0.7,
  },
  loaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  consentText: {
    textAlign: 'center',
    fontSize: 14,
    color: colors.textSecondary || '#666',
    marginBottom: spacing.sm,
    padding: 4,
  },
  link: {
    color: colors.primary || '#0066cc',
    textDecorationLine: 'underline',
  },
});
