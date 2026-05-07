import { useNavigation } from '@react-navigation/native';
import React, { useEffect, useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  ScrollView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  StatusBar,
  Platform,
  ToastAndroid,
  KeyboardAvoidingView,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { BASE_URL } from '../../api/apiClient';

import Header from '../../components/common/Header';
import RetailerInput from '../../components/common/RetailerInput';
import GetLocationButton from '../../components/common/GetLocationButton';
import UploadImageBtn from '../../components/common/UploadImageButton';
import { useDispatch } from 'react-redux';
import { loadRetailerProfile } from '../../features/profile/retailerSlice';
import RNFS from 'react-native-fs';
import ImageResizer from 'react-native-image-resizer';
import GoBackHeader from '../../components/common/GoBackHeader';
import { getAuthData } from '../../utils/secureStore';
import { colors } from '../../theme/colors';
import { logProfileUpdated } from '../../utils/analytics';
import * as Sentry from '@sentry/react-native';

/* =====================
   HELPERS
===================== */

const showToast = message => {
  if (Platform.OS === 'android') {
    ToastAndroid.show(message, ToastAndroid.SHORT);
  } else {
    Alert.alert('', message);
  }
};

// ✅ Accept +91 or 10 digit
const normalizeIndianMobile = mobile => {
  const cleaned = mobile.replace(/\s+/g, '');

  if (cleaned.startsWith('+91')) {
    return cleaned.replace('+91', '');
  }

  return cleaned;
};

const isValidIndianMobile = mobile => {
  const normalized = normalizeIndianMobile(mobile);
  return /^[6-9]\d{9}$/.test(normalized);
};

const validateForm = (formData, shopImage) => {
  const isValidEmail = email => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);

  const {
    name,
    mobile,
    alternate_mobile,
    email,
    shop_name,
    address,
    city,
    state,
    pincode,
    lat,
    lng,
  } = formData;

  if (!name.trim()) return 'Please enter retailer name';

  if (!mobile.trim()) return 'Please enter mobile number';
  if (!isValidIndianMobile(mobile))
    return 'Please enter valid Indian mobile number';

  if (!shop_name.trim()) return 'Please enter shop name';
  if (!address.trim()) return 'Please enter address';
  if (!city.trim()) return 'Please enter city';
  if (!state.trim()) return 'Please enter state';

  // ✅ NEW LOCATION LOGIC
  const hasCoordinates = lat && lng;
  const hasManualAddress =
    address.trim() && city.trim() && state.trim() && pincode.trim();

  if (!hasCoordinates && !hasManualAddress) {
    return 'Please auto fetch location or fill address manually';
  }

  if (!shopImage) return 'Please upload shop image';

  if (alternate_mobile && !isValidIndianMobile(alternate_mobile))
    return 'Please enter valid alternate mobile number';

  if (email && !isValidEmail(email)) return 'Please enter valid email address';

  return null;
};

/* =====================
   SCREEN
===================== */

const EditProfileScreen = () => {
  const navigation = useNavigation();
  const dispatch = useDispatch();

  const [initialLoading, setInitialLoading] = useState(true);
  const [loading, setLoading] = useState(false);
  const [shopImage, setShopImage] = useState(null);
  const [retailerImage, setRetailerImage] = useState(null);
  const [panImage, setPanImage] = useState(null);
  const [aadharFrontImage, setAadharFrontImage] = useState(null);
  const [aadharBackImage, setAadharBackImage] = useState(null);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [panLocked, setPanLocked] = useState(false);
  const [aadharLocked, setAadharLocked] = useState(false);

  const [addresses, setAddresses] = useState([]);
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [formData, setFormData] = useState({
    name: '',
    mobile: '',
    alternate_mobile: '',
    email: '',
    shop_name: '',
    address: '',
    area: '',
    city: '',
    state: '',
    pincode: '',
    lat: '',
    lng: '',
  });

  useEffect(() => {
    fetchRetailerDetails();
  }, []);

  /* =====================
     IMAGE UPLOAD
  ====================== */

  const uploadImage = async image => {
    try {
      // 🔥 Resize first (VERY IMPORTANT)
      const resized = await ImageResizer.createResizedImage(
        image.uri,
        800, // max width
        800, // max height
        'JPEG',
        70, // quality %
      );

      const filePath =
        Platform.OS === 'ios'
          ? resized.uri.replace('file://', '')
          : resized.uri;

      const base64 = await RNFS.readFile(filePath, 'base64');

      const payload = {
        fileContent: base64,
        fileName: `photo_${Date.now()}.jpg`,
        fileType: 'image/jpeg',
        userId: 'admin',
      };

      const response = await fetch(`${BASE_URL}/utils/upload`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const json = await response.json();

      if (!response.ok || !json.success) {
        throw new Error(json.message || 'Upload failed');
      }

      return json.data.publicUrl; // ✅ correct
    } catch (err) {
      console.log('UPLOAD ERROR:', err);
      throw err;
    }
  };

  /* =====================
     SUBMIT
  ====================== */

  const handleSubmit = async () => {
    const error = validateForm(formData, shopImage);

    if (error) {
      showToast(error);
      return;
    }

    try {
      setLoading(true);

      const authData = await getAuthData();

      if (!authData?.retailerId || !authData?.token) {
        showToast('Please login again');
        return;
      }

      const { retailerId, token } = authData;

      setUploadingImage(true);

      let shopImageUrl = shopImage?.uri || null;
      let retailerImageUrl = retailerImage?.uri || null;
      let panUrl = panImage?.uri || null;
      let aadharFrontUrl = aadharFrontImage?.uri || null;
      let aadharBackUrl = aadharBackImage?.uri || null;

      try {
        const uploads = await Promise.all([
          shopImage?.uri && !shopImage.uri.startsWith('http')
            ? uploadImage(shopImage)
            : null,

          retailerImage?.uri && !retailerImage.uri.startsWith('http')
            ? uploadImage(retailerImage)
            : null,

          panImage?.uri && !panImage.uri.startsWith('http')
            ? uploadImage(panImage)
            : null,

          aadharFrontImage?.uri && !aadharFrontImage.uri.startsWith('http')
            ? uploadImage(aadharFrontImage)
            : null,

          aadharBackImage?.uri && !aadharBackImage.uri.startsWith('http')
            ? uploadImage(aadharBackImage)
            : null,
        ]);

        if (uploads[0]) shopImageUrl = uploads[0];
        if (uploads[1]) retailerImageUrl = uploads[1];
        if (uploads[2]) panUrl = uploads[2];
        if (uploads[3]) aadharFrontUrl = uploads[3];
        if (uploads[4]) aadharBackUrl = uploads[4];
      } finally {
        setUploadingImage(false);
      }

      const aadharPayload = [];
      if (aadharFrontUrl) aadharPayload.push(aadharFrontUrl);
      if (aadharBackUrl) aadharPayload.push(aadharBackUrl);

      const payload = {
        storeName: formData.shop_name,
        ownerName: formData.name,
        contact: {
          mobile: normalizeIndianMobile(formData.mobile),
          alternateMobile: formData.alternate_mobile
            ? normalizeIndianMobile(formData.alternate_mobile)
            : null,
          email: formData.email || null,
        },
        address: updateAddressList(),

        shop_image: shopImageUrl,
        retailer_image: retailerImageUrl || null,
        pancard: panUrl || null,
        aadhar_card: aadharPayload,
        status: 'ACTIVE',
      };
      console.log(payload);

      const response = await fetch(`${BASE_URL}/retailers/${retailerId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`, // 🔥 IMPORTANT
        },
        body: JSON.stringify(payload),
      });

      const json = await response.json();

      if (response.ok) {
        logProfileUpdated();
        showToast('Profile updated successfully ✅');

        await dispatch(loadRetailerProfile()).unwrap();

        navigation.reset({
          index: 0,
          routes: [{ name: 'App' }],
        });
      } else {
        showToast(json?.message || 'Failed to update profile');
      }
    } catch (err) {
      Sentry.captureException(err);
      showToast(err.message || 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  /* =====================
     FETCH PROFILE
  ====================== */

  const fetchRetailerDetails = async () => {
    try {
      const authData = await getAuthData();
      if (!authData?.retailerId || !authData?.token) return;

      const { retailerId, token } = authData;

      if (!retailerId) return;

      const response = await fetch(`${BASE_URL}/retailers/${retailerId}`, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const json = await response.json();
      console.log(json);

      if (json?.success && json?.data) {
        const data = json.data;

        const addressList = data.address || [];

        setAddresses(addressList);

        const addr = addressList[0] || {};

        setFormData({
          name: data.ownerName || '',
          mobile: data.contact?.mobile || '',
          alternate_mobile: data.contact?.alternateMobile || '',
          email: data.contact?.email || '',
          shop_name: data.storeName || '',

          address: addr.line1 || '',
          area: addr.area || '',
          city: addr.city || '',
          state: addr.state || '',
          pincode: addr.pincode || '',
          lat: addr.latitude ? addr.latitude.toString() : '',
          lng: addr.longitude ? addr.longitude.toString() : '',
        });

        if (data.shop_image) {
          setShopImage({ uri: data.shop_image });
        }

        if (data.retailer_image) {
          setRetailerImage({ uri: data.retailer_image });
        }

        if (data.pancard) {
          setPanImage({ uri: data.pancard });
          setPanLocked(true); // 🔒 lock PAN editing
        }

        if (data.aadhar_card) {
          const card = data.aadhar_card;
          const existingAadhar = Array.isArray(card)
            ? card.filter(v => v && v.toString().trim())
            : typeof card === 'string' && card.trim()
            ? [card]
            : [];

          if (existingAadhar.length > 0) {
            if (Array.isArray(card)) {
              if (card[0]) setAadharFrontImage({ uri: card[0] });
              if (card[1]) setAadharBackImage({ uri: card[1] });
            } else if (typeof card === 'string') {
              setAadharFrontImage({ uri: card });
            }

            setAadharLocked(true); // 🔒 lock Aadhar editing
          }
        }
      }
    } catch (error) {
      Sentry.captureException(error);
      console.log(error);
    } finally {
      setInitialLoading(false);
    }
  };

  if (initialLoading) {
    return (
      <SafeAreaView style={styles.container}>
        <ActivityIndicator size="large" color="#FFF" />
      </SafeAreaView>
    );
  }

  const updateAddressList = () => {
    const newAddress = {
      line1: formData.address,
      area: formData.area,
      city: formData.city,
      state: formData.state,
      pincode: formData.pincode,
      latitude: formData.lat ? Number(formData.lat) : null,
      longitude: formData.lng ? Number(formData.lng) : null,
    };

    const updated = [...addresses];

    if (selectedIndex < updated.length) {
      updated[selectedIndex] = newAddress; // edit
    } else {
      updated.push(newAddress); // add new
    }

    return updated;
  };

  return (
    <SafeAreaView edges={['bottom']} style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor="#0B0B0B" />
      <GoBackHeader title="Edit Profile" showSearch={false} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView contentContainerStyle={styles.scroll}>
          <Text style={styles.title}>Complete Your Profile</Text>

          <RetailerInput
            label="Retailer Name"
            value={formData.name}
            onChangeText={v => setFormData({ ...formData, name: v })}
          />

          <RetailerInput
            label="Mobile"
            keyboardType="phone-pad"
            value={formData.mobile}
            editable={false}
          />

          <RetailerInput
            label="Alternate Mobile (Optional)"
            keyboardType="phone-pad"
            value={formData.alternate_mobile}
            onChangeText={v =>
              setFormData({ ...formData, alternate_mobile: v })
            }
          />

          <RetailerInput
            label="Email (Optional)"
            keyboardType="email-address"
            autoCapitalize="none"
            value={formData.email}
            onChangeText={v => setFormData({ ...formData, email: v })}
          />

          <RetailerInput
            label="Shop Name"
            value={formData.shop_name}
            onChangeText={v => setFormData({ ...formData, shop_name: v })}
          />

          <View style={{ marginBottom: 20 }}>
            {addresses.map((addr, index) => (
              <View key={index} style={styles.addressListItem}>
                <TouchableOpacity
                  style={[
                    styles.addressCard,
                    selectedIndex === index && styles.selectedCard,
                  ]}
                  onPress={() => {
                    const updated = updateAddressList(); // 🔥 SAVE current edits
                    setAddresses(updated);

                    setSelectedIndex(index);

                    const selectedAddr = updated[index] || {};

                    setFormData(prev => ({
                      ...prev,
                      address: selectedAddr.line1 || '',
                      area: selectedAddr.area || '',
                      city: selectedAddr.city || '',
                      state: selectedAddr.state || '',
                      pincode: selectedAddr.pincode || '',
                      lat: selectedAddr.latitude?.toString() || '',
                      lng: selectedAddr.longitude?.toString() || '',
                    }));
                  }}
                  activeOpacity={0.8}
                >
                  <View style={styles.addressHeaderRowEdit}>
                    {/* {selectedIndex === index && (
                      <View style={styles.defaultBadgeEdit}>
                        <Text style={styles.defaultBadgeTextEdit}>Default</Text>
                      </View>
                    )} */}
                    <Text style={styles.addressText} numberOfLines={1}>
                      {addr.line1}
                    </Text>
                  </View>
                  <Text style={[styles.addressText, styles.addressSubText]}>
                    {addr.area}, {addr.city}, {addr.state} - {addr.pincode}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={styles.removeAddressBtn}
                  onPress={() => {
                    Alert.alert(
                      'Delete Address',
                      'Do you want to remove this address?',
                      [
                        { text: 'Cancel', style: 'cancel' },
                        {
                          text: 'Remove',
                          style: 'destructive',
                          onPress: () => {
                            const nextAddresses = addresses.filter(
                              (_, i) => i !== index,
                            );
                            setAddresses(nextAddresses);

                            if (selectedIndex >= nextAddresses.length) {
                              setSelectedIndex(
                                Math.max(nextAddresses.length - 1, 0),
                              );
                            }
                          },
                        },
                      ],
                    );
                  }}
                >
                  <Text style={styles.removeAddressText}>Remove</Text>
                </TouchableOpacity>
              </View>
            ))}

            {/* ➕ Add Location Button */}
            <TouchableOpacity
              style={styles.addAddressBtn}
              onPress={() => {
                setSelectedIndex(addresses.length);

                setFormData({
                  ...formData,
                  address: '',
                  area: '',
                  city: '',
                  state: '',
                  pincode: '',
                  lat: '',
                  lng: '',
                });
              }}
            >
              <Text style={{ color: '#fff' }}>+ Add New Location</Text>
            </TouchableOpacity>
          </View>

          <RetailerInput
            label="Address"
            value={formData.address}
            onChangeText={v => setFormData({ ...formData, address: v })}
          />

          <RetailerInput
            label="Pincode"
            keyboardType="number-pad"
            value={formData.pincode}
            onChangeText={v => setFormData({ ...formData, pincode: v })}
          />

          <RetailerInput
            label="Area"
            value={formData.area}
            onChangeText={v => setFormData({ ...formData, area: v })}
          />

          <RetailerInput
            label="City"
            value={formData.city}
            onChangeText={v => setFormData({ ...formData, city: v })}
          />

          <RetailerInput
            label="State"
            value={formData.state}
            onChangeText={v => setFormData({ ...formData, state: v })}
          />

          <GetLocationButton
            onLocationFetched={loc =>
              setFormData({
                ...formData,
                lat: loc.lat || '',
                lng: loc.lng || '',
                address: loc.address || '',
                area: loc.area || '',
                pincode: loc.pincode || '',
                city: loc.city || '',
                state: loc.state || '',
              })
            }
          />

          <UploadImageBtn
            label="Shop Image"
            image={shopImage}
            onChange={setShopImage}
            required
          />

          <UploadImageBtn
            label="Retailer Image"
            image={retailerImage}
            onChange={setRetailerImage}
          />

          <UploadImageBtn
            label="PAN Card"
            image={panImage}
            onChange={panLocked ? null : setPanImage}
            disabled={panLocked}
          />
          {panLocked && (
            <Text style={styles.lockedText}>
              PAN cannot be changed once uploaded
            </Text>
          )}

          <UploadImageBtn
            label="Aadhaar Front Image"
            image={aadharFrontImage}
            onChange={aadharLocked ? null : setAadharFrontImage}
            disabled={aadharLocked}
          />

          {aadharFrontImage && !aadharLocked && (
            <Text style={styles.infoText}>
              Upload Aadhaar Back Image (Optional if you uploaded e-Aadhaar)
            </Text>
          )}

          <UploadImageBtn
            label="Aadhaar Back Image (Optional)"
            image={aadharBackImage}
            onChange={aadharLocked ? null : setAadharBackImage}
            disabled={aadharLocked}
          />

          {aadharLocked && (
            <Text style={styles.lockedText}>
              Aadhaar cannot be changed once uploaded
            </Text>
          )}

          {uploadingImage && (
            <ActivityIndicator
              size="small"
              color="#FFF"
              style={{ marginTop: 10 }}
            />
          )}

          <TouchableOpacity
            onPress={handleSubmit}
            disabled={loading}
            activeOpacity={0.8}
          >
            <LinearGradient
              colors={['#8303F0', '#0780FD']}
              style={styles.submitButton}
            >
              {loading ? (
                <ActivityIndicator color="#FFF" />
              ) : (
                <Text style={styles.submitText}>Update Profile</Text>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};

export default EditProfileScreen;

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#0B0B0B' },
  scroll: { padding: 24 },
  title: {
    color: '#FFF',
    fontSize: 26,
    textAlign: 'center',
    marginVertical: 30,
  },
  submitButton: {
    height: 56,
    borderRadius: 28,
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 30,
  },
  submitText: {
    color: '#FFF',
    fontSize: 18,
    fontWeight: '600',
  },
  lockedText: {
    color: '#aaa',
    marginVertical: 10,
    textAlign: 'center',
  },
  infoText: {
    color: '#c9c9c9',
    fontSize: 12,
    marginTop: 8,
    marginBottom: 4,
    textAlign: 'center',
  },
  addressListItem: {
    marginBottom: 10,
  },
  addressCard: {
    padding: 12,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#2a2a2a',
    backgroundColor: '#111111',
    marginBottom: 4,
  },

  selectedCard: {
    borderColor: colors.primary,
    backgroundColor: '#12243d',
  },

  addressText: {
    color: '#fff',
    fontSize: 14,
    marginBottom: 2,
    fontWeight: '600',
  },

  addressSubText: {
    color: '#ced4da',
    fontSize: 12,
    marginTop: 2,
  },

  addressHeaderRowEdit: {
    // flexDirection: 'row',
    // justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 4,
  },
  defaultBadgeEdit: {
    backgroundColor: colors.primary,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 100,
    left: 140,
  },
  defaultBadgeTextEdit: {
    color: colors.white,
    fontSize: 10,
    fontWeight: '700',
  },
  removeAddressBtn: {
    marginTop: 4,
    alignSelf: 'center',
    backgroundColor: '#D9534F',
    paddingVertical: 7,
    paddingHorizontal: 16,
    borderRadius: 8,
  },
  removeAddressText: {
    color: '#fff',
    fontWeight: '700',
    fontSize: 12,
  },
  addAddressBtn: {
    padding: 12,
    borderRadius: 10,
    backgroundColor: colors.primary,
    alignItems: 'center',
    marginTop: 6,
    borderColor: '#fff',
    borderWidth: 1,
  },
});
