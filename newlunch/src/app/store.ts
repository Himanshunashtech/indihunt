import { configureStore } from '@reduxjs/toolkit'
import themeReducer from '@/features/theme/themeSlice'
import productsReducer from '@/features/products/productsSlice'

export const store = configureStore({
  reducer: {
    theme: themeReducer,
    products: productsReducer,
  },
  devTools: import.meta.env.DEV,
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
