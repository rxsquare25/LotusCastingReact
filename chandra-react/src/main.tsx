import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import '@fortawesome/fontawesome-free/css/all.css';
import './assets/css/main.css';
import App from './App';
import { ToastProvider } from './context/ToastContext';
import { MobileMenuProvider } from './context/MobileMenuContext';

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <ToastProvider>
        <MobileMenuProvider>
          <App />
        </MobileMenuProvider>
      </ToastProvider>
    </BrowserRouter>
  </React.StrictMode>
);
