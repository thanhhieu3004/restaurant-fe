import { fetchWithAuth } from './apiClient';
import type { InvoiceDto, InvoiceDetailDto, ApiResponse } from '../types/payment';

export type { InvoiceDto, InvoiceDetailDto, ApiResponse };

/**
 * Fetch all payment invoices
 * GET /payment/api/invoice
 * Method findAllDto() in InvoiceController (payment-api.md)
 */
export async function fetchAllInvoicesApi(): Promise<InvoiceDto[]> {
  const url = '/payment/api/invoice';
  const response = await fetchWithAuth(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const errJson = await response.json().catch(() => null);
    throw new Error(
      errJson?.message || `Lỗi máy chủ (${response.status}) khi tải danh sách hóa đơn.`
    );
  }

  const result = await response.json();
  if (Array.isArray(result)) return result;
  if (result?.body) {
    if (Array.isArray(result.body)) return result.body;
  }
  return [];
}

/**
 * Fetch list of payment invoices by customer phone number
 * GET /payment/api/invoice/customer/{customerPhone}
 * Method findByCustomerPhone() in InvoiceController (payment-api.md)
 */
export async function fetchInvoicesByCustomerPhone(
  customerPhone: string
): Promise<InvoiceDto[]> {
  const cleanPhone = customerPhone.replace(/\s+/g, '');
  const url = `/payment/api/invoice/customer/${encodeURIComponent(cleanPhone)}`;

  const response = await fetchWithAuth(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    const errJson = await response.json().catch(() => null);
    throw new Error(
      errJson?.message || `Lỗi máy chủ (${response.status}) khi tìm kiếm hóa đơn theo SĐT "${cleanPhone}".`
    );
  }

  const result: ApiResponse<InvoiceDto[]> = await response.json();
  if (Array.isArray(result)) return result;
  if (result?.body) {
    if (Array.isArray(result.body)) return result.body;
  }
  return [];
}

/**
 * Cancel invoice by ID
 * DELETE /payment/api/invoice/{invoiceId}
 * Method cancelInvoice() in InvoiceController (payment-api.md)
 */
export async function cancelInvoiceApi(invoiceId: number): Promise<boolean> {
  const url = `/payment/api/invoice/${invoiceId}`;
  const response = await fetchWithAuth(url, {
    method: 'DELETE',
    headers: {
      Accept: 'application/json',
    },
  });

  const resJson = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      resJson?.message || `Lỗi máy chủ (${response.status}) khi hủy hóa đơn #${invoiceId}.`
    );
  }

  return resJson?.body ?? true;
}
