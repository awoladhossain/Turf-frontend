import { configureStore, combineReducers } from '@reduxjs/toolkit';
import {
  persistStore,
  persistReducer,
  FLUSH,
  REHYDRATE,
  PAUSE,
  PERSIST,
  PURGE,
  REGISTER,
} from 'redux-persist';

import createWebStorage from 'redux-persist/lib/storage/createWebStorage';

import authReducer from './slices/authSlice';
import bookingReducer from './slices/bookingSlice';
import uiReducer from './slices/uiSlice';

const createNoopStorage = () => {
  return {
    getItem() {
      return Promise.resolve(null);
    },
    setItem(_key: string, value: unknown) {
      return Promise.resolve(value);
    },
    removeItem() {
      return Promise.resolve();
    },
  };
};

function stripPersistedTokens(raw: string) {
  try {
    const root = JSON.parse(raw) as { auth?: string };
    if (typeof root.auth !== 'string') return raw;
    const auth = JSON.parse(root.auth) as {
      accessToken?: string | null;
      refreshToken?: string | null;
    };
    auth.accessToken = null;
    auth.refreshToken = null;
    root.auth = JSON.stringify(auth);
    return JSON.stringify(root);
  } catch {
    return raw;
  }
}

const webStorage = typeof window !== 'undefined' ? createWebStorage('local') : createNoopStorage();

const storage = {
  getItem(key: string) {
    return Promise.resolve(webStorage.getItem(key)).then((value) =>
      typeof value === 'string' ? stripPersistedTokens(value) : value
    );
  },
  setItem(key: string, value: string) {
    return webStorage.setItem(key, stripPersistedTokens(value));
  },
  removeItem(key: string) {
    return webStorage.removeItem(key);
  },
};

const persistConfig = {
  key: 'turfbook',
  version: 1,
  storage,
  whitelist: ['auth'],
};

const rootReducer = combineReducers({
  auth: authReducer,
  booking: bookingReducer,
  ui: uiReducer,
});

const persistedReducer = persistReducer(persistConfig, rootReducer);

export const store = configureStore({
  reducer: persistedReducer,
  middleware: (getDefaultMiddleware) =>
    getDefaultMiddleware({
      serializableCheck: {
        ignoredActions: [FLUSH, REHYDRATE, PAUSE, PERSIST, PURGE, REGISTER],
      },
    }),
});

export const persistor = persistStore(store);

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;
