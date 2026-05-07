import React from 'react';
import { TouchableOpacity, Text } from 'react-native';
import styles from '../../screens/Cart/styles';

const PlaceOrderButton = ({ finalTotal, onPress, disabled }) => {
  return (
    <TouchableOpacity
      style={[styles.placeOrderBtn, disabled && { opacity: 0.5 }]}
      onPress={onPress}
      disabled={disabled}
    >
      <Text style={styles.placeOrderText}>Proceed to pay</Text>
      <Text style={styles.placeOrderPrice}>₹{finalTotal}</Text>
    </TouchableOpacity>
  );
};

export default PlaceOrderButton;
