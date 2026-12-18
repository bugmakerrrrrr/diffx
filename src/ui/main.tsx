import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { preloadHighlighter } from '@pierre/diffs'
import { App } from './App'
import './styles/global.css'

const queryClient = new QueryClient()

// Without a ready theme the diff cards initially have zero height, so the
// virtualizer treats every file as visible and highlights the whole review.
await preloadHighlighter({ themes: ['github-dark', 'github-light'], langs: [], preferredHighlighter: 'shiki-wasm' })

createRoot(document.getElementById('root')!).render(
  <QueryClientProvider client={queryClient}>
    <App />
  </QueryClientProvider>,
)
