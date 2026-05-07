import { Image, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import React from 'react';
import tobaccoBanner from '../../assets/images/masterg lit.png';
import { spacing } from '../../theme/spacing';

const PanCornerBanner = () => {
  return (
    <TouchableOpacity
      style={styles.bannerContainer}
      activeOpacity={0.9}
      onPress={() => Linking.openURL('https://masterg.ai/')}
    >
      <Image
        source={tobaccoBanner}
        style={styles.bannerImage}
        resizeMode="cover"
      />
    </TouchableOpacity>
  );
};

export default PanCornerBanner;

const styles = StyleSheet.create({
  bannerContainer: {
    paddingHorizontal: spacing.lg,
    marginTop: spacing.lg,
  },

  bannerImage: {
    width: '100%',
    height: 160,
    borderRadius: 12,
  },
});
