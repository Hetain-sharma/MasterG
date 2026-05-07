import React from 'react';
import { View, Text, Image, TouchableOpacity } from 'react-native';
import MaterialDesignIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import {
  incrementQuantity,
  decrementQuantity,
  removeItem,
} from '../../features/cart/cartSlice';
import styles from '../../screens/Cart/styles';
import { logRemoveFromCart } from '../../utils/analytics';
import { ToastAndroid, Platform, Alert } from 'react-native';

const CartItem = ({ item, dispatch }) => {
  const { product, quantity } = item;
  const MAX_LIMIT_PER_ITEM = 10;

  const availableStock = product.stock?.availableQuantity ?? 0;
  const minimumThreshold = product.stock?.minimumThreshold ?? 0;
  const isOutOfStock = product.stock?.outOfStock ?? false;

  const sellableQuantity = Math.max(availableStock - minimumThreshold, 0);

  const maxAllowedQuantity = Math.min(MAX_LIMIT_PER_ITEM, sellableQuantity);

  const showMaxToast = () => {
    let message = '';

    if (sellableQuantity === 0 || isOutOfStock) {
      message = 'Product is out of stock';
    } else if (sellableQuantity <= MAX_LIMIT_PER_ITEM) {
      message = `Only ${sellableQuantity} items available`;
    } else {
      message = `Maximum ${MAX_LIMIT_PER_ITEM} items allowed`;
    }

    Platform.OS === 'android'
      ? ToastAndroid.show(message, ToastAndroid.SHORT)
      : Alert.alert('Limit Reached', message);
  };

  return (
    <View style={styles.cartItem}>
      <Image source={{ uri: product.image }} style={styles.productImage} />

      <View style={styles.itemDetails}>
        <Text style={styles.productName}>{product.name}</Text>
        <Text style={styles.description}>{product.weight}</Text>
        <Text style={styles.price}>₹{product.discountedPrice}</Text>
      </View>

      <View style={styles.quantityControl}>
        <TouchableOpacity
          onPress={() => dispatch(decrementQuantity(product.id))}
        >
          <Text style={styles.quantityText}>−</Text>
        </TouchableOpacity>

        <Text style={styles.quantityValue}>{quantity}</Text>

        <TouchableOpacity
          onPress={() => {
            if (quantity >= maxAllowedQuantity) {
              showMaxToast();
              return;
            }

            dispatch(incrementQuantity(product.id));
          }}
        >
          <Text
            style={[
              styles.quantityText,
              quantity >= maxAllowedQuantity && { opacity: 0.4 },
            ]}
          >
            +
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        onPress={() => {
          logRemoveFromCart({
            productId: product.id,
            productName: product.name,
          });
          dispatch(removeItem(product.id));
        }}
        style={styles.deleteBtn}
      >
        <MaterialDesignIcons name="delete-outline" style={styles.deleteIcon} />
      </TouchableOpacity>
    </View>
  );
};

export default CartItem;
