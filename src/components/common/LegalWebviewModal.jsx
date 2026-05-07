import React from 'react';
import { StyleSheet, View, TouchableOpacity, Text } from 'react-native';
import Modal from 'react-native-modal';
import { WebView } from 'react-native-webview';
import { colors } from '../../theme/colors';

export default function LegalWebviewModal({ visible, url, title, onClose }) {
  return (
    <Modal
      isVisible={visible}
      onBackdropPress={onClose}
      onBackButtonPress={onClose}
      style={styles.modal}
      useNativeDriver={true}
      swipeDirection="down"
      onSwipeComplete={onClose}
    >
      <View style={styles.container}>
        {/* Drag handle */}
        <View style={styles.dragHandle} />

        {/* Title bar */}
        <View style={styles.header}>
          <View style={styles.headerSide} />
          <Text style={styles.headerTitle} numberOfLines={1}>
            {title || ''}
          </Text>
          <TouchableOpacity style={styles.headerSide} onPress={onClose}>
            <Text style={styles.doneBtn}>Close</Text>
          </TouchableOpacity>
        </View>

        <WebView
          source={{ uri: url }}
          style={styles.webview}
          nestedScrollEnabled={true}
          scrollEnabled={true}
        />
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  modal: {
    margin: 0,
    justifyContent: 'flex-end',
  },
  container: {
    height: '92%',
    backgroundColor: '#1C1C1E',
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    overflow: 'hidden',
  },
  dragHandle: {
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: '#FFFFFF',
    alignSelf: 'center',
    marginTop: 10,
    marginBottom: 4,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  headerSide: {
    width: 60,
    alignItems: 'flex-end',
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: 16,
    fontWeight: '600',
    color: colors.textPrimary,
  },
  doneBtn: {
    fontSize: 16,
    fontWeight: '600',
    color: colors.primary,
  },
  webview: {
    flex: 1,
  },
});
