import React, { useState } from 'react';
import { X, ChefHat, Plus, Trash2, Search, Utensils, Store, Layers } from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { useMenu } from '../../context/MenuContext';
import { useOrder } from '../../context/OrderContext';

interface CreateFoodOrderModalProps {
  onClose: () => void;
  onSuccess?: () => void;
}

interface SelectedItem {
  foodId: number;
  foodName: string;
  price: number;
  quantity: number;
}

export const CreateFoodOrderModal: React.FC<CreateFoodOrderModalProps> = ({
  onClose,
  onSuccess,
}) => {
  const { restaurants, floors, tables } = useRestaurant();
  const { foods } = useMenu();
  const { addFoodOrder, orders } = useOrder();

  const [restaurantId, setRestaurantId] = useState<number>(restaurants[0]?.id || 1);
  const [floorId, setFloorId] = useState<number>(
    floors.filter((f) => f.restaurantId === (restaurants[0]?.id || 1))[0]?.id || 101
  );

  const availableTables = tables.filter((t) => t.floorId === floorId);
  const [tableId, setTableId] = useState<number>(availableTables[0]?.id || 1001);

  const [searchTerm, setSearchTerm] = useState<string>('');
  const [selectedItems, setSelectedItems] = useState<SelectedItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string>('');

  // Handle restaurant change
  const handleRestaurantChange = (rId: number) => {
    setRestaurantId(rId);
    const firstFloor = floors.find((f) => f.restaurantId === rId);
    if (firstFloor) {
      setFloorId(firstFloor.id);
      const firstTable = tables.find((t) => t.floorId === firstFloor.id);
      if (firstTable) setTableId(firstTable.id);
    }
  };

  // Handle floor change
  const handleFloorChange = (fId: number) => {
    setFloorId(fId);
    const firstTable = tables.find((t) => t.floorId === fId);
    if (firstTable) setTableId(firstTable.id);
  };

  const availableFoods = foods.filter((f) => f.status === 'AVAILABLE');
  const filteredFoods = availableFoods.filter((f) =>
    f.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleAddFood = (foodId: number, name: string, price: number) => {
    setSelectedItems((prev) => {
      const existing = prev.find((item) => item.foodId === foodId);
      if (existing) {
        return prev.map((item) =>
          item.foodId === foodId ? { ...item, quantity: item.quantity + 1 } : item
        );
      }
      return [...prev, { foodId, foodName: name, price, quantity: 1 }];
    });
  };

  const handleUpdateQuantity = (foodId: number, qty: number) => {
    if (qty <= 0) {
      setSelectedItems((prev) => prev.filter((i) => i.foodId !== foodId));
    } else {
      setSelectedItems((prev) =>
        prev.map((i) => (i.foodId === foodId ? { ...i, quantity: qty } : i))
      );
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItems.length === 0) {
      setErrorMsg('Vui lòng chọn ít nhất 1 món ăn để gửi xuống bếp!');
      return;
    }

    // Find parent order if exists, otherwise create linked dummy order ID
    const matchedOrder = orders.find((o) => o.tableId === tableId && o.status !== 'COMPLETED' && o.status !== 'CANCELED');
    const linkedOrderId = matchedOrder ? matchedOrder.id : Math.floor(1000 + Math.random() * 9000);

    addFoodOrder(
      {
        tableId,
        floorId,
        restaurantId,
        orderId: linkedOrderId,
      },
      selectedItems
    );

    if (onSuccess) onSuccess();
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-fade-in">
      <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="bg-slate-900 text-white p-5 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-bold">
              <ChefHat className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-lg font-bold">Gửi đơn bếp mới (FoodOrderEntity)</h3>
              <p className="text-xs text-slate-300">Tạo phiếu chế biến xuống nhà bếp cho bàn ăn</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-white p-1 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-5">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold">
              {errorMsg}
            </div>
          )}

          {/* Location Picker */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Store className="w-3.5 h-3.5 text-blue-600" />
                Cơ sở nhà hàng
              </label>
              <select
                value={restaurantId}
                onChange={(e) => handleRestaurantChange(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {restaurants.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                Tầng
              </label>
              <select
                value={floorId}
                onChange={(e) => handleFloorChange(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {floors
                  .filter((f) => f.restaurantId === restaurantId)
                  .map((f) => (
                    <option key={f.id} value={f.id}>
                      {f.name || `Tầng ${f.index}`}
                    </option>
                  ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Utensils className="w-3.5 h-3.5 text-blue-600" />
                Bàn ăn
              </label>
              <select
                value={tableId}
                onChange={(e) => setTableId(Number(e.target.value))}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                {availableTables.map((t) => (
                  <option key={t.id} value={t.id}>
                    Bàn {t.tableNumber} ({t.maxPerson} khách)
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Dish Picker Area */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Left Column: Menu Search & Select */}
            <div className="border border-slate-200 rounded-xl p-3 space-y-3 bg-slate-50/50">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700">Chọn món từ thực đơn</span>
                <span className="text-[10px] text-slate-400 font-medium">Click món để thêm</span>
              </div>

              <div className="relative">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Tìm món ăn..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-9 pr-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                />
              </div>

              <div className="max-h-52 overflow-y-auto space-y-1.5 pr-1">
                {filteredFoods.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => handleAddFood(f.id, f.name, f.price)}
                    className="w-full p-2 bg-white hover:bg-blue-50 border border-slate-200 rounded-lg text-left transition-colors flex items-center justify-between gap-2 cursor-pointer group"
                  >
                    <div>
                      <p className="text-xs font-bold text-slate-800 group-hover:text-blue-700">
                        {f.name}
                      </p>
                      <p className="text-[10px] text-slate-500">
                        {f.price.toLocaleString('vi-VN')} đ
                      </p>
                    </div>
                    <span className="p-1 bg-slate-100 group-hover:bg-blue-600 group-hover:text-white rounded-md transition-colors">
                      <Plus className="w-3.5 h-3.5" />
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Right Column: Selected Items Ticket Summary */}
            <div className="border border-slate-200 rounded-xl p-3 space-y-3 bg-white flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <span className="text-xs font-bold text-slate-800">Danh sách món đã chọn</span>
                  <span className="text-xs font-black text-blue-600">{selectedItems.length} món</span>
                </div>

                {selectedItems.length === 0 ? (
                  <div className="py-10 text-center text-slate-400 text-xs">
                    Chưa chọn món nào. Vui lòng bấm chọn món ở bên trái.
                  </div>
                ) : (
                  <div className="max-h-52 overflow-y-auto divide-y divide-slate-100 py-1">
                    {selectedItems.map((item) => (
                      <div
                        key={item.foodId}
                        className="py-2 flex items-center justify-between gap-2"
                      >
                        <div className="flex-1 min-w-0">
                          <p className="text-xs font-bold text-slate-800 truncate">{item.foodName}</p>
                          <p className="text-[10px] text-slate-400">
                            {item.price.toLocaleString('vi-VN')} đ
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden">
                            <button
                              type="button"
                              onClick={() => handleUpdateQuantity(item.foodId, item.quantity - 1)}
                              className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer"
                            >
                              -
                            </button>
                            <span className="px-2 py-0.5 text-xs font-bold text-slate-900">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleUpdateQuantity(item.foodId, item.quantity + 1)}
                              className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-xs font-bold cursor-pointer"
                            >
                              +
                            </button>
                          </div>

                          <button
                            type="button"
                            onClick={() => handleUpdateQuantity(item.foodId, 0)}
                            className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* Footer controls */}
          <div className="pt-2 flex justify-end gap-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-sm cursor-pointer flex items-center gap-1.5"
            >
              <ChefHat className="w-4 h-4" />
              <span>Gửi đơn xuống bếp</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
