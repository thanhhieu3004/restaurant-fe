import { fetchWithAuth } from './apiClient';
import type {
  InvoiceDto,
  InvoiceDetailDto,
  InvoiceCreateRequest,
  OnlinePaymentResult,
  ApiResponse,
} from '../types/payment';

export type {
  InvoiceDto,
  InvoiceDetailDto,
  InvoiceCreateRequest,
  OnlinePaymentResult,
  ApiResponse,
};

/**
 * Process direct (cash) invoice creation for table orders
 * POST /payment/api/invoice/direct
 * Method processDirect() in InvoiceController (payment-api.md)
 */
export async function processDirectInvoiceApi(
  request: InvoiceCreateRequest
): Promise<InvoiceDto> {
  const url = '/payment/api/invoice/direct';
  const response = await fetchWithAuth(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(request),
  });

  const resJson = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      resJson?.message || `Lỗi máy chủ (${response.status}) khi tạo hóa đơn thanh toán tiền mặt.`
    );
  }

  const result: ApiResponse<InvoiceDto> = resJson;
  if (result && result.body) {
    return result.body;
  }
  return resJson as InvoiceDto;
}

/**
 * Confirm direct (cash) payment for an invoice
 * GET /payment/api/invoice/confirm?invoiceId={invoiceId}
 * Method confirmPaidDirect() in InvoiceController (payment-api.md)
 */
export async function confirmPaidDirectInvoiceApi(
  invoiceId: number
): Promise<boolean> {
  const params = new URLSearchParams({
    invoiceId: String(invoiceId),
  });
  const url = `/payment/api/invoice/confirm?${params.toString()}`;
  const response = await fetchWithAuth(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  const resJson = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      resJson?.message || `Lỗi máy chủ (${response.status}) khi xác nhận hóa đơn #${invoiceId}.`
    );
  }

  const result: ApiResponse<boolean> = resJson;
  if (result && typeof result.body === 'boolean') {
    return result.body;
  }
  return true;
}

/**
 * Process online (bank transfer / VietQR) invoice creation for table orders
 * POST /payment/api/invoice/online
 * Method processOnline() in InvoiceController (payment-api.md)
 */
export async function processOnlineInvoiceApi(
  request: InvoiceCreateRequest
): Promise<OnlinePaymentResult> {
  const url = '/payment/api/invoice/online';
  const response = await fetchWithAuth(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(request),
  });

  const resJson = await response.json().catch(() => null);
  if (!response.ok) {
    throw new Error(
      resJson?.message || `Lỗi máy chủ (${response.status}) khi tạo hóa đơn thanh toán trực tuyến/chuyển khoản.`
    );
  }

  // Backend can return ApiResponse<Map> or Map directly:
  // { success: true, invoice: InvoiceDto, referenceCode: "...", qrImageUrl: "...", message: "..." }
  const data = resJson?.body || resJson;
  return data as OnlinePaymentResult;
}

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

