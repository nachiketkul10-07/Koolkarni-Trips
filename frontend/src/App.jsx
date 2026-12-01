import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AiAssistant from './components/AiAssistant';
import CustomCursor from './components/CustomCursor';
import HomePage from './pages/HomePage';
import TransportPage from './pages/TransportPage';
import HotelsPage from './pages/HotelsPage';
import CheckoutPage from './pages/CheckoutPage';
import PaymentPage from './pages/PaymentPage';
import MobilePayPage from './pages/MobilePayPage';
import TicketViewPage from './pages/TicketViewPage';
import BookingsPage from './pages/BookingsPage';
import LoginPage from './pages/LoginPage';
import SignupPage from './pages/SignupPage';
import AdminPage from './pages/AdminPage';
import OperatorPage from './pages/OperatorPage';
import DataSourcesPage from './pages/DataSourcesPage';

export default function App() {
  return (
    <AppProvider>
      <BrowserRouter>
        <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
          <Navbar />
          <main style={{ flex: 1 }}>
            <Routes>
              <Route path="/" element={<HomePage />} />
              <Route path="/transport" element={<TransportPage />} />
              <Route path="/hotels" element={<HotelsPage />} />
              <Route path="/checkout" element={<CheckoutPage />} />
              <Route path="/payment" element={<PaymentPage />} />
              <Route path="/mobile-pay" element={<MobilePayPage />} />
              <Route path="/booking-view" element={<TicketViewPage />} />
              <Route path="/bookings" element={<BookingsPage />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/signup" element={<SignupPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/operator" element={<OperatorPage />} />
              <Route path="/data-sources" element={<DataSourcesPage />} />

              {/* Legacy .html path compatibility */}
              <Route path="/index.html" element={<Navigate to="/" replace />} />
              <Route path="/transport.html" element={<Navigate to="/transport" replace />} />
              <Route path="/hotels.html" element={<Navigate to="/hotels" replace />} />
              <Route path="/checkout.html" element={<Navigate to="/checkout" replace />} />
              <Route path="/payment.html" element={<Navigate to="/payment" replace />} />
              <Route path="/booking-view.html" element={<Navigate to="/booking-view" replace />} />
              <Route path="/bookings.html" element={<Navigate to="/bookings" replace />} />
              <Route path="/login.html" element={<Navigate to="/login" replace />} />
              <Route path="/signup.html" element={<Navigate to="/signup" replace />} />
              <Route path="/admin.html" element={<Navigate to="/admin" replace />} />
              <Route path="/operator.html" element={<Navigate to="/operator" replace />} />
              <Route path="/data-sources.html" element={<Navigate to="/data-sources" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
          <Footer />
          <AiAssistant />
          <CustomCursor />
        </div>
      </BrowserRouter>
    </AppProvider>
  );
}
