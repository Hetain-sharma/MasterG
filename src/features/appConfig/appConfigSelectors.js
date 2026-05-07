// src/features/appConfig/appConfigSelectors.js

import { createSelector } from '@reduxjs/toolkit';

// ✅ base selector
const selectAppConfigState = state => state.appConfig.config;

// ✅ simple selectors
export const selectAppConfig = selectAppConfigState;

export const selectMinOrderAmount = state =>
  state.appConfig.config?.minOrderAmount || 0;

export const selectDeliveryCharge = state =>
  state.appConfig.config?.deliveryCharge || 0;

export const selectFreeDeliveryAbove = state =>
  state.appConfig.config?.freeDeliveryAbove || 0;

// ✅ memoized selector (fix for warning)
export const selectDeliveryTimeConfig = createSelector(
  [selectAppConfigState],
  config => ({
    start: config?.deliveryStartTime,
    end: config?.deliveryEndTime,
  }),
);
