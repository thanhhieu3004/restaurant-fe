import React from 'react';
import { X, Printer, Receipt } from 'lucide-react';
import { useOrder } from '../../context/OrderContext';

interface OrderReceiptModalProps {
  orderId: number | null;
  isOpen: boolean;
  onClose: () => void;
}

export const OrderReceiptModal: React.FC<OrderReceiptModalProps> = ({
  orderId,
  isOpen,
  onClose,
}) => {
  const { getOrderWithDetails } = useOrder();

  if (!isOpen || !orderId) return null;

  const order = getOrderWithDetails(orderId);
  if (!order) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto print:p-0 print:bg-white print:static">
      <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col print:shadow-none print:border-none">
        {/* Top toolbar (hidden during print) */}
        <div className="px-4 py-3 bg-slate-900 text-white flex items-center justify-between print:hidden">
          <div className="flex items-center gap-2">
            <Receipt className="w-4 h-4 text-blue-400" />
            <span className="text-xs font-bold">Hóa đơn thanh toán #{order.id}</span>
          </div>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrint}
              className="p-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>In hoá đơn</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Printable Thermal Receipt Paper Style Area */}
        <div className="p-6 font-mono text-slate-900 text-xs space-y-4 bg-white">
          {/* Restaurant Header */}
          <div className="text-center space-y-1 pb-3 border-b border-dashed border-slate-300">
            <div className="w-10 h-10 rounded-full bg-slate-900 text-white flex items-center justify-center mx-auto mb-2 font-sans font-bold text-xs">
              ROS
            </div>
            <h1 className="font-sans font-black text-sm uppercase tracking-tight">
              {order.restaurantName}
            </h1>
            <p className="text-[11px] text-slate-500 font-sans">{order.floorName} - {order.tableName}</p>
            <p className="text-[10px] text-slate-400">Hotline đặt bàn: 024 3852 9999</p>
          </div>

          {/* Invoice Meta */}
          <div className="space-y-1 text-[11px] pb-3 border-b border-dashed border-slate-300">
            <div className="flex justify-between">
              <span className="text-slate-500">Mã đơn:</span>
              <span className="font-bold">#ORD-{order.id}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Khách hàng:</span>
              <span className="font-bold">{order.customerName}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">SĐT:</span>
              <span>{order.customerPhone}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Thời gian:</span>
              <span>{new Date(order.createdAt).toLocaleString('vi-VN')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Trạng thái:</span>
              <span className="font-bold text-blue-700">{order.status}</span>
            </div>
          </div>

          {/* Dish items table */}
          <div className="space-y-2 pb-3 border-b border-dashed border-slate-300">
            <div className="flex justify-between font-bold text-[10px] text-slate-400 uppercase">
              <span>Tên món</span>
              <span>SL x Giá = T.Tiền</span>
            </div>

            {order.details.map((detail) => (
              <div key={detail.foodId} className="space-y-0.5">
                <div className="font-semibold text-slate-900 leading-tight">
                  {detail.foodName}
                </div>
                <div className="flex justify-between text-[11px] text-slate-600">
                  <span>
                    {detail.quantity} x {detail.currentPrice.toLocaleString('vi-VN')} đ
                  </span>
                  <span className="font-bold text-slate-900">
                    {(detail.quantity * detail.currentPrice).toLocaleString('vi-VN')} đ
                  </span>
                </div>
              </div>
            ))}
          </div>

          {/* Payment totals */}
          <div className="space-y-1.5 pt-1 text-xs">
            <div className="flex justify-between text-slate-600">
              <span>Tạm tính ({order.details.length} món):</span>
              <span>{order.totalPrice.toLocaleString('vi-VN')} đ</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>Giảm giá / Ưu đãi:</span>
              <span>0 đ</span>
            </div>
            <div className="flex justify-between text-slate-600">
              <span>VAT (0%):</span>
              <span>0 đ</span>
            </div>
            <div className="flex justify-between font-black text-sm pt-2 border-t border-slate-900 text-slate-900">
              <span>TỔNG CỘNG:</span>
              <span>{order.totalPrice.toLocaleString('vi-VN')} đ</span>
            </div>
          </div>

          {/* QR Payment & Footer */}
          <div className="text-center pt-4 space-y-2 border-t border-dashed border-slate-300">
            <div className="w-24 h-24 bg-slate-100 border border-slate-300 rounded-lg mx-auto flex items-center justify-center p-2">
              {/* Simulated QR Code */}
              <div className="w-full h-full border border-slate-400 border-dashed rounded flex flex-col items-center justify-center text-[9px] text-slate-500">
                <span>VietQR POS</span>
                <span className="font-bold text-blue-600">{order.totalPrice.toLocaleString('vi-VN')} đ</span>
              </div>
            </div>
            <p className="text-[10px] text-slate-500 italic">
              Cảm ơn Quý khách & Hẹn gặp lại!
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
