import { fetchWithAuth } from './apiClient';
import type { TransactionEntity, ApiResponse } from '../types/payment';

export type { TransactionEntity };

/**
 * Fetch all payment transactions from backend
 * GET /payment/api/transaction
 * Method findAll() in TransactionController (transaction-api.md)
 */
export async function fetchAllTransactionsApi(): Promise<TransactionEntity[]> {
  const url = '/payment/api/transaction';
  const response = await fetchWithAuth(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  const resJson = await response.json().catch(() => null);

  if (!response.ok) {
    throw new Error(
      resJson?.message || `Lỗi máy chủ (${response.status}) khi tải danh sách giao dịch.`
    );
  }

  const result: ApiResponse<TransactionEntity[]> = resJson;
  if (Array.isArray(result)) return result;
  if (result?.body) {
    if (Array.isArray(result.body)) return result.body;
  }
  return [];
}
