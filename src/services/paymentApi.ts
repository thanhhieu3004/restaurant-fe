import { fetchWithAuth } from './apiClient';

export interface InvoiceDetailDto {
  invoiceId: number;
  orderId: number;
  price: number;
}

export interface InvoiceDto {
  id: number;
  employeeId?: string;
  customerPhone: string;
  customerName: string;
  status: 'UNPAID' | 'PAID' | 'CANCELLED' | string;
  method: 'DIRECT' | 'ONLINE' | string;
  totalPrice: number;
  updatedAt: string;
  createdAt: string;
  lDetailDtos: InvoiceDetailDto[];
}

export interface ApiResponse<T> {
  message?: string;
  body: T;
}

/**
 * Fetch list of payment invoices by customer phone number
 * GET /payment/api/invoice/customer/{customerPhone}
 * Specified in payment-api.md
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
    // Try fallback path if proxy routing uses /api/invoice
    const fallbackUrl = `/api/invoice/customer/${encodeURIComponent(cleanPhone)}`;
    const fbResponse = await fetchWithAuth(fallbackUrl, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    if (!fbResponse.ok) {
      const errJson = await fbResponse.json().catch(() => null);
      throw new Error(
        errJson?.message || `Lỗi máy chủ (${response.status}) khi tải danh sách hóa đơn.`
      );
    }
    const fbResult: ApiResponse<InvoiceDto[]> = await fbResponse.json();
    return fbResult.body || [];
  }

  const result: ApiResponse<InvoiceDto[]> = await response.json();
  return result.body || [];
}

/**
 * Cancel invoice by ID
 * DELETE /payment/api/invoice/{invoiceId}
 * Specified in payment-api.md
 */
export async function cancelInvoiceApi(invoiceId: number): Promise<boolean> {
  const url = `/payment/api/invoice/${invoiceId}`;
  const response = await fetchWithAuth(url, {
    method: 'DELETE',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Lỗi máy chủ (${response.status}) khi hủy hóa đơn #${invoiceId}.`);
  }

  const result: ApiResponse<boolean> = await response.json();
  return result.body;
}
