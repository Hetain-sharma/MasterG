import React from 'react';
import { View, Text, Modal, TouchableOpacity } from 'react-native';
import MaterialDesignIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import styles from '../../screens/Cart/styles';
import { colors } from '../../theme/colors';
import { useNavigation } from '@react-navigation/native';

const OrderSuccessModal = ({
  visible,
  DELIVERY_TIME,
  selectedTimeSlot,
  orderId,
  onClose,
}) => {
  const navigation = useNavigation();

  const goToHome = () => {
    onClose();
    navigation.reset({
      index: 0,
      routes: [{ name: 'App' }],
    });
    console.log('go to home');
  };

  const viewOrder = () => {
    onClose();
    if (orderId) {
      navigation.navigate('ViewOrder', { orderId });
      return;
    }

    navigation.reset({
      index: 0,
      routes: [
        {
          name: 'App',
          state: {
            routes: [
              {
                name: 'Tab',
                state: {
                  index: 3, // 👈 Orders tab index
                  routes: [
                    { name: 'Home' },
                    { name: 'Insights' },
                    { name: 'Mic' },
                    { name: 'Orders' }, // ✅ TARGET
                    { name: 'Cart' },
                  ],
                },
              },
            ],
          },
        },
      ],
    });
  };

  return (
    <Modal transparent visible={visible} onRequestClose={onClose}>
      <View style={styles.confirmedModalOverlay}>
        <View style={styles.confirmedModalContent}>
          <View style={styles.celebrationContainer}>
            <Text style={styles.partyPopper}>🎉</Text>
          </View>

          <Text style={styles.confirmedTitle}>Order Confirmed!</Text>
          <Text style={styles.confirmedSubtitle}>
            Your order has been placed successfully
          </Text>

          <View style={styles.confirmedDetails}>
            <View style={styles.confirmedDetailRow}>
              <MaterialDesignIcons
                name="check-circle"
                size={20}
                color={colors.primary}
              />
              <Text style={styles.confirmedDetailText}>
                Order confirmed and processing
              </Text>
            </View>

            <View style={styles.confirmedDetailRow}>
              <MaterialDesignIcons
                name="truck-delivery"
                size={20}
                color={colors.primary}
              />
              <Text style={styles.confirmedDetailText}>
                Estimated delivery: {DELIVERY_TIME}
              </Text>
            </View>

            <View style={styles.confirmedDetailRow}>
              <MaterialDesignIcons
                name="clock-time-four-outline"
                size={20}
                color={colors.primary}
              />
              <Text style={styles.confirmedDetailText}>
                Selected slot: {selectedTimeSlot?.label || 'Not selected'}
              </Text>
            </View>

            <View style={styles.confirmedDetailRow}>
              <MaterialDesignIcons
                name="email-outline"
                size={20}
                color={colors.primary}
              />
              <Text style={styles.confirmedDetailText}>
                The confirmation has been sent to your attached mobile number.
              </Text>
            </View>
          </View>

          <View style={styles.successBtn}>
            <TouchableOpacity
              style={styles.successPrimaryBtn}
              onPress={viewOrder}
            >
              <Text style={styles.successPrimaryText}>View Order</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.successSecondaryBtn}
              onPress={goToHome}
            >
              <Text style={styles.successSecondaryText}>Go to Home</Text>
            </TouchableOpacity>
          </View>

          <Text style={styles.thanksText}>Thank you for your purchase! 🛍️</Text>
        </View>
      </View>
    </Modal>
  );
};

export default OrderSuccessModal;
