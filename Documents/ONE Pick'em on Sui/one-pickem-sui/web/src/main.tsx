import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import { SuiWalletProvider } from './providers/SuiWalletProvider'
import '@mysten/dapp-kit/dist/index.css'
import './index.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <SuiWalletProvider>
      <App />
    </SuiWalletProvider>
  </React.StrictMode>,
)

