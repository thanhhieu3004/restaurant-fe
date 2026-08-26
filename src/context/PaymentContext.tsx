import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import type {
  InvoiceDto,
  InvoiceCreateRequest,
  OnlinePaymentResult,
  TransactionEntity,
} from '../types/payment';
import {
  fetchAllInvoicesApi,
  fetchInvoicesByCustomerPhone,
  cancelInvoiceApi,
  processDirectInvoiceApi,
  confirmPaidDirectInvoiceApi,
  processOnlineInvoiceApi,
} from '../services/paymentApi';
import { fetchAllTransactionsApi } from '../services/transactionApi';
import { useAuth } from './AuthContext';

interface PaymentContextType {
  // Invoices State & Operations (invoice-api.md)
  invoices: InvoiceDto[];
  isLoading: boolean;
  error: string | null;
  activeSearchPhone: string;
  fetchAllInvoices: () => Promise<void>;
  searchByCustomerPhone: (phone: string) => Promise<void>;
  cancelInvoice: (invoiceId: number) => Promise<boolean>;
  processDirectPayment: (request: InvoiceCreateRequest) => Promise<InvoiceDto>;
  confirmDirectPayment: (invoiceId: number) => Promise<boolean>;
  processOnlinePayment: (request: InvoiceCreateRequest) => Promise<OnlinePaymentResult>;
  resetSearch: () => Promise<void>;
  clearError: () => void;

  // Transactions State & Operations (transaction-api.md)
  transactions: TransactionEntity[];
  isTransactionLoading: boolean;
  transactionError: string | null;
  fetchAllTransactions: () => Promise<void>;
  clearTransactionError: () => void;
}

const PaymentContext = createContext<PaymentContextType | undefined>(undefined);

export const PaymentProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated } = useAuth();
  
  // Invoices State
  const [invoices, setInvoices] = useState<InvoiceDto[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeSearchPhone, setActiveSearchPhone] = useState<string>('');

  // Transactions State
  const [transactions, setTransactions] = useState<TransactionEntity[]>([]);
  const [isTransactionLoading, setIsTransactionLoading] = useState<boolean>(false);
  const [transactionError, setTransactionError] = useState<string | null>(null);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const clearTransactionError = useCallback(() => {
    setTransactionError(null);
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
   * Process direct (cash) payment for table orders (POST /payment/api/invoice/direct)
   */
  const processDirectPayment = useCallback(async (request: InvoiceCreateRequest): Promise<InvoiceDto> => {
    setError(null);
    try {
      const createdInvoice = await processDirectInvoiceApi(request);
      setInvoices((prev) => [createdInvoice, ...prev.filter((i) => i.id !== createdInvoice.id)]);
      return createdInvoice;
    } catch (err: any) {
      console.error('[PaymentContext] Lỗi khi tạo hóa đơn tiền mặt:', err);
      const errMsg = err?.message || 'Không thể tạo hóa đơn tiền mặt';
      setError(errMsg);
      throw err;
    }
  }, []);

  /**
   * Confirm direct cash payment (GET /payment/api/invoice/confirm?invoiceId={invoiceId})
   */
  const confirmDirectPayment = useCallback(async (invoiceId: number): Promise<boolean> => {
    setError(null);
    try {
      const success = await confirmPaidDirectInvoiceApi(invoiceId);
      if (success) {
        setInvoices((prev) =>
          prev.map((inv) =>
            inv.id === invoiceId ? { ...inv, status: 'PAID' } : inv
          )
        );
      }
      return success;
    } catch (err: any) {
      console.error(`[PaymentContext] Lỗi khi xác nhận hóa đơn #${invoiceId}:`, err);
      const errMsg = err?.message || `Không thể xác nhận hóa đơn #${invoiceId}`;
      setError(errMsg);
      throw err;
    }
  }, []);

  /**
   * Process online payment (POST /payment/api/invoice/online)
   */
  const processOnlinePayment = useCallback(async (request: InvoiceCreateRequest): Promise<OnlinePaymentResult> => {
    setError(null);
    try {
      const result = await processOnlineInvoiceApi(request);
      if (result?.invoice) {
        setInvoices((prev) => [result.invoice, ...prev.filter((i) => i.id !== result.invoice.id)]);
      }
      return result;
    } catch (err: any) {
      console.error('[PaymentContext] Lỗi khi tạo hóa đơn trực tuyến:', err);
      const errMsg = err?.message || 'Không thể tạo hóa đơn chuyển khoản/QR';
      setError(errMsg);
      throw err;
    }
  }, []);

  /**
   * Cancel invoice by ID (DELETE /payment/api/invoice/{invoiceId})
   */
  const cancelInvoice = useCallback(async (invoiceId: number): Promise<boolean> => {
    setError(null);
    try {
      const success = await cancelInvoiceApi(invoiceId);
      if (success) {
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

  /**
   * Fetch all transactions from backend (GET /payment/api/transaction)
   */
  const fetchAllTransactions = useCallback(async () => {
    setIsTransactionLoading(true);
    setTransactionError(null);
    try {
      const data = await fetchAllTransactionsApi();
      setTransactions(data || []);
    } catch (err: any) {
      console.error('[PaymentContext] Lỗi khi tải danh sách giao dịch:', err);
      const errMsg = err?.message || 'Không thể tải danh sách giao dịch từ máy chủ';
      setTransactionError(errMsg);
      setTransactions([]);
    } finally {
      setIsTransactionLoading(false);
    }
  }, []);

  // Note: On-demand fetching is triggered by specific Admin management views (PaymentList / TransactionList)
  // so no automatic API requests run on mount in Customer views.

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
        processDirectPayment,
        confirmDirectPayment,
        processOnlinePayment,
        resetSearch,
        clearError,
        transactions,
        isTransactionLoading,
        transactionError,
        fetchAllTransactions,
        clearTransactionError,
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


