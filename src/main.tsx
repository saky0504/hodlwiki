import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import App from './App.tsx'
import '../styles/globals.css'

// TanStack Query 설정 - NFT 메타데이터는 거의 변하지 않으므로 무한 캐싱
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: Infinity, // 한 번 가져온 데이터는 새로고침 전까지 재요청하지 않음
      gcTime: 1000 * 60 * 60 * 24, // 24시간 동안 메모리에 보관
      retry: 2, // 실패 시 2번 재시도
      refetchOnWindowFocus: false, // 윈도우 포커스 시 재요청 안 함
    },
  },
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <App />
    </QueryClientProvider>
  </StrictMode>,
)

