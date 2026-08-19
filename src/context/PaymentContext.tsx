import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type { InvoiceDto } from '../types/payment';
import {
  fetchAllInvoicesApi,
  fetchInvoicesByCustomerPhone,
  cancelInvoiceApi,
} from '../services/paymentApi';
import { useAuth } from './AuthContext';

interface PaymentContextType {
  invoices: InvoiceDto[];
  isLoading: boolean;
  error: string | null;
  activeSearchPhone: string;
  fetchAllInvoices: () => Promise<void>;
  searchByCustomerPhone: (phone: string) => Promise<void>;
  cancelInvoice: (invoiceId: number) => Promise<boolean>;
  resetSearch: () => Promise<void>;
  clearError: () => void;
}

const PaymentContext = createContext<PaymentContextType | undefined>(undefined);

export const PaymentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  const [invoices, setInvoices] = useState<InvoiceDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeSearchPhone, setActiveSearchPhone] = useState<string>('');

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  /**
   * Fetch all invoices from backend API (GET /payment/api/invoice)
   */
  const fetchAllInvoices = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    try {
      const data = await fetchAllInvoicesApi();
      setInvoices(data || []);
      setActiveSearchPhone('');
    } catch (err: any) {
      console.error('[PaymentContext] Lỗi khi tải danh sách hóa đơn:', err);
      const errMsg = err?.message || 'Không thể tải danh sách hóa đơn từ máy chủ';
      setError(errMsg);
      setInvoices([]);
    } finally {
      setIsLoading(false);
    }
  }, []);

  /**
   * Search invoices by customer phone (GET /payment/api/invoice/customer/{customerPhone})
   */
  const searchByCustomerPhone = useCallback(async (phone: string) => {
    const cleanPhone = phone.trim();
    if (!cleanPhone) {
      return fetchAllInvoices();
    }

    setIsLoading(true);
    setError(null);
    setActiveSearchPhone(cleanPhone);
    try {
      const data = await fetchInvoicesByCustomerPhone(cleanPhone);
      setInvoices(data || []);
    } catch (err: any) {
      console.error(`[PaymentContext] Lỗi khi tìm hóa đơn theo SĐT ${cleanPhone}:`, err);
      const errMsg = err?.message || `Không tìm thấy hóa đơn hoặc có lỗi khi tra cứu SĐT "${cleanPhone}"`;
      setError(errMsg);
      setInvoices([]);
    } finally {
      setIsLoading(false);
    }
  }, [fetchAllInvoices]);

  /**
   * Cancel invoice by ID (DELETE /payment/api/invoice/{invoiceId})
   */
  const cancelInvoice = useCallback(async (invoiceId: number): Promise<boolean> => {
    setError(null);
    try {
      const success = await cancelInvoiceApi(invoiceId);
      if (success) {
        // Update status in current list
        setInvoices((prev) =>
          prev.map((inv) =>
            inv.id === invoiceId ? { ...inv, status: 'CANCELLED' } : inv
          )
        );
        return true;
      }
      return false;
    } catch (err: any) {
      console.error(`[PaymentContext] Lỗi khi hủy hóa đơn #${invoiceId}:`, err);
      const errMsg = err?.message || `Không thể hủy hóa đơn #${invoiceId}`;
      setError(errMsg);
      throw err;
    }
  }, []);

  /**
   * Reset search and re-fetch all invoices
   */
  const resetSearch = useCallback(async () => {
    setActiveSearchPhone('');
    await fetchAllInvoices();
  }, [fetchAllInvoices]);

  // Initial load when user is authenticated
  useEffect(() => {
    if (isAuthenticated) {
      fetchAllInvoices();
    }
  }, [isAuthenticated, fetchAllInvoices]);

  return (
    <PaymentContext.Provider
      value={{
        invoices,
        isLoading,
        error,
        activeSearchPhone,
        fetchAllInvoices,
        searchByCustomerPhone,
        cancelInvoice,
        resetSearch,
        clearError,
      }}
    >
      {children}
    </PaymentContext.Provider>
  );
};

export const usePayment = (): PaymentContextType => {
  const context = useContext(PaymentContext);
  if (!context) {
    throw new Error('usePayment must be used within a PaymentProvider');
  }
  return context;
};
