export interface InvoiceDetailDto {
  invoiceId?: number;
  orderId: number;
  price: number;
}

export interface InvoiceDto {
  id: number;
  employeeId?: string;
  customerPhone?: string;
  customerName?: string;
  status: 'UNPAID' | 'PAID' | 'unpaid' | 'paid' | string;
  method: 'DIRECT' | 'ONLINE' | string;
  totalPrice: number;
  updatedAt?: string;
  createdAt?: string;
  lDetailDtos?: InvoiceDetailDto[];
}

export interface OrderDto {
  id?: number;
  customerPhone?: string;
  customerName?: string;
  tableId?: number;
  floorId?: number;
  restaurantId?: number;
  totalPrice?: number;
}

// Backward compatibility alias for existing code
export type PaymentOrderDto = OrderDto;

export interface InvoiceCreateRequest {
  lOrderDtos: OrderDto[];
}

export interface OnlinePaymentResult {
  success?: boolean;
  invoice: InvoiceDto;
  referenceCode?: string;
  qrImageUrl?: string;
  message?: string;
}

export interface TransactionEntity {
  id: number;
  invoiceId: number;
  customerPhone?: string;
  customerName?: string;
  totalPrice: number;
  referenceCode: string;
  status: 'PENDING' | 'PAID' | 'UNPAID' | string;
  method: string;
  createdAt?: string;
  updatedAt?: string;
}

export type TransactionStatus = 'PENDING' | 'PAID' | 'UNPAID';

export function getNextValidTransactionStatuses(currentStatus: string): TransactionStatus[] {
  const status = (currentStatus || '').toUpperCase();
  switch (status) {
    case 'PENDING':
      return ['PAID', 'UNPAID'];
    case 'PAID':
    case 'UNPAID':
    default:
      return [];
  }
}

export function canTransitionTransactionStatus(
  currentStatus: string,
  targetStatus: TransactionStatus
): boolean {
  return getNextValidTransactionStatuses(currentStatus).includes(targetStatus);
}

export interface ApiResponse<T> {
  message?: string;
  body: T;
}

