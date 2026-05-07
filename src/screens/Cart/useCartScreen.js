import { useEffect, useState } from 'react';
import { Alert } from 'react-native';
import { useDispatch, useSelector } from 'react-redux';
import { useNavigation } from '@react-navigation/native';
import RazorpayCheckout from 'react-native-razorpay';
import {
  selectMinOrderAmount,
  selectDeliveryTimeConfig,
} from '../../features/appConfig/appConfigSelectors';

import { clearCart } from '../../features/cart/cartSlice';

import {
  selectCartItemsArray,
  selectCartTotal,
} from '../../features/cart/cartSelectors';

import { BASE_URL } from '../../api/apiClient';
import { getAuthData } from '../../utils/secureStore';
import { getAppType } from '../../config/appConfig';
import {
  logBeginCheckout,
  logPurchase,
  logPaymentFailed,
  logPaymentCancelled,
  logPincodeCheckFailed,
} from '../../utils/analytics';
import * as Sentry from '@sentry/react-native';

const fetchWithTimeout = (url, options = {}, timeout = 15000) => {
  return Promise.race([
    fetch(url, options),
    new Promise((_, reject) =>
      setTimeout(() => reject(new Error('Request timeout')), timeout),
    ),
  ]);
};

export const useCartScreen = () => {
  const dispatch = useDispatch();
  const navigation = useNavigation();

  const cartItems = useSelector(selectCartItemsArray);
  const total = useSelector(selectCartTotal);
  const MIN_ORDER_VALUE = useSelector(selectMinOrderAmount) || 200;

  const deliveryConfig = useSelector(selectDeliveryTimeConfig) || {
    start: '09:00',
    end: '22:00',
  };

  const retailerProfile = useSelector(state => state.retailer.profile);
  const addressList = retailerProfile?.address || [];

  const [selectedAddressIndex, setSelectedAddressIndex] = useState(0);
  const [showAllAddresses, setShowAllAddresses] = useState(false);

  // ✅ Always pick selected address
  const billingAddress = addressList[selectedAddressIndex] || null;

  const ShopName = retailerProfile?.storeName || retailerProfile?.ownerName;

  const [modalVisible, setModalVisible] = useState(false);
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState(null);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [currentOrderId, setCurrentOrderId] = useState(null);
  const [orderConfirmationVisible, setOrderConfirmationVisible] =
    useState(false);

  const [expandedSections, setExpandedSections] = useState({
    billing: true,
    summary: false,
    delivery: true,
  });

  const [timeSlots, setTimeSlots] = useState([]);
  const [selectedTimeSlotId, setSelectedTimeSlotId] = useState(null);
  const [slotDropdownVisible, setSlotDropdownVisible] = useState(false);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [slotsError, setSlotsError] = useState(null);

  const toggleSection = section => {
    setExpandedSections(prev => ({
      ...prev,
      [section]: !prev[section],
    }));
  };

  const formatTo12Hour = time => {
    if (!time) return '';

    const [hour, minute] = time.split(':');
    let h = parseInt(hour, 10);
    const ampm = h >= 12 ? 'PM' : 'AM';

    h = h % 12 || 12;

    return `${h}:${minute} ${ampm}`;
  };

  const getDeliveryMessage = () => {
    if (!deliveryConfig?.start || !deliveryConfig?.end) {
      return 'Delivery time unavailable';
    }

    const now = new Date();
    const currentHour = now.getHours();
    const currentMinutes = now.getMinutes();

    const [startHour, startMin] = deliveryConfig.start.split(':').map(Number);
    const [endHour, endMin] = deliveryConfig.end.split(':').map(Number);

    const currentTime = currentHour * 60 + currentMinutes;
    const startTime = startHour * 60 + startMin;
    const endTime = endHour * 60 + endMin;

    const startFormatted = formatTo12Hour(deliveryConfig.start);
    const endFormatted = formatTo12Hour(deliveryConfig.end);

    // 🟢 Case 1: Within delivery window → deliver today
    if (currentTime >= startTime && currentTime <= endTime) {
      return `Delivery today between ${startFormatted} - ${endFormatted}`;
    }

    // 🌙 Case 2: After delivery time → tomorrow
    if (currentTime > endTime) {
      return `Delivery tomorrow between ${startFormatted} - ${endFormatted}`;
    }

    // 🌅 Case 3: Before start time → today
    return `Delivery today between ${startFormatted} - ${endFormatted}`;
  };

  const DELIVERY_TIME = getDeliveryMessage();

  const selectedTimeSlot = timeSlots.find(sl => sl.id === selectedTimeSlotId);

  const fetchTimeSlots = async () => {
    try {
      setLoadingSlots(true);
      setSlotsError(null);

      const response = await fetchWithTimeout(
        'https://dprrurhjt2.execute-api.ap-south-1.amazonaws.com/time-slots',
      );
      const data = await response.json();

      if (data?.status && Array.isArray(data.data)) {
        const activeSlots = data.data.filter(slot => slot.isActive);
        setTimeSlots(activeSlots);

        if (activeSlots.length > 0) {
          setSelectedTimeSlotId(activeSlots[0].id);
        } else {
          setSelectedTimeSlotId(null);
        }
      } else {
        setTimeSlots([]);
        setSelectedTimeSlotId(null);
      }
    } catch (error) {
      Sentry.captureException(error);
      setSlotsError('Unable to load delivery time slots.');
      setTimeSlots([]);
      setSelectedTimeSlotId(null);
    } finally {
      setLoadingSlots(false);
    }
  };

  useEffect(() => {
    fetchTimeSlots();
  }, []);

  const finalTotal = total;
  const remainingAmount = Math.max(0, MIN_ORDER_VALUE - finalTotal);
  const isBelowMinimum = finalTotal < MIN_ORDER_VALUE;

  // ✅ Profile validation (safe + minimal)
  const isProfileComplete = () => {
    if (!retailerProfile) return false;

    const { storeName, contact } = retailerProfile;

    const selectedAddress = addressList[selectedAddressIndex];

    if (!storeName) return false;
    if (!contact?.mobile) return false;

    if (
      !selectedAddress?.line1 ||
      !selectedAddress?.city ||
      !selectedAddress?.pincode
    ) {
      return false;
    }

    return true; // ✅ THIS WAS MISSING
  };

  const checkServiceAvailability = async pincode => {
    try {
      const response = await fetchWithTimeout(
        `${BASE_URL}/service/check-pincode`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ pincode }),
        },
      );

      const data = await response.json();

      if (data?.success) {
        return data; // { service_available: true/false, message }
      }

      return {
        service_available: false,
        message: 'Unable to check service availability',
      };
    } catch (error) {
      Sentry.captureException(error);
      return {
        service_available: false,
        message: 'Something went wrong. Please try again.',
      };
    }
  };

  const handlePaymentMethod = async method => {
    if (placingOrder) return;
    setPlacingOrder(true);

    if (!isProfileComplete()) {
      setPlacingOrder(false);
      Alert.alert(
        'Profile Incomplete',
        'Please complete your profile and add delivery address.',
      );
      return;
    }

    const pincode = billingAddress?.pincode;

    const serviceResult = await checkServiceAvailability(pincode);

    if (!serviceResult?.service_available) {
      setPlacingOrder(false);
      logPincodeCheckFailed({ pincode });
      Alert.alert(
        'Delivery Unavailable 🚫',
        'We are not delivering to this location.',
      );
      return;
    }

    if (!selectedTimeSlot) {
      setPlacingOrder(false);
      Alert.alert(
        'Select Delivery Slot',
        'Please pick a preferred delivery time slot before placing the order.',
      );
      return;
    }

    logBeginCheckout({ method, total: finalTotal });

    try {
      const authData = await getAuthData();

      if (!authData?.token) {
        setPlacingOrder(false);
        navigation.replace('Auth');
        return;
      }

      const payload = {
        retailerId: retailerProfile?.id || retailerProfile?.retailerId,
        items: cartItems.map(({ product, quantity }) => ({
          productId: product?.id,
          productName: product?.name,
          quantity,
          unit: product?.unit || 'UNIT',
          price: product?.discountedPrice || 0,
          image: product?.image,
        })),
        payment: { mode: method },
        delivery: {
          type: 'HOME_DELIVERY',
          address: billingAddress,
          timeSlot: selectedTimeSlot
            ? {
                id: selectedTimeSlot.id,
                label: selectedTimeSlot.label,
                start: selectedTimeSlot.start,
                end: selectedTimeSlot.end,
              }
            : null,
        },
      };

      // console.log('Order Payload:', payload);
      // console.log('Order Payload JSON:', JSON.stringify(payload, null, 2));

      // ✅ STEP 1: CREATE ORDER
      const orderRes = await fetchWithTimeout(`${BASE_URL}/api/v1/order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authData.token}`,
          'X-App-Type': getAppType(),
        },
        body: JSON.stringify(payload),
      });

      let orderData = {};
      try {
        orderData = await orderRes.json();
      } catch (e) {
        throw new Error('Invalid server response');
      }

      if (!orderRes.ok) {
        throw new Error('Server error while placing order');
      }

      if (!orderData?.success) {
        throw new Error(orderData?.message || 'Order failed');
      }

      const backendOrderId = orderData.data.orderId;
      setCurrentOrderId(backendOrderId);

      // ✅ COD FLOW
      if (method === 'COD') {
        handleSuccess();
        return;
      }

      // ✅ STEP 2: CREATE RAZORPAY ORDER
      const paymentRes = await fetchWithTimeout(
        `${BASE_URL}/api/v1/payment/create-order`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authData.token}`,
          },
          body: JSON.stringify({ orderId: backendOrderId }),
        },
      );
      if (!paymentRes.ok) {
        throw new Error('Payment initialization failed');
      }

      let paymentData = {};
      try {
        paymentData = await paymentRes.json();
      } catch (e) {
        throw new Error('Invalid payment response');
      }

      if (!paymentData?.success) {
        throw new Error('Payment init failed');
      }

      const { order_id, amount, currency, key } = paymentData.data;

      // ✅ STEP 3: OPEN RAZORPAY
      const options = {
        description: 'Order Payment',
        currency,
        key,
        amount: amount * 100,
        order_id,
        name: ShopName,
        prefill: {
          contact: retailerProfile?.contact?.mobile,
          email: retailerProfile?.contact?.email || '',
        },
        notes: {
          orderId: backendOrderId,
        },
        theme: { color: '#3399cc' },
      };

      RazorpayCheckout.open(options)
        .then(async data => {
          if (
            !data?.razorpay_payment_id ||
            !data?.razorpay_order_id ||
            !data?.razorpay_signature
          ) {
            throw new Error('Invalid payment response');
          }

          await verifyPayment({
            backendOrderId,
            ...data,
          });
        })
        .catch(error => {
          setPlacingOrder(false);
          if (error?.code === 0) {
            logPaymentCancelled({ method: 'RAZORPAY' });

            Alert.alert(
              'Payment Cancelled',
              'Your payment was cancelled. Your cart is saved — you can try again anytime.',
            );
            return;
          }

          logPaymentFailed({
            method: 'RAZORPAY',
            reason: error?.description || error?.message,
          });
          Alert.alert('Payment Failed', 'Would you like to retry?', [
            {
              text: 'Retry',
              onPress: () => retryPayment(currentOrderId),
            },
            { text: 'Cancel', style: 'cancel' },
          ]);
        });
    } catch (error) {
      Sentry.captureException(error);
      setPlacingOrder(false);
      Alert.alert('Error', error.message);
    }
  };

  const verifyPayment = async ({
    backendOrderId,
    razorpay_payment_id,
    razorpay_order_id,
    razorpay_signature,
  }) => {
    try {
      const authData = await getAuthData();

      const res = await fetchWithTimeout(`${BASE_URL}/api/v1/payment/verify`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${authData.token}`,
        },
        body: JSON.stringify({
          orderId: backendOrderId,
          razorpay_order_id,
          razorpay_payment_id,
          razorpay_signature,
        }),
      });

      if (!res.ok) {
        throw new Error('Payment verification failed');
      }

      let data = {};
      try {
        data = await res.json();
      } catch (e) {
        throw new Error('Invalid verification response');
      }

      if (data?.success) {
        handleSuccess();
      } else {
        throw new Error('Verification failed');
      }
    } catch (error) {
      Sentry.captureException(error);
      setPlacingOrder(false);

      Alert.alert(
        'Payment Verification Failed',
        'If amount deducted, retry verification.',
        [
          {
            text: 'Retry',
            onPress: () =>
              verifyPayment({
                backendOrderId,
                razorpay_payment_id,
                razorpay_order_id,
                razorpay_signature,
              }),
          },
          { text: 'OK' },
        ],
      );
    }
  };

  const handleSuccess = () => {
    logPurchase({ orderId: currentOrderId, total: finalTotal });
    dispatch(clearCart());

    setModalVisible(false);
    setOrderConfirmationVisible(false);
    setOrderPlaced(true);
    setPlacingOrder(false);
  };

  const retryPayment = async orderId => {
    if (!orderId) return;

    setPlacingOrder(true);

    try {
      const authData = await getAuthData();

      const paymentRes = await fetchWithTimeout(
        `${BASE_URL}/api/v1/payment/create-order`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${authData.token}`,
          },
          body: JSON.stringify({ orderId }),
        },
      );

      let paymentData = {};
      try {
        paymentData = await paymentRes.json();
      } catch {
        throw new Error('Invalid payment response');
      }

      if (!paymentData?.success || !paymentData?.data) {
        throw new Error('Payment retry failed');
      }

      const { order_id, amount, currency, key } = paymentData.data;

      RazorpayCheckout.open({
        key,
        amount: amount * 100,
        currency,
        order_id,
        name: ShopName,
        description: 'Retry Payment',
        prefill: {
          contact: retailerProfile?.contact?.mobile,
          email: retailerProfile?.contact?.email || '',
        },
        theme: { color: '#3399cc' },
      })

        .then(data =>
          verifyPayment({
            backendOrderId: orderId,
            ...data,
          }),
        )
        .catch(() => setPlacingOrder(false));
    } catch (e) {
      Sentry.captureException(e);
      setPlacingOrder(false);
      Alert.alert('Retry Failed', 'Please try again later');
    }
  };

  return {
    cartItems,
    total,
    finalTotal,
    DELIVERY_TIME,
    billingAddress,
    addressList,
    selectedAddressIndex,
    setSelectedAddressIndex,
    ShopName,
    expandedSections,
    toggleSection,
    showAllAddresses,
    setShowAllAddresses,
    modalVisible,
    setModalVisible,
    selectedPaymentMethod,
    setSelectedPaymentMethod,
    orderConfirmationVisible,
    setOrderConfirmationVisible,
    orderPlaced,
    setOrderPlaced,
    navigation,
    dispatch,
    handlePaymentMethod,
    placingOrder,
    isBelowMinimum,
    remainingAmount,
    timeSlots,
    selectedTimeSlotId,
    setSelectedTimeSlotId,
    slotDropdownVisible,
    setSlotDropdownVisible,
    loadingSlots,
    slotsError,
    selectedTimeSlot,
    currentOrderId,
  };
};
