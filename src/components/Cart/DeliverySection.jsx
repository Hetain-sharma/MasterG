import React from 'react';
import { View, Text, TouchableOpacity } from 'react-native';
import MaterialDesignIcons from 'react-native-vector-icons/MaterialCommunityIcons';
import ExpandableSection from './ExpandableSection';
import styles from '../../screens/Cart/styles';
import { colors } from '../../theme/colors';

const DeliverySection = ({
  DELIVERY_TIME,
  expandedSections,
  toggleSection,
  timeSlots,
  selectedTimeSlotId,
  setSelectedTimeSlotId,
  loadingSlots,
  slotsError,
}) => {
  return (
    <ExpandableSection
      title="Estimated Delivery"
      section="delivery"
      expandedSections={expandedSections}
      toggleSection={toggleSection}
      icon={
        <MaterialDesignIcons
          name="truck-delivery"
          size={20}
          color={colors.primary}
        />
      }
    >
      <View style={{ marginBottom: 12 }}>
        {loadingSlots ? (
          <Text style={styles.deliveryTime}>Loading time slots...</Text>
        ) : slotsError ? (
          <Text style={[styles.deliveryTime, { color: colors.error || 'red' }]}>
            {slotsError}
          </Text>
        ) : timeSlots.length === 0 ? (
          <Text style={styles.deliveryTime}>
            No active delivery time slots available.
          </Text>
        ) : (
          <View style={styles.slotListContainer}>
            {timeSlots.map(slot => {
              const isSelected = slot.id === selectedTimeSlotId;
              return (
                <TouchableOpacity
                  key={slot.id}
                  style={[
                    styles.slotItem,
                    isSelected && styles.slotItemSelected,
                  ]}
                  onPress={() => setSelectedTimeSlotId(slot.id)}
                >
                  <Text
                    style={[
                      styles.slotLabel,
                      isSelected && styles.slotLabelSelected,
                    ]}
                  >
                    {slot.label}
                  </Text>
                  <Text
                    style={[
                      styles.slotTime,
                      isSelected && styles.slotTimeSelected,
                    ]}
                  >
                    {slot.start} - {slot.end}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>
        )}
      </View>

      <Text style={styles.deliveryTime}>{DELIVERY_TIME}</Text>
    </ExpandableSection>
  );
};

export default DeliverySection;
