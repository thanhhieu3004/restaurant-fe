import type { TableStatus } from '../types/restaurant';

/**
 * TableDto matching list-qrCode-table.md return type
 */
export interface TableDto {
  id: number;
  restaurantId: number;
  restaurantAddress?: string;
  floorId: number;
  tableNumber: string;
  qrCode: string;
  status: TableStatus | string;
  createdAt?: string;
  updatedAt?: string;
  maxPerson: number;
  restaurantName?: string;
  floorIndex?: number;
}

export interface TableDetailApiResponse {
  message?: string;
  body: TableDto | null;
}

/**
 * Requests backend API `/restaurant/api/table/qrCode/{qrCode}`
 * as documented in list-qrCode-table.md
 */
export async function fetchTableByQrCode(qrCode: string): Promise<TableDto> {
  const url = `/restaurant/api/table/qrCode/${encodeURIComponent(qrCode)}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error(`Mã QR '${qrCode}' không tồn tại hoặc lỗi máy chủ (${response.status})`);
  }

  const result: TableDetailApiResponse = await response.json();
  if (!result.body) {
    throw new Error(`Không tìm thấy thông tin bàn cho mã QR '${qrCode}'`);
  }

  return result.body;
}

