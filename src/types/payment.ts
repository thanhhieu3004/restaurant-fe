export interface InvoiceDetailDto {
  invoiceId?: number;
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
  updatedAt?: string;
  createdAt?: string;
  lDetailDtos?: InvoiceDetailDto[];
}

export interface ApiResponse<T> {
  message?: string;
  body: T;
}
