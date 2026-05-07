import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import { fetchRetailerProfileApi } from '../../screens/services/Profile/profileService';

//
// ✅ Async Thunk
//
export const loadRetailerProfile = createAsyncThunk(
  'retailer/loadProfile',
  async (_, { rejectWithValue }) => {
    try {
      const data = await fetchRetailerProfileApi();
      return data;
    } catch (error) {
      return rejectWithValue(error.message);
    }
  },
);

//
// ✅ Initial State (KEEP YOUR STRUCTURE)
//
const initialState = {
  profile: {
    id: null,
    retailerId: null,
    ownerName: '',
    storeName: '',
    status: 'PENDING',

    storeImage: '',

    contact: {
      mobile: '',
      alternateMobile: '',
      email: '',
    },

    address: [],

    documents: {
      panNumber: '',
      gstNumber: '',
      panImage: '',
      gstImage: '',
    },

    createdAt: null,
    updatedAt: null,
  },
  loading: false,
  error: null,
};

//
// ✅ Slice
//
const retailerSlice = createSlice({
  name: 'retailer',
  initialState,
  reducers: {
    setRetailerProfile: (state, action) => {
      const payload = action.payload || {};

      const { address, contact, documents, ...rest } = payload;

      state.profile = {
        ...state.profile,
        ...rest,

        contact: {
          ...state.profile.contact,
          ...(contact || {}),
        },

        // 🔥 FULL address list stored
        address: address || state.profile.address,

        documents: {
          ...state.profile.documents,
          ...(documents || {}),
        },
      };
    },

    clearRetailerProfile: state => {
      state.profile = initialState.profile;
      state.loading = false;
      state.error = null;
    },
  },

  //
  // ✅ Add Async Handling Here
  //
  extraReducers: builder => {
    builder
      .addCase(loadRetailerProfile.pending, state => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loadRetailerProfile.fulfilled, (state, action) => {
        state.loading = false;

        const payload = action.payload || {};

        const { address, contact, documents, ...rest } = payload;

        state.profile = {
          ...state.profile,
          ...rest,

          contact: {
            ...state.profile.contact,
            ...(contact || {}),
          },

          // ✅ store full array from API
          address: address || state.profile.address,

          documents: {
            ...state.profile.documents,
            ...(documents || {}),
          },
        };
      })

      .addCase(loadRetailerProfile.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export const { setRetailerProfile, clearRetailerProfile } =
  retailerSlice.actions;

export default retailerSlice.reducer;
