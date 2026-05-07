import React from 'react';
import { Text, View } from 'react-native';
import CartItem from './CartItem';
import styles from '../../screens/Cart/styles';

const MinimumOrderBanner = ({ remainingAmount }) => {
  return (
    <View style={styles.warningBox}>
      <View style={styles.warningRow}>
        <Text style={styles.warningIcon}>🛒</Text>
        <Text style={styles.warningText}>
          Add ₹{remainingAmount} more to place your order
        </Text>
      </View>
    </View>
  );
};

export default MinimumOrderBanner;
