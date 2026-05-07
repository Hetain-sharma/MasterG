// src/features/appConfig/appConfigSlice.js

import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';

const CONFIG_URL =
  'https://uqlzs7e7wj.execute-api.ap-south-1.amazonaws.com/app-config';

// ✅ Fetch API
export const fetchAppConfig = createAsyncThunk(
  'appConfig/fetchAppConfig',
  async (_, { rejectWithValue }) => {
    try {
      const res = await fetch(CONFIG_URL);
      const json = await res.json();

      if (!json?.status) {
        return rejectWithValue('Invalid config response');
      }

      return json.data;
    } catch (err) {
      return rejectWithValue(err.message);
    }
  },
);

const appConfigSlice = createSlice({
  name: 'appConfig',
  initialState: {
    loading: false,
    config: null,
    error: null,
  },
  reducers: {},
  extraReducers: builder => {
    builder
      .addCase(fetchAppConfig.pending, state => {
        state.loading = true;
      })
      .addCase(fetchAppConfig.fulfilled, (state, action) => {
        state.loading = false;
        state.config = action.payload;
      })
      .addCase(fetchAppConfig.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      });
  },
});

export default appConfigSlice.reducer;
