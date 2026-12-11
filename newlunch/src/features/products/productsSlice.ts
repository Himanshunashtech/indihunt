import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import type { ProductItem } from '@/components/home/types'

const LOCAL_STORAGE_KEY = 'indihunt_today_products'

const loadSavedProducts = (): ProductItem[] => {
  try {
    const saved = localStorage.getItem(LOCAL_STORAGE_KEY)
    if (saved) {
      const parsed = JSON.parse(saved)
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed
      }
    }
  } catch (e) {
    console.error('Error loading saved products from localStorage:', e)
  }
  return []
}

interface ProductsState {
  todayProducts: ProductItem[]
  yesterdayProducts: ProductItem[]
  lastWeekProducts: ProductItem[]
  lastMonthProducts: ProductItem[]
  isLoading: boolean
}

const initialState: ProductsState = {
  todayProducts: loadSavedProducts(),
  yesterdayProducts: [],
  lastWeekProducts: [],
  lastMonthProducts: [],
  isLoading: true,
}

export const productsSlice = createSlice({
  name: 'products',
  initialState,
  reducers: {
    setLiveProducts: (
      state,
      action: PayloadAction<{
        today: ProductItem[]
        yesterday: ProductItem[]
        lastWeek: ProductItem[]
        lastMonth: ProductItem[]
      }>
    ) => {
      state.todayProducts = action.payload.today
      state.yesterdayProducts = action.payload.yesterday
      state.lastWeekProducts = action.payload.lastWeek
      state.lastMonthProducts = action.payload.lastMonth
      state.isLoading = false
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(action.payload.today))
      } catch (e) {
        console.error('Error saving today products to localStorage:', e)
      }
    },
    setLoading: (state, action: PayloadAction<boolean>) => {
      state.isLoading = action.payload
    },
    addTodayProduct: (state, action: PayloadAction<ProductItem>) => {
      const updated = [
        action.payload,
        ...state.todayProducts.map((p, idx) => ({
          ...p,
          rank: idx + 2,
        })),
      ]
      state.todayProducts = updated
      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updated))
      } catch (e) {
        console.error('Error saving today products to localStorage:', e)
      }
    },
    toggleUpvote: (
      state,
      action: PayloadAction<{ id: string; count?: number; hasUpvoted?: boolean }>
    ) => {
      const { id, count, hasUpvoted } = action.payload
      const updater = (item: ProductItem) => {
        if (item.id === id) {
          const nextUpvoted = hasUpvoted !== undefined ? hasUpvoted : !item.isUpvoted
          const nextCount =
            count !== undefined
              ? count
              : item.upvotesCount + (nextUpvoted ? 1 : -1)
          return {
            ...item,
            isUpvoted: nextUpvoted,
            upvotesCount: Math.max(0, nextCount),
          }
        }
        return item
      }

      state.todayProducts = state.todayProducts.map(updater)
      state.yesterdayProducts = state.yesterdayProducts.map(updater)
      state.lastWeekProducts = state.lastWeekProducts.map(updater)
      state.lastMonthProducts = state.lastMonthProducts.map(updater)

      try {
        localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(state.todayProducts))
      } catch (e) {
        console.error('Error saving upvotes to localStorage:', e)
      }
    },
  },
})

export const { setLiveProducts, setLoading, addTodayProduct, toggleUpvote } = productsSlice.actions
export default productsSlice.reducer
