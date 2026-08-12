import React, { createContext, useContext, useState, useEffect } from 'react';
import type { Customer, LoyaltyPoint, LoyaltyTransaction } from '../types/customer';
import {
  initialCustomers,
  initialLoyaltyPoints,
  initialLoyaltyTransactions,
} from '../mock/initialCustomerData';

interface CustomerContextType {
  customers: Customer[];
  loyaltyPoints: LoyaltyPoint[];
  transactions: LoyaltyTransaction[];
  addCustomer: (data: Omit<Customer, 'id'>, initialPoints?: number) => Customer;
  updateCustomer: (id: number, data: Partial<Customer>) => void;
  deleteCustomer: (id: number) => void;
  adjustLoyaltyPoints: (customerId: number, pointsDelta: number, reason: string) => void;
  getLoyaltyPoints: (customerId: number) => number;
  getTransactions: (customerId: number) => LoyaltyTransaction[];
  resetToDefaultData: () => void;
}

const CUSTOMERS_STORAGE_KEY = 'restaurant_customers_data_v1';
const LOYALTY_POINTS_STORAGE_KEY = 'restaurant_loyalty_points_v1';
const TRANSACTIONS_STORAGE_KEY = 'restaurant_loyalty_transactions_v1';

const CustomerContext = createContext<CustomerContextType | undefined>(undefined);

export const CustomerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [customers, setCustomers] = useState<Customer[]>(() => {
    const saved = localStorage.getItem(CUSTOMERS_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved customers', e);
      }
    }
    return initialCustomers;
  });

  const [loyaltyPoints, setLoyaltyPoints] = useState<LoyaltyPoint[]>(() => {
    const saved = localStorage.getItem(LOYALTY_POINTS_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved loyalty points', e);
      }
    }
    return initialLoyaltyPoints;
  });

  const [transactions, setTransactions] = useState<LoyaltyTransaction[]>(() => {
    const saved = localStorage.getItem(TRANSACTIONS_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved loyalty transactions', e);
      }
    }
    return initialLoyaltyTransactions;
  });

  // Save to LocalStorage
  useEffect(() => {
    localStorage.setItem(CUSTOMERS_STORAGE_KEY, JSON.stringify(customers));
  }, [customers]);

  useEffect(() => {
    localStorage.setItem(LOYALTY_POINTS_STORAGE_KEY, JSON.stringify(loyaltyPoints));
  }, [loyaltyPoints]);

  useEffect(() => {
    localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(transactions));
  }, [transactions]);

  // Add new customer
  const addCustomer = (data: Omit<Customer, 'id'>, initialPoints = 0): Customer => {
    const newId = customers.length > 0 ? Math.max(...customers.map((c) => c.id)) + 1 : 1;
    const nowIso = new Date().toISOString();

    const newCustomer: Customer = {
      ...data,
      id: newId,
      status: data.status || 'ACTIVE',
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    setCustomers((prev) => [newCustomer, ...prev]);

    // Create LoyaltyPoint record
    const pointId = loyaltyPoints.length > 0 ? Math.max(...loyaltyPoints.map((p) => p.id)) + 1 : 101;
    const newLoyaltyPoint: LoyaltyPoint = {
      id: pointId,
      customerId: newId,
      point: Math.max(0, initialPoints),
      updatedAt: nowIso,
    };

    setLoyaltyPoints((prev) => [...prev, newLoyaltyPoint]);

    if (initialPoints > 0) {
      const txId = transactions.length > 0 ? Math.max(...transactions.map((t) => t.id)) + 1 : 1001;
      const newTx: LoyaltyTransaction = {
        id: txId,
        customerId: newId,
        pointsDelta: initialPoints,
        reason: 'Điểm thưởng khởi tạo tài khoản khách hàng mới',
        createdAt: nowIso,
      };
      setTransactions((prev) => [newTx, ...prev]);
    }

    return newCustomer;
  };

  // Update existing customer
  const updateCustomer = (id: number, data: Partial<Customer>) => {
    const nowIso = new Date().toISOString();
    setCustomers((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...data, updatedAt: nowIso } : c))
    );
  };

  // Delete customer
  const deleteCustomer = (id: number) => {
    setCustomers((prev) => prev.filter((c) => c.id !== id));
    setLoyaltyPoints((prev) => prev.filter((lp) => lp.customerId !== id));
    setTransactions((prev) => prev.filter((t) => t.customerId !== id));
  };

  // Adjust points
  const adjustLoyaltyPoints = (customerId: number, pointsDelta: number, reason: string) => {
    const nowIso = new Date().toISOString();

    setLoyaltyPoints((prev) => {
      const existing = prev.find((lp) => lp.customerId === customerId);
      if (existing) {
        const updatedPoint = Math.max(0, existing.point + pointsDelta);
        return prev.map((lp) =>
          lp.customerId === customerId ? { ...lp, point: updatedPoint, updatedAt: nowIso } : lp
        );
      } else {
        const newPointId = prev.length > 0 ? Math.max(...prev.map((p) => p.id)) + 1 : 101;
        return [
          ...prev,
          {
            id: newPointId,
            customerId,
            point: Math.max(0, pointsDelta),
            updatedAt: nowIso,
          },
        ];
      }
    });

    // Add transaction record
    const txId = transactions.length > 0 ? Math.max(...transactions.map((t) => t.id)) + 1 : 1001;
    const newTx: LoyaltyTransaction = {
      id: txId,
      customerId,
      pointsDelta,
      reason: reason || 'Điều chỉnh điểm tích lũy',
      createdAt: nowIso,
    };

    setTransactions((prev) => [newTx, ...prev]);
  };

  // Get current loyalty points of a customer
  const getLoyaltyPoints = (customerId: number): number => {
    const record = loyaltyPoints.find((lp) => lp.customerId === customerId);
    return record ? record.point : 0;
  };

  // Get transaction history of a customer
  const getTransactions = (customerId: number): LoyaltyTransaction[] => {
    return transactions
      .filter((t) => t.customerId === customerId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  };

  const resetToDefaultData = () => {
    setCustomers(initialCustomers);
    setLoyaltyPoints(initialLoyaltyPoints);
    setTransactions(initialLoyaltyTransactions);
    localStorage.removeItem(CUSTOMERS_STORAGE_KEY);
    localStorage.removeItem(LOYALTY_POINTS_STORAGE_KEY);
    localStorage.removeItem(TRANSACTIONS_STORAGE_KEY);
  };

  return (
    <CustomerContext.Provider
      value={{
        customers,
        loyaltyPoints,
        transactions,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        adjustLoyaltyPoints,
        getLoyaltyPoints,
        getTransactions,
        resetToDefaultData,
      }}
    >
      {children}
    </CustomerContext.Provider>
  );
};

export const useCustomer = () => {
  const context = useContext(CustomerContext);
  if (!context) {
    throw new Error('useCustomer must be used within a CustomerProvider');
  }
  return context;
};
