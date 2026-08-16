import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type {
  Customer,
  CustomerEntity,
  CustomerCreateRequest,
  CustomerUpdateRequest,
  LoyaltyPoint,
  LoyaltyTransaction,
} from '../types/customer';
import {
  getAllCustomersApi,
  getCustomerByIdApi,
  createCustomerApi,
  updateCustomerApi,
  deleteCustomerApi,
  blockCustomerApi,
  unblockCustomerApi,
} from '../services/customerApi';

interface CustomerContextType {
  customers: Customer[];
  isLoading: boolean;
  error: string | null;
  loyaltyPoints: LoyaltyPoint[];
  transactions: LoyaltyTransaction[];
  fetchCustomers: () => Promise<void>;
  getCustomerById: (id: number) => Promise<Customer | null>;
  addCustomer: (data: CustomerCreateRequest, initialPoints?: number) => Promise<Customer>;
  updateCustomer: (id: number, data: CustomerUpdateRequest & Partial<Customer>) => Promise<Customer>;
  deleteCustomer: (id: number) => Promise<void>;
  reactivateCustomer: (id: number) => Promise<Customer>;
  blockCustomer: (id: number) => Promise<Customer>;
  unblockCustomer: (id: number) => Promise<Customer>;
  adjustLoyaltyPoints: (customerId: number, pointsDelta: number, reason: string) => void;
  getLoyaltyPoints: (customerId: number) => number;
  getTransactions: (customerId: number) => LoyaltyTransaction[];
  refreshCustomers: () => Promise<void>;
}

const LOYALTY_POINTS_STORAGE_KEY = 'restaurant_loyalty_points_v1';
const TRANSACTIONS_STORAGE_KEY = 'restaurant_loyalty_transactions_v1';

const CustomerContext = createContext<CustomerContextType | undefined>(undefined);

export const CustomerProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Preserve local UI storage for Loyalty points and transactions (feature missing in backend API)
  const [loyaltyPoints, setLoyaltyPoints] = useState<LoyaltyPoint[]>(() => {
    const saved = localStorage.getItem(LOYALTY_POINTS_STORAGE_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch (e) {
        console.error('Failed to parse saved loyalty points', e);
      }
    }
    return [];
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
    return [];
  });

  // Save loyalty UI data to LocalStorage
  useEffect(() => {
    localStorage.setItem(LOYALTY_POINTS_STORAGE_KEY, JSON.stringify(loyaltyPoints));
  }, [loyaltyPoints]);

  useEffect(() => {
    localStorage.setItem(TRANSACTIONS_STORAGE_KEY, JSON.stringify(transactions));
  }, [transactions]);

  /**
   * Fetch all customers from real Backend API Gateway
   * GET /customer/api/customer
   */
  const fetchCustomers = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await getAllCustomersApi();
      if (Array.isArray(res.body)) {
        const mapped: Customer[] = res.body.map((item: CustomerEntity) => ({
          id: Number(item.id),
          fullName: item.fullName || '',
          phone: item.phone || '',
          status: item.status || 'ACTIVE',
        }));
        setCustomers(mapped);
      } else {
        setCustomers([]);
      }
    } catch (err: any) {
      const message = err?.message || 'Không thể tải danh sách khách hàng từ máy chủ';
      console.warn('[CustomerContext] Fetch error:', message);
      setError(message);
      setCustomers([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Fetch on mount
  useEffect(() => {
    fetchCustomers();
  }, [fetchCustomers]);

  /**
   * Get single customer by ID from real Backend API
   * GET /customer/api/customer/{id}
   */
  const getCustomerById = async (id: number): Promise<Customer | null> => {
    try {
      const res = await getCustomerByIdApi(id);
      if (res.body) {
        const item = res.body;
        const cust: Customer = {
          id: Number(item.id),
          fullName: item.fullName || '',
          phone: item.phone || '',
          status: item.status || 'ACTIVE',
        };
        // Update local list if present
        setCustomers((prev) => {
          const idx = prev.findIndex((c) => c.id === id);
          if (idx >= 0) {
            const next = [...prev];
            next[idx] = { ...next[idx], ...cust };
            return next;
          }
          return [...prev, cust];
        });
        return cust;
      }
      return null;
    } catch (err: any) {
      console.error(`[CustomerContext] getCustomerById error #${id}:`, err?.message);
      throw err;
    }
  };

  /**
   * Create customer via real API
   * POST /customer/api/customer
   */
  const addCustomer = async (
    data: CustomerCreateRequest,
    initialPoints = 0
  ): Promise<Customer> => {
    try {
      const res = await createCustomerApi({
        fullName: data.fullName.trim(),
        phone: data.phone.trim(),
      });

      if (!res.body) {
        throw new Error(res.message || 'Phản hồi từ máy chủ không có thông tin khách hàng');
      }

      const entity = res.body;
      const newCustomer: Customer = {
        id: Number(entity.id),
        fullName: entity.fullName || data.fullName,
        phone: entity.phone || data.phone,
        status: entity.status || 'ACTIVE',
      };

      setCustomers((prev) => [newCustomer, ...prev.filter((c) => c.id !== newCustomer.id)]);

      // Initialize loyalty points for UI tracking
      if (initialPoints > 0) {
        const nowIso = new Date().toISOString();
        const pointId = loyaltyPoints.length > 0 ? Math.max(...loyaltyPoints.map((p) => p.id)) + 1 : 101;
        setLoyaltyPoints((prev) => [
          ...prev,
          {
            id: pointId,
            customerId: newCustomer.id,
            point: initialPoints,
            updatedAt: nowIso,
          },
        ]);

        const txId = transactions.length > 0 ? Math.max(...transactions.map((t) => t.id)) + 1 : 1001;
        setTransactions((prev) => [
          ...prev,
          {
            id: txId,
            customerId: newCustomer.id,
            pointsDelta: initialPoints,
            reason: 'Khởi tạo điểm thưởng cho thành viên mới',
            createdAt: nowIso,
          },
        ]);
      }

      return newCustomer;
    } catch (err: any) {
      console.error('[CustomerContext] createCustomer error:', err?.message);
      throw err;
    }
  };

  /**
   * Update customer via real API
   * PUT /customer/api/customer/{id}
   */
  const updateCustomer = async (
    id: number,
    data: CustomerUpdateRequest & Partial<Customer>
  ): Promise<Customer> => {
    try {
      const res = await updateCustomerApi(id, {
        fullName: data.fullName.trim(),
      });

      if (!res.body) {
        throw new Error(res.message || 'Cập nhật khách hàng không thành công');
      }

      const entity = res.body;
      const updated: Customer = {
        id: Number(entity.id || id),
        fullName: entity.fullName || data.fullName,
        phone: entity.phone || data.phone || '',
        status: entity.status || data.status || 'ACTIVE',
        email: data.email,
        address: data.address,
        note: data.note,
      };

      setCustomers((prev) => prev.map((c) => (c.id === id ? { ...c, ...updated } : c)));
      return updated;
    } catch (err: any) {
      console.error(`[CustomerContext] updateCustomer error #${id}:`, err?.message);
      throw err;
    }
  };

  /**
   * Delete customer via real API (soft delete / set status to INACTIVE)
   * DELETE /customer/api/customer/{id}
   */
  const deleteCustomer = async (id: number): Promise<void> => {
    try {
      await deleteCustomerApi(id);
      // Soft delete: keep customer in list, mark status as INACTIVE
      setCustomers((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: 'INACTIVE' } : c))
      );
    } catch (err: any) {
      console.error(`[CustomerContext] deleteCustomer error #${id}:`, err?.message);
      // Even if API errors (or mock mode), perform soft delete locally
      setCustomers((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: 'INACTIVE' } : c))
      );
      throw err;
    }
  };

  /**
   * Reactivate customer (set status to ACTIVE)
   */
  const reactivateCustomer = async (id: number): Promise<Customer> => {
    try {
      const found = customers.find((c) => c.id === id);
      if (found) {
        await updateCustomerApi(id, {
          fullName: found.fullName,
          phone: found.phone,
        });
      }
      setCustomers((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: 'ACTIVE' } : c))
      );
      return {
        id,
        fullName: found?.fullName || '',
        phone: found?.phone || '',
        status: 'ACTIVE',
      };
    } catch (err: any) {
      console.error(`[CustomerContext] reactivateCustomer error #${id}:`, err?.message);
      setCustomers((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: 'ACTIVE' } : c))
      );
      return {
        id,
        fullName: customers.find((c) => c.id === id)?.fullName || '',
        phone: customers.find((c) => c.id === id)?.phone || '',
        status: 'ACTIVE',
      };
    }
  };

  /**
   * Block customer via real API
   * POST /customer/api/customer/block
   */
  const blockCustomer = async (id: number): Promise<Customer> => {
    try {
      const res = await blockCustomerApi(id);
      const entity = res.body;
      const updatedStatus = entity?.status || 'BLOCKED';

      setCustomers((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: updatedStatus } : c))
      );

      const found = customers.find((c) => c.id === id);
      return {
        id,
        fullName: entity?.fullName || found?.fullName || '',
        phone: entity?.phone || found?.phone || '',
        status: updatedStatus,
      };
    } catch (err: any) {
      console.error(`[CustomerContext] blockCustomer error #${id}:`, err?.message);
      throw err;
    }
  };

  /**
   * Unblock customer via real API
   * POST /customer/api/customer/unblock
   */
  const unblockCustomer = async (id: number): Promise<Customer> => {
    try {
      const res = await unblockCustomerApi(id);
      const entity = res.body;
      const updatedStatus = entity?.status || 'ACTIVE';

      setCustomers((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: updatedStatus } : c))
      );

      const found = customers.find((c) => c.id === id);
      return {
        id,
        fullName: entity?.fullName || found?.fullName || '',
        phone: entity?.phone || found?.phone || '',
        status: updatedStatus,
      };
    } catch (err: any) {
      console.error(`[CustomerContext] unblockCustomer error #${id}:`, err?.message);
      throw err;
    }
  };

  /**
   * Adjust points (UI loyalty points preservation)
   */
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

  const getLoyaltyPoints = (customerId: number): number => {
    const record = loyaltyPoints.find((lp) => lp.customerId === customerId);
    return record ? record.point : 0;
  };

  const getTransactions = (customerId: number): LoyaltyTransaction[] => {
    return transactions
      .filter((t) => t.customerId === customerId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  };

  const refreshCustomers = async () => {
    await fetchCustomers();
  };

  return (
    <CustomerContext.Provider
      value={{
        customers,
        isLoading,
        error,
        loyaltyPoints,
        transactions,
        fetchCustomers,
        getCustomerById,
        addCustomer,
        updateCustomer,
        deleteCustomer,
        reactivateCustomer,
        blockCustomer,
        unblockCustomer,
        adjustLoyaltyPoints,
        getLoyaltyPoints,
        getTransactions,
        refreshCustomers,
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
