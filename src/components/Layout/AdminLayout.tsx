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
import { PaymentProvider } from '../../context/PaymentContext';
import { AuthProvider, useAuth } from '../../context/AuthContext';
import { LoginScreen } from '../Auth/LoginScreen';
import { TokenPayloadInspectorModal } from '../Auth/TokenPayloadInspectorModal';
import { canAccessTab, getDefaultTabForRole } from '../../utils/rbac';
import { Loader2 } from 'lucide-react';
import { Outlet, useNavigate } from 'react-router-dom';

export const AdminRouteLayout: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<NavigationTab>(() => {
    return user?.role ? getDefaultTabForRole(user.role) : 'restaurants';
  });
  const [isMobileOpen, setIsMobileOpen] = useState<boolean>(false);
  const [isInspectorOpen, setIsInspectorOpen] = useState<boolean>(false);
  const navigate = useNavigate();

  // Auto-redirect to default role tab if activeTab is not permitted for current role
  useEffect(() => {
    if (user?.role) {
      if (!canAccessTab(activeTab, user.role)) {
        const defaultTab = getDefaultTabForRole(user.role);
        setActiveTab(defaultTab);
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
          onOpenInspector={() => setIsInspectorOpen(true)}
        />

        <main className="flex-1">
          <MainContentPlaceholder
            activeTab={activeTab}
            onNavigateTab={(tab) => setActiveTab(tab)}
            onOpenInspector={() => setIsInspectorOpen(true)}
          />
        </main>
      </div>

      {/* Token Payload & Security Inspector Modal */}
      <TokenPayloadInspectorModal
        isOpen={isInspectorOpen}
        onClose={() => setIsInspectorOpen(false)}
      />
    </div>
  );
};


export const CustomerRouteLayout: React.FC = () => {
  const navigate = useNavigate();

  return <CustomerLayout onSwitchToAdmin={() => navigate('/admin')} />;
};

const DataProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <AuthProvider>
      <RestaurantProvider>
        <ReservationProvider>
          <MenuProvider>
            <OrderProvider>
              <CustomerProvider>
                <StaffProvider>
                  <PaymentProvider>{children}</PaymentProvider>
                </StaffProvider>
              </CustomerProvider>
            </OrderProvider>
          </MenuProvider>
        </ReservationProvider>
      </RestaurantProvider>
    </AuthProvider>
  );
};

const CustomerDataProviders: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <AuthProvider>
      <RestaurantProvider>
        <MenuProvider>
          <OrderProvider>
            <CustomerProvider>{children}</CustomerProvider>
          </OrderProvider>
        </MenuProvider>
      </RestaurantProvider>
    </AuthProvider>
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

  return <Outlet />;
};

export const AdminLayout: React.FC = () => {
  return (
    <DataProviders>
      <ProtectedAdminLayoutInner />
    </DataProviders>
  );
};

export const CustomerPublicLayout: React.FC = () => {
  return (
    <CustomerDataProviders>
      <CustomerRouteLayout />
    </CustomerDataProviders>
  );
};
