import analytics from '@react-native-firebase/analytics';

const DEBUG = false; // TODO: revert to __DEV__ before release

// ─── Master event registry ────────────────────────────────────────────────────
// All tracked event names in one place. Add new events here first.

export const EVENTS = {
  // Auth
  LOGIN:                      'login',
  LOGIN_FAILED:               'login_failed',
  LOGOUT:                     'logout',
  SIGN_UP:                    'sign_up',
  SIGN_UP_FAILED:             'sign_up_failed',
  OTP_REQUESTED:              'otp_requested',

  // Onboarding
  CONSENT_GIVEN:              'consent_given',
  LANGUAGE_SELECTED:          'language_selected',
  LOCATION_SET:               'location_set',
  LOCATION_PERMISSION_GRANTED:'location_permission_granted',
  LOCATION_PERMISSION_DENIED: 'location_permission_denied',
  REGISTRATION_COMPLETE:      'registration_complete',
  PROFILE_PHOTO_UPLOADED:     'profile_photo_uploaded',

  // Discovery
  VIEW_HOME:                  'view_home',
  VIEW_CATEGORY:              'view_category',
  VIEW_DEALS:                 'view_deals',
  VIEW_DEAL_PRODUCT:          'view_deal_product',
  VIEW_ITEM:                  'view_item',
  SEARCH:                     'search',
  FILTER_APPLIED:             'filter_applied',

  // Cart
  ADD_TO_CART:                'add_to_cart',
  REMOVE_FROM_CART:           'remove_from_cart',
  VIEW_CART:                  'view_cart',
  PLACE_ORDER_TAPPED:         'place_order_tapped',
  BEGIN_CHECKOUT:             'begin_checkout',
  PINCODE_CHECK_FAILED:       'pincode_check_failed',

  // Orders
  PURCHASE:                   'purchase',
  PAYMENT_FAILED:             'payment_failed',
  PAYMENT_CANCELLED:          'payment_cancelled',
  ORDER_CANCELLED:            'order_cancelled',
  ORDER_VIEWED:               'order_viewed',
  ORDER_DELIVERED:            'order_delivered',
  REORDER:                    'reorder',

  // Voice
  VOICE_ORDER_STARTED:        'voice_order_started',
  VOICE_ORDER_COMPLETED:      'voice_order_completed',
  VOICE_ORDER_FAILED:         'voice_order_failed',

  // Notifications
  NOTIFICATION_TAPPED:        'notification_tapped',

  // Profile
  PROFILE_UPDATED:            'profile_updated',
  ADDRESS_ADDED:              'address_added',

  // App
  FORCE_UPDATE_SHOWN:         'force_update_shown',
  VIEW_INSIGHTS:              'view_insights',
};

// ─── Private helper ───────────────────────────────────────────────────────────

const track = async (fn, eventName, params) => {
  if (DEBUG) {
    console.log('[Analytics]', eventName, params || '');
    return;
  }
  try {
    await fn(analytics());
  } catch (e) {}
};

// ─── Auth ─────────────────────────────────────────────────────────────────────

export const logLogin = ({ retailerId }) =>
  track(
    async a => { await a.logLogin({ method: 'OTP' }); await a.setUserId(retailerId); },
    EVENTS.LOGIN, { retailerId },
  );

export const logLoginFailed = ({ reason }) =>
  track(
    a => a.logEvent(EVENTS.LOGIN_FAILED, { reason: reason || 'unknown' }),
    EVENTS.LOGIN_FAILED, { reason },
  );

export const logLogout = () =>
  track(
    async a => { await a.logEvent(EVENTS.LOGOUT); await a.setUserId(null); },
    EVENTS.LOGOUT,
  );

export const logSignUp = ({ retailerId }) =>
  track(
    async a => { await a.logSignUpEvent({ method: 'mobile' }); await a.setUserId(retailerId); },
    EVENTS.SIGN_UP, { retailerId },
  );

export const logSignUpFailed = ({ reason }) =>
  track(
    a => a.logEvent(EVENTS.SIGN_UP_FAILED, { reason: reason || 'unknown' }),
    EVENTS.SIGN_UP_FAILED, { reason },
  );

export const logOtpRequested = ({ mobile }) =>
  track(
    a => a.logEvent(EVENTS.OTP_REQUESTED, { mobile }),
    EVENTS.OTP_REQUESTED, { mobile },
  );

// ─── Onboarding ──────────────────────────────────────────────────────────────

export const logConsentGiven = () =>
  track(
    a => a.logEvent(EVENTS.CONSENT_GIVEN),
    EVENTS.CONSENT_GIVEN,
  );

export const logLanguageSelected = ({ language }) =>
  track(
    a => a.logEvent(EVENTS.LANGUAGE_SELECTED, { language }),
    EVENTS.LANGUAGE_SELECTED, { language },
  );

export const logLocationSet = ({ pincode, method }) =>
  track(
    a => a.logEvent(EVENTS.LOCATION_SET, { pincode, method }),
    EVENTS.LOCATION_SET, { pincode, method },
  );

export const logLocationPermissionGranted = () =>
  track(
    a => a.logEvent(EVENTS.LOCATION_PERMISSION_GRANTED),
    EVENTS.LOCATION_PERMISSION_GRANTED,
  );

export const logLocationPermissionDenied = () =>
  track(
    a => a.logEvent(EVENTS.LOCATION_PERMISSION_DENIED),
    EVENTS.LOCATION_PERMISSION_DENIED,
  );

export const logRegistrationComplete = ({ retailerId }) =>
  track(
    a => a.logEvent(EVENTS.REGISTRATION_COMPLETE, { retailer_id: retailerId }),
    EVENTS.REGISTRATION_COMPLETE, { retailerId },
  );

export const logProfilePhotoUploaded = () =>
  track(
    a => a.logEvent(EVENTS.PROFILE_PHOTO_UPLOADED),
    EVENTS.PROFILE_PHOTO_UPLOADED,
  );

// ─── Discovery ───────────────────────────────────────────────────────────────

export const logViewHome = () =>
  track(
    a => a.logEvent(EVENTS.VIEW_HOME),
    EVENTS.VIEW_HOME,
  );

export const logViewCategory = ({ categoryName }) =>
  track(
    a => a.logEvent(EVENTS.VIEW_CATEGORY, { category_name: categoryName }),
    EVENTS.VIEW_CATEGORY, { categoryName },
  );

export const logViewDeals = () =>
  track(
    a => a.logEvent(EVENTS.VIEW_DEALS),
    EVENTS.VIEW_DEALS,
  );

export const logViewDealProduct = ({ productId, productName }) =>
  track(
    a => a.logEvent(EVENTS.VIEW_DEAL_PRODUCT, { item_id: productId, item_name: productName }),
    EVENTS.VIEW_DEAL_PRODUCT, { productId, productName },
  );

export const logViewItem = ({ productId, productName, price }) =>
  track(
    a => a.logViewItem({ items: [{ item_id: productId, item_name: productName, price, currency: 'INR' }] }),
    EVENTS.VIEW_ITEM, { productId, productName, price },
  );

export const logSearch = ({ query, resultCount }) =>
  track(
    a => a.logSearch({ search_term: query, number_of_results: resultCount }),
    EVENTS.SEARCH, { query, resultCount },
  );

export const logFilterApplied = ({ filterType, filterValue }) =>
  track(
    a => a.logEvent(EVENTS.FILTER_APPLIED, { filter_type: filterType, filter_value: filterValue }),
    EVENTS.FILTER_APPLIED, { filterType, filterValue },
  );

// ─── Cart ─────────────────────────────────────────────────────────────────────

export const logAddToCart = ({ productId, productName, price }) =>
  track(
    a => a.logEvent(EVENTS.ADD_TO_CART, { item_id: productId, item_name: productName, value: price, currency: 'INR' }),
    EVENTS.ADD_TO_CART, { productId, productName, price },
  );

export const logRemoveFromCart = ({ productId, productName }) =>
  track(
    a => a.logEvent(EVENTS.REMOVE_FROM_CART, { item_id: productId, item_name: productName }),
    EVENTS.REMOVE_FROM_CART, { productId, productName },
  );

export const logViewCart = ({ total, itemCount }) =>
  track(
    a => a.logEvent(EVENTS.VIEW_CART, { value: total, item_count: itemCount, currency: 'INR' }),
    EVENTS.VIEW_CART, { total, itemCount },
  );

export const logInitiateCheckout = ({ total, itemCount }) =>
  track(
    a => a.logEvent(EVENTS.PLACE_ORDER_TAPPED, { value: total, item_count: itemCount, currency: 'INR' }),
    EVENTS.PLACE_ORDER_TAPPED, { total, itemCount },
  );

export const logBeginCheckout = ({ method, total }) =>
  track(
    a => a.logEvent(EVENTS.BEGIN_CHECKOUT, { payment_method: method, value: total, currency: 'INR' }),
    EVENTS.BEGIN_CHECKOUT, { method, total },
  );

export const logPincodeCheckFailed = ({ pincode }) =>
  track(
    a => a.logEvent(EVENTS.PINCODE_CHECK_FAILED, { pincode }),
    EVENTS.PINCODE_CHECK_FAILED, { pincode },
  );

// ─── Orders ──────────────────────────────────────────────────────────────────

export const logPurchase = ({ orderId, total }) =>
  track(
    a => a.logEvent(EVENTS.PURCHASE, { transaction_id: orderId, value: total, currency: 'INR' }),
    EVENTS.PURCHASE, { orderId, total },
  );

export const logPaymentFailed = ({ method, reason }) =>
  track(
    a => a.logEvent(EVENTS.PAYMENT_FAILED, { payment_method: method, reason: reason || 'unknown' }),
    EVENTS.PAYMENT_FAILED, { method, reason },
  );

export const logPaymentCancelled = ({ method }) =>
  track(
    a => a.logEvent(EVENTS.PAYMENT_CANCELLED, { payment_method: method }),
    EVENTS.PAYMENT_CANCELLED, { method },
  );

export const logOrderCancelled = ({ orderId }) =>
  track(
    a => a.logEvent(EVENTS.ORDER_CANCELLED, { order_id: orderId }),
    EVENTS.ORDER_CANCELLED, { orderId },
  );

export const logOrderViewed = ({ orderId, status }) =>
  track(
    a => a.logEvent(EVENTS.ORDER_VIEWED, { order_id: orderId, status }),
    EVENTS.ORDER_VIEWED, { orderId, status },
  );

export const logOrderDelivered = ({ orderId, total }) =>
  track(
    a => a.logEvent(EVENTS.ORDER_DELIVERED, { order_id: orderId, value: total, currency: 'INR' }),
    EVENTS.ORDER_DELIVERED, { orderId, total },
  );

export const logReorder = ({ orderId }) =>
  track(
    a => a.logEvent(EVENTS.REORDER, { order_id: orderId }),
    EVENTS.REORDER, { orderId },
  );

// ─── Voice ───────────────────────────────────────────────────────────────────

export const logVoiceOrderStarted = () =>
  track(
    a => a.logEvent(EVENTS.VOICE_ORDER_STARTED),
    EVENTS.VOICE_ORDER_STARTED,
  );

export const logVoiceOrderCompleted = ({ itemCount }) =>
  track(
    a => a.logEvent(EVENTS.VOICE_ORDER_COMPLETED, { item_count: itemCount }),
    EVENTS.VOICE_ORDER_COMPLETED, { itemCount },
  );

export const logVoiceOrderFailed = ({ reason }) =>
  track(
    a => a.logEvent(EVENTS.VOICE_ORDER_FAILED, { reason: reason || 'unknown' }),
    EVENTS.VOICE_ORDER_FAILED, { reason },
  );

// ─── Notifications ───────────────────────────────────────────────────────────

export const logNotificationTapped = ({ type }) =>
  track(
    a => a.logEvent(EVENTS.NOTIFICATION_TAPPED, { type: type || 'unknown' }),
    EVENTS.NOTIFICATION_TAPPED, { type },
  );

// ─── Profile ─────────────────────────────────────────────────────────────────

export const logProfileUpdated = () =>
  track(
    a => a.logEvent(EVENTS.PROFILE_UPDATED),
    EVENTS.PROFILE_UPDATED,
  );

export const logAddressAdded = () =>
  track(
    a => a.logEvent(EVENTS.ADDRESS_ADDED),
    EVENTS.ADDRESS_ADDED,
  );

// ─── App ─────────────────────────────────────────────────────────────────────

export const logForceUpdateShown = ({ currentVersion, requiredVersion }) =>
  track(
    a => a.logEvent(EVENTS.FORCE_UPDATE_SHOWN, { current_version: currentVersion, required_version: requiredVersion }),
    EVENTS.FORCE_UPDATE_SHOWN, { currentVersion, requiredVersion },
  );

export const logViewInsights = () =>
  track(
    a => a.logEvent(EVENTS.VIEW_INSIGHTS),
    EVENTS.VIEW_INSIGHTS,
  );
