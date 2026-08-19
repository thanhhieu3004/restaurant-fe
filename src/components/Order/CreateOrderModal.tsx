import React, { useEffect, useState } from 'react';
import {
  X,
  ShoppingBag,
  User,
  Phone,
  Store,
  UtensilsCrossed,
  Search,
  Plus,
  Minus,
  Check,
  AlertCircle,
  Loader2,
} from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import { useMenu } from '../../context/MenuContext';
import { useOrder } from '../../context/OrderContext';

interface CreateOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialRestaurantId?: number;
  initialFloorId?: number;
  initialTableId?: number;
}

interface CartItem {
  foodId: number;
  foodName: string;
  currentPrice: number;
  quantity: number;
  imageUrl?: string;
}

export const CreateOrderModal: React.FC<CreateOrderModalProps> = ({
  isOpen,
  onClose,
  initialRestaurantId,
  initialFloorId,
  initialTableId,
}) => {
  const { restaurants, floors, tables, selectedRestaurantId } = useRestaurant();
  const { categories, foods } = useMenu();
  const { createOrder } = useOrder();

  // Form State
  const [restaurantId, setRestaurantId] = useState<number>(
    initialRestaurantId || selectedRestaurantId || restaurants[0]?.id || 1
  );
  const [floorId, setFloorId] = useState<number>(initialFloorId || 0);
  const [tableId, setTableId] = useState<number>(initialTableId || 0);

  useEffect(() => {
    if (isOpen) {
      if (initialRestaurantId) setRestaurantId(initialRestaurantId);
      else if (selectedRestaurantId) setRestaurantId(selectedRestaurantId);
      if (initialFloorId !== undefined) setFloorId(initialFloorId);
      if (initialTableId !== undefined) setTableId(initialTableId);
    }
  }, [isOpen, initialRestaurantId, initialFloorId, initialTableId, selectedRestaurantId]);

  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  // Menu Search & Filter
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Cart State
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  // Filtered floors & tables
  const availableFloors = floors.filter((f) => f.restaurantId === restaurantId);
  const selectedFloorObj = floors.find((f) => f.id === floorId || f.index === floorId);
  const availableTables = tables.filter(
    (t) =>
      t.restaurantId === restaurantId &&
      (floorId
        ? t.floorId === floorId || (selectedFloorObj && t.floorId === selectedFloorObj.index)
        : true)
  );

  // Available foods filter
  const filteredFoods = foods.filter((f) => {
    if (f.status !== 'ACTIVE') return false;
    const matchCategory = selectedCategoryId === 'ALL' || f.categoryId === selectedCategoryId;
    const matchSearch = f.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchCategory && matchSearch;
  });

  const handleRestaurantChange = (id: number) => {
    setRestaurantId(id);
    const newFloors = floors.filter((f) => f.restaurantId === id);
    const firstFloorId = newFloors[0]?.id || 0;
    setFloorId(firstFloorId);

    const newTables = tables.filter((t) => t.restaurantId === id);
    setTableId(newTables[0]?.id || 0);
  };

  const handleAddToCart = (food: (typeof foods)[0]) => {
    setCartItems((prev) => {
      const existing = prev.find((item) => item.foodId === food.id);
      if (existing) {
        return prev.map((item) =>
          item.foodId === food.id
            ? { ...item, quantity: item.quantity + 1 }
            : item
        );
      } else {
        return [
          ...prev,
          {
            foodId: food.id,
            foodName: food.name,
            currentPrice: food.price,
            quantity: 1,
            imageUrl: food.url,
          },
        ];
      }
    });
  };

  const handleUpdateQuantity = (foodId: number, delta: number) => {
    setCartItems((prev) =>
      prev
        .map((item) => {
          if (item.foodId === foodId) {
            const newQty = item.quantity + delta;
            return newQty > 0 ? { ...item, quantity: newQty } : null;
          }
          return item;
        })
        .filter(Boolean) as CartItem[]
    );
  };

  const calculateTotal = () => {
    return cartItems.reduce((sum, item) => sum + item.currentPrice * item.quantity, 0);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (cartItems.length === 0) {
      setErrorMsg('Vui lòng chọn ít nhất 1 món ăn vào giỏ đơn hàng!');
      return;
    }

    if (!tableId) {
      setErrorMsg('Vui lòng chọn bàn ăn cho đơn hàng!');
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await createOrder({
        customerName: customerName.trim() || 'Khách ăn tại bàn',
        customerPhone: customerPhone.trim() || '0900000000',
        restaurantId,
        floorId,
        tableId,
        totalPrice: calculateTotal(),
        foods: cartItems.map((item) => ({
          id: item.foodId,
          foodName: item.foodName,
          currentPrice: item.currentPrice,
          quantity: item.quantity,
        })),
      });

      if (!result.success) {
        setErrorMsg(result.message || 'Tạo đơn đặt món thất bại từ API.');
        return;
      }

      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Lỗi kết nối máy chủ khi tạo đơn hàng.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      <div className="bg-white w-full max-w-5xl rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[92vh] overflow-hidden">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 flex items-center justify-center text-white shadow-md">
              <ShoppingBag className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold tracking-tight">Tạo đơn đặt món mới (POST /order/api/order)</h2>
              <p className="text-xs text-slate-300">
                Gửi yêu cầu OrderCreateRequest trực tiếp tới backend API
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: Split into Left Form + Menu Selector & Right Cart Sidebar */}
        <div className="flex-1 overflow-hidden grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-slate-200">
          {/* Left Column: Location & Menu Picker (7 cols) */}
          <div className="lg:col-span-7 p-5 overflow-y-auto space-y-5 bg-slate-50/50">
            {/* Step 1: Location & Customer Details */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                <Store className="w-4 h-4 text-blue-600" />
                <span>1. Thông tin vị trí & khách hàng</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {/* Restaurant */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Nhà hàng / Cơ sở *
                  </label>
                  <select
                    value={restaurantId}
                    onChange={(e) => handleRestaurantChange(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  >
                    {restaurants.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Floor */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Khu vực / Tầng *
                  </label>
                  <select
                    value={floorId}
                    onChange={(e) => {
                      const fid = Number(e.target.value);
                      setFloorId(fid);
                      const fTables = tables.filter((t) => t.floorId === fid);
                      if (fTables.length > 0) setTableId(fTables[0].id);
                    }}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  >
                    {availableFloors.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name || `Tầng ${f.index}`}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Table */}
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Bàn ăn *
                  </label>
                  <select
                    value={tableId}
                    onChange={(e) => setTableId(Number(e.target.value))}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                  >
                    {availableTables.map((t) => (
                      <option key={t.id} value={t.id}>
                        Bàn {t.tableNumber} ({t.status === 'OCCUPIED' ? 'Đang có khách' : 'Trống'})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* Customer Info */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Tên khách hàng
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      placeholder="VD: Anh Minh..."
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">
                    Số điện thoại
                  </label>
                  <div className="relative">
                    <Phone className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input
                      type="tel"
                      placeholder="09xxx..."
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Step 2: Food Menu Picker */}
            <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-2xs space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-2">
                  <UtensilsCrossed className="w-4 h-4 text-emerald-600" />
                  <span>2. Chọn món ăn từ thực đơn</span>
                </h3>

                {/* Search Food */}
                <div className="relative w-full sm:w-56">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="Tìm tên món..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="w-full pl-8 pr-3 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  />
                </div>
              </div>

              {/* Category Pills */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId('ALL')}
                  className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    selectedCategoryId === 'ALL'
                      ? 'bg-slate-900 text-white font-semibold'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Tất cả món
                </button>
                {categories
                  .filter((c) => c.status === 'ACTIVE')
                  .map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                        selectedCategoryId === cat.id
                          ? 'bg-blue-600 text-white font-semibold'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
              </div>

              {/* Food Items Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1">
                {filteredFoods.length === 0 ? (
                  <div className="col-span-full py-8 text-center text-xs text-slate-400">
                    Không tìm thấy món ăn phù hợp.
                  </div>
                ) : (
                  filteredFoods.map((food) => {
                    const cartItem = cartItems.find((i) => i.foodId === food.id);
                    return (
                      <div
                        key={food.id}
                        className="p-2.5 rounded-xl border border-slate-200/80 hover:border-blue-400 bg-white flex items-center justify-between gap-3 transition-all"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          {food.url ? (
                            <img
                              src={food.url}
                              alt={food.name}
                              className="w-11 h-11 rounded-lg object-cover bg-slate-100 shrink-0"
                            />
                          ) : (
                            <div className="w-11 h-11 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 shrink-0">
                              <UtensilsCrossed className="w-5 h-5" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-800 truncate">
                              {food.name}
                            </p>
                            <p className="text-xs font-semibold text-emerald-600 mt-0.5">
                              {food.price.toLocaleString('vi-VN')} đ
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => handleAddToCart(food)}
                          className={`px-2.5 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1 transition-all shrink-0 cursor-pointer ${
                            cartItem
                              ? 'bg-emerald-600 text-white shadow-2xs'
                              : 'bg-blue-50 hover:bg-blue-100 text-blue-700'
                          }`}
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>{cartItem ? `x${cartItem.quantity}` : 'Thêm'}</span>
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary & Cart Sidebar (5 cols) */}
          <div className="lg:col-span-5 p-5 flex flex-col justify-between bg-white space-y-4">
            <div>
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-2">
                  <ShoppingBag className="w-4 h-4 text-blue-600" />
                  <span>Chi tiết đơn hàng ({cartItems.reduce((a, b) => a + b.quantity, 0)} món)</span>
                </h3>
                {cartItems.length > 0 && (
                  <button
                    type="button"
                    onClick={() => setCartItems([])}
                    className="text-[11px] font-semibold text-rose-600 hover:underline"
                  >
                    Xóa tất cả
                  </button>
                )}
              </div>

              {errorMsg && (
                <div className="mt-3 p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs font-medium flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Cart List */}
              <div className="mt-3 space-y-2 max-h-72 overflow-y-auto pr-1 divide-y divide-slate-100">
                {cartItems.length === 0 ? (
                  <div className="py-12 text-center text-slate-400 space-y-2">
                    <ShoppingBag className="w-10 h-10 mx-auto text-slate-300 stroke-1" />
                    <p className="text-xs font-medium">Chưa có món ăn nào trong giỏ</p>
                    <p className="text-[11px] text-slate-400">
                      Chọn các món ăn từ danh mục bên trái để thêm vào đơn
                    </p>
                  </div>
                ) : (
                  cartItems.map((item) => (
                    <div key={item.foodId} className="pt-2 flex items-center justify-between gap-2">
                      <div className="min-w-0 flex-1">
                        <p className="text-xs font-bold text-slate-800 truncate">{item.foodName}</p>
                        <p className="text-[11px] text-slate-500">
                          {item.currentPrice.toLocaleString('vi-VN')} đ / phần
                        </p>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="flex items-center border border-slate-200 rounded-lg overflow-hidden bg-slate-50">
                          <button
                            type="button"
                            onClick={() => handleUpdateQuantity(item.foodId, -1)}
                            className="p-1 hover:bg-slate-200 text-slate-600"
                          >
                            <Minus className="w-3 h-3" />
                          </button>
                          <span className="px-2 text-xs font-bold text-slate-800 min-w-[20px] text-center">
                            {item.quantity}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleUpdateQuantity(item.foodId, 1)}
                            className="p-1 hover:bg-slate-200 text-slate-600"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>

                        <span className="text-xs font-bold text-slate-900 min-w-[75px] text-right">
                          {(item.currentPrice * item.quantity).toLocaleString('vi-VN')} đ
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Total & Action Buttons */}
            <div className="border-t border-slate-200 pt-4 space-y-3 bg-slate-50/50 -mx-5 -mb-5 p-5">
              <div className="space-y-1.5 text-xs">
                <div className="flex justify-between text-slate-500">
                  <span>Tạm tính món ăn:</span>
                  <span>{calculateTotal().toLocaleString('vi-VN')} đ</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>Phí dịch vụ / VAT (0%):</span>
                  <span>0 đ</span>
                </div>
                <div className="flex justify-between font-bold text-base text-slate-900 pt-2 border-t border-slate-200">
                  <span>Tổng cộng tiền đơn:</span>
                  <span className="text-blue-600">{calculateTotal().toLocaleString('vi-VN')} đ</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 pt-2">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 rounded-xl border border-slate-300 hover:bg-slate-100 font-semibold text-slate-700 text-xs transition-colors cursor-pointer disabled:opacity-50"
                >
                  Hủy bỏ
                </button>
                <button
                  type="button"
                  onClick={handleSubmit}
                  disabled={isSubmitting}
                  className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs transition-all shadow-md shadow-blue-500/20 flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Check className="w-4 h-4" />
                  )}
                  <span>Xác nhận gửi đơn</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
