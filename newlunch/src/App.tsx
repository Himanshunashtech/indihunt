import { Provider } from 'react-redux'
import { store } from '@/app/store'
import { QueryProvider } from '@/providers/QueryProvider'
import { AppRouter } from '@/router/AppRouter'

export function App() {
  return (
    <Provider store={store}>
      <QueryProvider>
        <AppRouter />
      </QueryProvider>
    </Provider>
  )
}

export default App
