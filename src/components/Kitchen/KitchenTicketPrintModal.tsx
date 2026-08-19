import React from 'react';
import { X, Printer, ChefHat } from 'lucide-react';
import type { FoodOrderDto } from '../../services/kitchenApi';
import { useRestaurant } from '../../context/RestaurantContext';

interface KitchenTicketPrintModalProps {
  foodOrder: FoodOrderDto;
  onClose: () => void;
}

export const KitchenTicketPrintModal: React.FC<KitchenTicketPrintModalProps> = ({
  foodOrder,
  onClose,
}) => {
  const { restaurants, floors, tables } = useRestaurant();

  const handlePrint = () => {
    window.print();
  };

  const restaurantName =
    restaurants.find((r) => r.id === foodOrder.restaurantId)?.name || `Nhà hàng #${foodOrder.restaurantId}`;

  const tableObj = tables.find((t) => t.id === foodOrder.tableId);
  const tableName = tableObj
    ? tableObj.index !== undefined && tableObj.index !== null
      ? `Bàn ${tableObj.index}`
      : tableObj.tableNumber
      ? `Bàn ${tableObj.tableNumber}`
      : `Bàn ${foodOrder.tableId}`
    : `Bàn ${foodOrder.tableId}`;

  const floorObj = floors.find((f) => f.id === foodOrder.floorId || f.index === foodOrder.floorId);
  const floorName = floorObj
    ? floorObj.index !== undefined && floorObj.index !== null
      ? `Tầng ${floorObj.index}`
      : floorObj.name || `Tầng ${foodOrder.floorId}`
    : `Tầng ${foodOrder.floorId}`;

  const details = foodOrder.lDetailDtos || [];

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
      <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="bg-slate-900 text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Printer className="w-4 h-4 text-blue-400" />
            <h3 className="font-bold text-sm">Xem trước phiếu in bếp</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Receipt content (80mm thermal receipt format) */}
        <div className="p-6 bg-amber-50/30 flex justify-center">
          <div className="bg-white p-6 rounded border border-slate-200 shadow-xs font-mono text-xs w-full max-w-[280px] space-y-4 text-slate-900">
            {/* Ticket Header */}
            <div className="text-center space-y-1 border-b border-dashed border-slate-300 pb-3">
              <div className="inline-flex items-center gap-1 font-black text-sm uppercase tracking-wider text-slate-900">
                <ChefHat className="w-4 h-4" />
                <span>PHIẾU CHẾ BIẾN BẾP</span>
              </div>
              <p className="font-bold text-xs">=== {restaurantName} ===</p>
              <p className="text-[11px] text-slate-500">
                Mã phiếu bếp: <span className="font-bold text-slate-900">#FO-{foodOrder.id}</span>
              </p>
              <p className="text-[11px] text-slate-500">
                Mã đơn hàng: <span className="font-bold text-slate-900">#ORD-{foodOrder.orderId}</span>
              </p>
            </div>

            {/* Table & Time */}
            <div className="border-b border-dashed border-slate-300 pb-3 space-y-1">
              <div className="flex justify-between items-center text-sm font-black">
                <span>{tableName}</span>
                <span>{floorName}</span>
              </div>
              <div className="flex justify-between text-[10px] text-slate-500">
                <span>Giờ tạo phiếu:</span>
                <span>
                  {foodOrder.createdAt
                    ? new Date(foodOrder.createdAt).toLocaleTimeString('vi-VN', {
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit',
                      })
                    : 'N/A'}
                </span>
              </div>
            </div>

            {/* Dish Items list */}
            <div className="space-y-2 border-b border-dashed border-slate-300 pb-3">
              <div className="flex justify-between font-bold text-[10px] text-slate-400 uppercase">
                <span>Món ăn</span>
                <span>S.Lượng</span>
              </div>

              {details.map((item, idx) => (
                <div key={idx} className="flex justify-between items-start text-xs font-bold gap-2">
                  <span className="text-slate-900 flex-1">{item.foodName}</span>
                  <span className="text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded text-xs font-black">
                    x{item.quantity}
                  </span>
                </div>
              ))}
            </div>

            {/* Footer */}
            <div className="text-center text-[10px] text-slate-400 space-y-1">
              <p className="font-bold text-slate-700">Ghi chú bếp: Ưu tiên phục vụ món nóng trước</p>
              <p>*** In từ hệ thống Restaurant OS ***</p>
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-bold text-xs cursor-pointer"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={handlePrint}
            className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-sm"
          >
            <Printer className="w-4 h-4" />
            <span>Xác nhận in phiếu</span>
          </button>
        </div>
      </div>
    </div>
  );
};

