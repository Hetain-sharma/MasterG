import React from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Image,
  StyleSheet,
  Pressable,
  ToastAndroid,
} from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useDispatch, useSelector } from 'react-redux';
import {
  addToCart,
  incrementQuantity,
  decrementQuantity,
} from '../../features/cart/cartSlice';
import { selectCartItemById } from '../../features/cart/cartSelectors';
import { Dimensions } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { mapProductToCartItem } from '../../utils/mapProductToCartItem';
import { logAddToCart } from '../../utils/analytics';
import { Platform, Alert } from 'react-native';

const { width } = Dimensions.get('window');
const ITEM_WIDTH = (width - 48) / 2;

const ProductCard = ({ item }) => {
  const dispatch = useDispatch();
  const navigation = useNavigation();
  const cartItem = useSelector(selectCartItemById(item.productId));
  const inCartQuantity = cartItem?.quantity ?? 0;

  const MAX_LIMIT_PER_ITEM = 10;
  const availableStock = item.stock?.availableQuantity ?? 0;
  const isOutOfStock = item.stock?.outOfStock ?? false;
  const minimumThreshold = item.stock?.minimumThreshold ?? 0;

  const sellableQuantity = Math.max(availableStock - minimumThreshold, 0);

  const isActuallyOutOfStock = isOutOfStock || sellableQuantity === 0;

  // This is the real max user can add
  const maxAllowedQuantity = Math.min(MAX_LIMIT_PER_ITEM, sellableQuantity);

  const showMaxToast = () => {
    let message = '';

    if (sellableQuantity === 0 || isOutOfStock) {
      message = 'Product is out of stock';
    } else if (inCartQuantity >= maxAllowedQuantity) {
      // user hit limit (either stock-based or max 10)
      if (sellableQuantity < MAX_LIMIT_PER_ITEM) {
        message = `Only ${sellableQuantity} items available`;
      } else {
        message = `Maximum ${MAX_LIMIT_PER_ITEM} items allowed per product`;
      }
    } else {
      message = `Only ${sellableQuantity} items available`;
    }

    if (Platform.OS === 'android') {
      ToastAndroid.show(message, ToastAndroid.SHORT);
    } else {
      Alert.alert('Limit Reached', message);
    }
  };

  // Extract pricing information
  const sellingPrice = item.pricing?.sellingPrice || 0;
  const mrp = item.pricing?.mrp || sellingPrice;

  // Extract quantity information
  const quantityDisplay = `${item.quantity?.value}${item.quantity?.unit || ''}`;

  function handleDetails() {
    navigation.navigate('Product-Details', {
      productId: item.productId,
      productName: item.name,
    });
  }

  // console.log(item);

  return (
    <TouchableOpacity style={styles.productCard} onPress={handleDetails}>
      <View style={styles.imageBadgeContainer}>
        <Image
          source={
            item?.image
              ? { uri: item.image }
              : Array.isArray(item?.images) && item.images.length > 0
              ? { uri: item.images[0] }
              : require('../../assets/images/no-image.png')
          }
          style={styles.productImage}
          resizeMode="contain"
          onError={e => {
            console.log('Image load failed:', e.nativeEvent.error);
          }}
        />
      </View>

      <View style={styles.productInfo}>
        <Text style={styles.productName} numberOfLines={2}>
          {item.name}
        </Text>
        <Text style={styles.weight}>{quantityDisplay}</Text>
        <Text style={styles.description} numberOfLines={2} ellipsizeMode="tail">
          {item.description}
        </Text>

        <View style={styles.priceContainer}>
          <Text style={styles.discountedPrice}>₹{sellingPrice}</Text>
          <Text style={styles.originalPrice}>₹{mrp}</Text>
        </View>
      </View>

      <View style={styles.actionButton}>
        {inCartQuantity > 0 ? (
          <View style={styles.quantityContainer}>
            <Pressable
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={e => {
                e.stopPropagation();
                dispatch(decrementQuantity(item.productId));
              }}
            >
              <Text style={styles.quantityText}>−</Text>
            </Pressable>

            <Text style={styles.quantity}>{inCartQuantity}</Text>

            <Pressable
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              onPress={e => {
                e.stopPropagation();

                if (inCartQuantity >= maxAllowedQuantity) {
                  showMaxToast();
                  return;
                }

                dispatch(incrementQuantity(item.productId));
              }}
            >
              <Ionicons name="add" size={16} color="#000" />
            </Pressable>
          </View>
        ) : (
          <TouchableOpacity
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={[
              styles.addButton,
              isActuallyOutOfStock && { backgroundColor: '#555' },
            ]}
            disabled={isActuallyOutOfStock}
            onPress={e => {
              e?.stopPropagation?.();

              if (isActuallyOutOfStock) {
                showMaxToast();
                return;
              }

              dispatch(addToCart(mapProductToCartItem(item)));
              logAddToCart({
                productId: item.productId,
                productName: item.name,
                price: item.pricing?.sellingPrice || 0,
              });
            }}
          >
            <Ionicons name="add" size={18} color="#000" />
            <Text style={styles.addButtonText}>
              {isActuallyOutOfStock ? 'Out of Stock' : 'Add Now'}
            </Text>
          </TouchableOpacity>
        )}
      </View>
    </TouchableOpacity>
  );
};

export default ProductCard;
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f0f0f',
  },
  section: {
    padding: 16,
  },
  detectedHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sectionTitle: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  filterButton: {
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#22C55E',
    marginRight: 8,
  },
  filterActive: {
    backgroundColor: '#22C55E',
  },
  filterButtonText: {
    color: '#fff',
    fontSize: 14,
    fontWeight: '500',
  },
  gridContainer: {
    paddingHorizontal: 16,
    justifyContent: 'space-between',
  },
  productCard: {
    width: ITEM_WIDTH,
    backgroundColor: '#1a1a1a',
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    marginBottom: 12,
  },
  imageBadgeContainer: {
    height: 140,
  },
  productImage: {
    width: '100%',
    height: '100%',
    borderTopLeftRadius: 12,
    borderTopRightRadius: 12,
  },
  badge: {
    position: 'absolute',
    top: 8,
    right: 8,
    backgroundColor: '#22C55E',
    width: 26,
    height: 26,
    borderRadius: 13,
    alignItems: 'center',
    justifyContent: 'center',
  },
  productInfo: {
    padding: 10,
  },
  productName: {
    color: '#fff',
    fontSize: 13,
    fontWeight: '600',
    height: 34,
  },
  weight: {
    color: '#aaa',
    fontSize: 12,
  },
  description: {
    color: '#888',
    fontSize: 12,
    marginTop: 4,
    padding: 1,
    height: 34,
  },
  onlyLabel: {
    color: '#777',
    fontSize: 11,
  },
  priceContainer: {
    flexDirection: 'row',
    gap: 6,
    marginTop: 6,
  },
  discountedPrice: {
    color: '#22C55E',
    fontSize: 16,
    fontWeight: '700',
  },
  originalPrice: {
    color: '#777',
    fontSize: 12,
    textDecorationLine: 'line-through',
  },
  actionButton: {
    padding: 10,
  },
  addButton: {
    backgroundColor: '#22C55E',
    borderRadius: 8,
    paddingVertical: 10,
    alignItems: 'center',
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 6,
  },
  addButtonText: {
    fontWeight: '600',
    color: '#000',
  },
  quantityContainer: {
    flexDirection: 'row',
    backgroundColor: '#22C55E',
    borderRadius: 8,
    padding: 8,
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  quantityText: {
    fontSize: 18,
    fontWeight: '600',
  },
  quantity: {
    fontSize: 14,
    fontWeight: '600',
  },
});
