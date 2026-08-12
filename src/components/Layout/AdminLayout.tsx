import React, { useState, useEffect } from 'react';
import { Sidebar } from '../Sidebar/Sidebar';
import { Header } from '../Header/Header';
import { MainContentPlaceholder } from '../MainContentPlaceholder';
import { CustomerLayout } from '../CustomerLayout/CustomerLayout';
import type { NavigationTab } from '../../types/navigation';
import { RestaurantProvider } from '../../context/RestaurantContext';
import { MenuProvider } from '../../context/MenuContext';
import { OrderProvider } from '../../context/OrderContext';
import { ReservationProvider } from '../../context/ReservationContext';
import { CustomerProvider } from '../../context/CustomerContext';
import { StaffProvider } from '../../context/StaffContext';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import { LoginScreen } from '../Auth/LoginScreen';
import { getAllowedTabsForRole } from '../../config/navigationConfig';
import { Loader2 } from 'lucide-react';
import { Outlet, useNavigate } from 'react-router-dom';

export const AdminRouteLayout: React.FC = () => {
  const [activeTab, setActiveTab] = useState<NavigationTab>('overview');
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  // Auto-redirect to first allowed tab if activeTab is not allowed for current role
  useEffect(() => {
    if (user?.role) {
      const allowed = getAllowedTabsForRole(user.role);
      if (allowed.length > 0 && !allowed.includes(activeTab)) {
        setActiveTab(allowed[0]);
      }
    }
  }, [user?.role, activeTab]);

  return (
    <div className="min-h-screen bg-[#F7F4F2] flex text-[#2E2825] font-sans antialiased">
      {/* Sidebar Component */}
      <Sidebar
        activeTab={activeTab}
        onSelectTab={(tab) => setActiveTab(tab)}
        isMobileOpen={isMobileOpen}
        onCloseMobile={() => setIsMobileOpen(false)}
      />

      {/* Right Column: Header + Main View Area */}
      <div className="flex-1 flex flex-col min-w-0 min-h-screen">
        <Header
          activeTab={activeTab}
          onOpenMobileMenu={() => setIsMobileOpen(true)}
          onSwitchToCustomer={() => navigate('/customer')}
        />

        <main className="flex-1">
          <MainContentPlaceholder
            activeTab={activeTab}
            onNavigateTab={(tab) => setActiveTab(tab)}
          />
        </main>
      </div>
    </div>
  );
};

export const CustomerRouteLayout: React.FC = () => {
  const navigate = useNavigate();

  return <CustomerLayout onSwitchToAdmin={() => navigate('/admin')} />;
};

const DataProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <RestaurantProvider>
      <ReservationProvider>
        <MenuProvider>
          <OrderProvider>
            <CustomerProvider>
              <StaffProvider>{children}</StaffProvider>
            </CustomerProvider>
          </OrderProvider>
        </MenuProvider>
      </ReservationProvider>
    </RestaurantProvider>
  );
};

const ProtectedAdminLayoutInner: React.FC = () => {
  const { isAuthenticated, isLoading, user } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#2F2926] flex flex-col items-center justify-center text-white p-4">
        <Loader2 className="w-10 h-10 text-[#C9B8AD] animate-spin mb-4" />
        <p className="text-sm font-semibold text-[#D7CCC4]">
          Đang kết nối máy chủ RestaurantOS...
        </p>
      </div>
    );
  }

  if (!isAuthenticated || !user) {
    return <LoginScreen />;
  }

  return <DataProviders><Outlet /></DataProviders>;
};

export const AdminLayout: React.FC = () => {
  return (
    <AuthProvider>
      <ProtectedAdminLayoutInner />
    </AuthProvider>
  );
};

export const CustomerPublicLayout: React.FC = () => {
  return (
    <DataProviders>
      <CustomerRouteLayout />
    </DataProviders>
  );
};
