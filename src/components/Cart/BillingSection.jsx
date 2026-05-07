import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import MaterialDesignIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import ExpandableSection from './ExpandableSection';
import styles from '../../screens/Cart/styles';
import { colors } from '../../theme/colors';

const BillingSection = ({
  addressList = [],
  selectedAddressIndex,
  setSelectedAddressIndex,
  ShopName,
  expandedSections,
  toggleSection,
  showAllAddresses,
  setShowAllAddresses,
  onAddAddress,
  onManageAddress,
}) => {
  const hasAddress = addressList.length > 0;
  const selectedAddress =
    addressList[selectedAddressIndex] || addressList[0] || null;

  const visibleAddresses = showAllAddresses
    ? addressList
    : selectedAddress
    ? [selectedAddress]
    : [];

  return (
    <ExpandableSection
      title="Billing Address"
      section="billing"
      expandedSections={expandedSections}
      toggleSection={toggleSection}
      icon={
        <MaterialDesignIcons
          name="map-marker"
          size={20}
          color={colors.primary}
        />
      }
    >
      <View style={styles.billingDetails}>
        {!hasAddress ? (
          <>
            <Text style={styles.billingText}>
              Please complete your profile or add an address.
            </Text>
            <TouchableOpacity
              style={styles.addAddressButton}
              onPress={onAddAddress}
            >
              <Text style={styles.addAddressText}>Add Address</Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            {visibleAddresses.map((addr, index) => {
              const actualIndex = showAllAddresses
                ? index
                : selectedAddressIndex || 0;
              const isSelected = actualIndex === selectedAddressIndex;

              return (
                <TouchableOpacity
                  key={`${addr.line1 || 'addr'}-${actualIndex}`}
                  onPress={() => setSelectedAddressIndex(actualIndex)}
                  style={[
                    styles.addressCard,
                    isSelected && styles.selectedCard,
                  ]}
                >
                  {ShopName ? (
                    <View style={styles.addressHeaderRow}>
                      {ShopName ? (
                        <Text style={styles.billingAddress}>{ShopName}</Text>
                      ) : null}
                      {isSelected && (
                        <View style={styles.activeBadge}>
                          <Text style={styles.activeBadgeText}>Default</Text>
                        </View>
                      )}
                    </View>
                  ) : null}

                  <Text style={styles.billingAddress}>{addr.line1}</Text>
                  <Text style={styles.billingAddress}>{addr.area}</Text>
                  <Text style={styles.billingAddress}>
                    {addr.city}, {addr.state}
                  </Text>
                  <Text style={styles.billingZip}>{addr.pincode}</Text>
                </TouchableOpacity>
              );
            })}

            {addressList.length > 1 ? (
              <TouchableOpacity
                style={styles.showOtherBtn}
                onPress={() => setShowAllAddresses(prev => !prev)}
              >
                <Text style={styles.showOtherText}>
                  {showAllAddresses
                    ? 'Hide other addresses'
                    : 'Show other addresses'}
                </Text>
              </TouchableOpacity>
            ) : null}

            <TouchableOpacity
              style={styles.addAddressButton}
              onPress={onManageAddress}
            >
              <Text style={styles.addAddressText}>Add / Manage Addresses</Text>
            </TouchableOpacity>
          </>
        )}
      </View>
    </ExpandableSection>
  );
};

export default BillingSection;
