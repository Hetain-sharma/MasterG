import React, { useEffect, useRef, useState } from 'react';
import {
  StyleSheet,
  Image,
  Animated,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  ActivityIndicator,
  Keyboard,
} from 'react-native';

import AppSafeArea from '../../components/common/AppSafeArea';
import AppText from '../../components/common/AppText';
import AppView from '../../components/common/AppView';

import LinearGradient from 'react-native-linear-gradient';
import { OtpInput } from 'react-native-otp-entry';
import { colors } from '../../theme/colors';
import { spacing } from '../../theme/spacing';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { BASE_URL } from '../../api/apiClient';
import { saveAuthData } from '../../utils/secureStore';
import { loadRetailerProfile } from '../../features/profile/retailerSlice';
import { useDispatch } from 'react-redux';
import Icon from 'react-native-vector-icons/MaterialIcons';
import { getAppType } from '../../config/appConfig';
import { logLogin, logLoginFailed } from '../../utils/analytics';
import * as Sentry from '@sentry/react-native';
import { registerForPushNotifications } from '../../config/notifications';

export default function OtpScreen({ navigation, route }) {
  const { mobile } = route.params;

  const [otpValue, setOtpValue] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [timer, setTimer] = useState(120);
  const [resending, setResending] = useState(false);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  const dispatch = useDispatch();

  const otpRef = useRef(null);
  const fadeAnim = useRef(new Animated.Value(0)).current;

  const logo = require('../../assets/images/light-logo.png');

  useEffect(() => {
    Animated.timing(fadeAnim, {
      toValue: 1,
      duration: 800,
      useNativeDriver: true,
    }).start();
  }, []);

  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', () =>
      setKeyboardVisible(true),
    );
    const hideSub = Keyboard.addListener('keyboardDidHide', () =>
      setKeyboardVisible(false),
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  useEffect(() => {
    if (timer === 0) return;

    const interval = setInterval(() => {
      setTimer(prev => prev - 1);
    }, 1000);

    return () => clearInterval(interval);
  }, [timer]);

  const formatTime = seconds => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
  };

  const handleClearOtp = () => {
    otpRef.current?.clear();
    setOtpValue('');
    setError('');
  };

  const handleVerify = async filledOtp => {
    const enteredOtp = typeof filledOtp === 'string' ? filledOtp : otpValue;

    if (enteredOtp.length !== 6) {
      setError('Please enter all 6 digits');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await fetch(`${BASE_URL}/auth/verify-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-App-Type': getAppType(),
        },
        body: JSON.stringify({
          mobile: mobile,
          otp: enteredOtp,
          role: 'RETAILER',
        }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        // Clear OTP on failure so user can retry
        otpRef.current?.clear();
        setOtpValue('');
        logLoginFailed({ reason: data.message || 'OTP verification failed' });
        throw new Error(
          data.message || 'OTP verification failed. Please try again.',
        );
      }

      // 🔐 Store token + retailerId securely
      await saveAuthData(data.token, data.retailer.retailerId);
      logLogin({ retailerId: data.retailer.retailerId });

      await registerForPushNotifications();

      // Load latest profile from backend
      const profile = await dispatch(loadRetailerProfile()).unwrap();
      const addresses = profile?.address || [];

      // Store non-sensitive data
      await AsyncStorage.setItem('user_mobile', data.user.mobile);
      await AsyncStorage.setItem('user_role', data.user.role);
      await AsyncStorage.setItem(
        'retailer_data',
        JSON.stringify({
          pincode: addresses[0]?.pincode || null,
        }),
      );

      // ✅ Check if pincode exists
      const hasLocation =
        addresses.length > 0 &&
        addresses[0].pincode !== null &&
        addresses[0].pincode !== undefined &&
        addresses[0].pincode !== '' &&
        addresses[0].pincode !== 0;

      if (hasLocation) {
        navigation.replace('App');
      } else {
        navigation.replace('GetLocation');
      }
    } catch (err) {
      Sentry.captureException(err);
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleResendOtp = async () => {
    try {
      setResending(true);
      setError('');

      const response = await fetch(`${BASE_URL}/auth/send-otp`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-App-Type': getAppType(),
        },
        body: JSON.stringify({ mobile }),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to resend OTP');
      }

      setTimer(120);
      otpRef.current?.clear();
      setOtpValue('');
      setError('');
    } catch (err) {
      Sentry.captureException(err);
      setError(err.message || 'Unable to resend OTP');
    } finally {
      setResending(false);
    }
  };

  return (
    <AppSafeArea style={{ padding: spacing.lg }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <Animated.View
          style={[
            styles.content,
            keyboardVisible ? styles.contentKeyboardOpen : null,
            { opacity: fadeAnim },
          ]}
        >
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
            padding: spacing.md,
          }}
        >
          <AppView
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <AppText style={styles.title}>Enter OTP</AppText>
            {otpValue.length > 0 && (
              <Pressable onPress={handleClearOtp} hitSlop={10}>
                <Icon
                  name="close"
                  size={24}
                  color={colors.textSecondary || '#666'}
                />
              </Pressable>
            )}
          </AppView>

          <AppText style={styles.sentText}>Sent to {mobile}</AppText>

          <OtpInput
            ref={otpRef}
            numberOfDigits={6}
            onTextChange={text => {
              setOtpValue(text);
              setError('');
            }}
            onFilled={handleVerify}
            focusColor={error ? '#D32F2F' : colors.primary}
            textInputProps={{
              autoComplete: 'sms-otp',
              textContentType: 'oneTimeCode',
            }}
            theme={{
              containerStyle: styles.otpContainer,
              pinCodeContainerStyle: {
                ...styles.otpBox,
                borderColor: error ? '#D32F2F' : colors.border,
              },
              pinCodeTextStyle: {
                fontSize: 18,
                color: colors.textPrimary,
              },
            }}
          />

          {error ? <AppText style={styles.errorText}>{error}</AppText> : null}

          <TouchableOpacity
            style={[styles.OtpButton, loading && styles.buttonDisabled]}
            onPress={handleVerify}
            activeOpacity={0.8}
            disabled={loading}
          >
            {loading ? (
              <ActivityIndicator size="small" color="#000000" />
            ) : (
              <AppText style={styles.OtpButtonTextSelected}>
                Verify & Login
              </AppText>
            )}
          </TouchableOpacity>

          {timer > 0 ? (
            <AppText style={styles.timerText}>
              Resend OTP in {formatTime(timer)}
            </AppText>
          ) : (
            <Pressable onPress={handleResendOtp} disabled={resending}>
              <AppText style={styles.resendText}>
                {resending ? 'Resending...' : 'Resend OTP'}
              </AppText>
            </Pressable>
          )}

          <Pressable onPress={() => navigation.goBack()}>
            <AppText style={styles.changeNumber}>Change number</AppText>
          </Pressable>
        </AppView>
      </KeyboardAvoidingView>
    </AppSafeArea>
  );
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
    flexShrink: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  contentKeyboardOpen: {
    justifyContent: 'flex-start',
    paddingTop: 28,
  },

  logo: {
    width: 300,
    height: 90,
    marginBottom: 6,
  },

  subtitle: {
    fontSize: 14,
    letterSpacing: 1,
  },

  title: {
    fontSize: 18,
    marginBottom: 4,
  },

  timerText: {
    textAlign: 'center',
    opacity: 0.6,
    marginBottom: 4,
    fontSize: 16,
    padding: 4,
  },

  resendText: {
    textAlign: 'center',
    fontWeight: '600',
    marginBottom: 4,
  },

  sentText: {
    opacity: 0.6,
    marginBottom: 10,
    fontSize: 16,
  },

  otpContainer: {
    marginBottom: 12,
  },

  otpBox: {
    width: 40,
    height: 48,
    borderWidth: 1.5,
    borderRadius: 10,
  },

  errorText: {
    color: '#D32F2F',
    fontSize: 14,
    marginBottom: 12,
    textAlign: 'center',
  },

  changeNumber: {
    textAlign: 'center',
    opacity: 0.8,
    fontSize: 16,
    marginVertical: 10,
  },

  divider: {
    width: 160,
    height: 1,
    marginBottom: 12,
    opacity: 0.9,
    transform: [{ scaleX: 0.85 }],
  },

  OtpButtonTextSelected: {
    color: '#000000',
    fontSize: 18,
    fontWeight: '600',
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
    zIndex: 0,
  },

  buttonDisabled: {
    opacity: 0.7,
  },
});
