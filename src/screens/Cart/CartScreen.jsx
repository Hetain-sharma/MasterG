import React, { useEffect } from 'react';
import { ActivityIndicator, Alert, ScrollView, Text, View } from 'react-native';
import Header from '../../components/common/Header';

import { useCartScreen } from './useCartScreen';
import styles from './styles';

import EmptyCart from '../../components/Cart/EmptyCart';
import CartList from '../../components/Cart/CartList';
import BillingSection from '../../components/Cart/BillingSection';
import DeliverySection from '../../components/Cart/DeliverySection';
import SummarySection from '../../components/Cart/SummarySection';
import PlaceOrderButton from '../../components/Cart/PlaceOrderButton';
import PaymentModal from '../../components/Cart/PaymentModal';
import OrderConfirmationModal from '../../components/Cart/OrderConfirmationModal';
import OrderSuccessModal from '../../components/Cart/OrderSuccessModal';
import OrderProcessingLoader from '../../components/common/OrderProcessingLoader';
import MinimumOrderBanner from '../../components/Cart/MinimumOrderBanner';
import { SafeAreaView } from 'react-native-safe-area-context';
import { logViewCart, logInitiateCheckout } from '../../utils/analytics';

const CartScreen = () => {
  const {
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
    currentOrderId,
    navigation,
    dispatch,
    handlePaymentMethod,
    placingOrder,
    isBelowMinimum,
    remainingAmount,
    timeSlots,
    selectedTimeSlot,
    selectedTimeSlotId,
    slotDropdownVisible,
    setSlotDropdownVisible,
    setSelectedTimeSlotId,
    loadingSlots,
    slotsError,
  } = useCartScreen();

  useEffect(() => {
    if (cartItems.length > 0) {
      logViewCart({ total, itemCount: cartItems.length });
    }
  }, []);

  return (
    <SafeAreaView style={styles.container}>
      <Header />

      {placingOrder ? (
        <OrderProcessingLoader />
      ) : cartItems.length === 0 ? (
        <EmptyCart navigation={navigation} />
      ) : (
        <ScrollView style={styles.scrollView}>
          {isBelowMinimum && (
            <MinimumOrderBanner remainingAmount={remainingAmount} />
          )}

          <CartList cartItems={cartItems} dispatch={dispatch} />

          <BillingSection
            addressList={addressList}
            selectedAddressIndex={selectedAddressIndex}
            setSelectedAddressIndex={setSelectedAddressIndex}
            billingAddress={billingAddress}
            ShopName={ShopName}
            expandedSections={expandedSections}
            toggleSection={toggleSection}
            showAllAddresses={showAllAddresses}
            setShowAllAddresses={setShowAllAddresses}
            onAddAddress={() => navigation.navigate('Register')}
            onManageAddress={() => navigation.navigate('EditProfile')}
          />

          <DeliverySection
            DELIVERY_TIME={DELIVERY_TIME}
            expandedSections={expandedSections}
            toggleSection={toggleSection}
            timeSlots={timeSlots}
            selectedTimeSlotId={selectedTimeSlotId}
            setSelectedTimeSlotId={setSelectedTimeSlotId}
            loadingSlots={loadingSlots}
            slotsError={slotsError}
          />

          {/* <SummarySection
            total={total}
            SHIPPING_CHARGE={SHIPPING_CHARGE}
            taxAmount={taxAmount}
            finalTotal={finalTotal}
            expandedSections={expandedSections}
            toggleSection={toggleSection}
          /> */}

          <PlaceOrderButton
            finalTotal={finalTotal}
            disabled={isBelowMinimum || placingOrder}
            onPress={() => {
              logInitiateCheckout({
                total: finalTotal,
                itemCount: cartItems.length,
              });
              setModalVisible(true);
            }}
          />
        </ScrollView>
      )}

      <PaymentModal
        visible={modalVisible}
        onClose={() => setModalVisible(false)}
        finalTotal={finalTotal}
        setSelectedPaymentMethod={setSelectedPaymentMethod}
        setOrderConfirmationVisible={setOrderConfirmationVisible}
      />

      <OrderConfirmationModal
        visible={orderConfirmationVisible}
        onClose={() => setOrderConfirmationVisible(false)}
        cartItems={cartItems}
        finalTotal={finalTotal}
        DELIVERY_TIME={DELIVERY_TIME}
        selectedTimeSlot={selectedTimeSlot}
        onConfirm={() => {
          if (!selectedPaymentMethod) {
            Alert.alert('Select Payment Method');
            return;
          }

          setOrderConfirmationVisible(false);
          handlePaymentMethod(selectedPaymentMethod);
        }}
      />

      <OrderSuccessModal
        visible={orderPlaced}
        DELIVERY_TIME={DELIVERY_TIME}
        selectedTimeSlot={selectedTimeSlot}
        orderId={currentOrderId}
        onClose={() => setOrderPlaced(false)}
      />
    </SafeAreaView>
  );
};

export default CartScreen;
