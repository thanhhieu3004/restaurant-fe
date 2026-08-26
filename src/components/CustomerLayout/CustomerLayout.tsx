import React, { useState, useEffect } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { CustomerHeader } from './CustomerHeader';
import type { CustomerTab } from './CustomerHeader';
import { CustomerMenu } from './CustomerMenu';
import { CustomerOrdersTracker } from './CustomerOrdersTracker';
import { CustomerCartDrawer } from './CustomerCartDrawer';
import type { CartItem } from './CustomerCartDrawer';

import { useRestaurant } from '../../context/RestaurantContext';
import { useOrder } from '../../context/OrderContext';
import { useCustomer } from '../../context/CustomerContext';
import { create } from '../../services/orderApi';
import type { Food, ComboWithDetails } from '../../types/food';
import type { OrderStatus } from '../../types/order';
import type { Table, Floor, Restaurant, TableStatus } from '../../types/restaurant';
import { Loader2, AlertCircle, CheckCircle2, Clock } from 'lucide-react';
import {
  loadCartFromLocalStorage,
  saveCartToLocalStorage,
  clearCartFromLocalStorage,
} from '../../utils/cartStorage';

interface CustomerLayoutProps {
  onSwitchToAdmin: () => void;
}

export const CustomerLayout: React.FC<CustomerLayoutProps> = ({ onSwitchToAdmin: _onSwitchToAdmin }) => {
  const { restaurants, floors, tables, findTableByQrCode } = useRestaurant();
  const { addOrder } = useOrder();
  const { customers, addCustomer, adjustLoyaltyPoints } = useCustomer();

  // Route & Query Params for QR Code
  const params = useParams<{ qrCode?: string }>();
  const [searchParams] = useSearchParams();
  const rawQrCode = params.qrCode || searchParams.get('qrCode') || searchParams.get('qr');
  const cleanQrCode = (rawQrCode || '').replace(/^\$/, '').trim();

  const [activeTab, setActiveTab] = useState<CustomerTab>('menu');

  // Selected Table State
  const defaultRestaurant = restaurants[0];
  const defaultFloor = floors.find((f) => f.restaurantId === defaultRestaurant?.id) || floors[0];
  const defaultTable = tables.find((t) => t.restaurantId === defaultRestaurant?.id) || tables[0];

  const [selectedTable, setSelectedTable] = useState<{
    table: Table;
    floor: Floor;
    restaurant: Restaurant;
  } | null>(
    defaultRestaurant && defaultFloor && defaultTable
      ? { table: defaultTable, floor: defaultFloor, restaurant: defaultRestaurant }
      : null
  );

  // Sync default table if no QR code and restaurants/floors/tables finish loading
  useEffect(() => {
    if (!cleanQrCode && !selectedTable && restaurants.length > 0 && tables.length > 0) {
      const rest = restaurants[0];
      const flr = floors.find((f) => f.restaurantId === rest?.id) || floors[0];
      const tbl = tables.find((t) => t.restaurantId === rest?.id) || tables[0];
      if (rest && flr && tbl) {
        setSelectedTable({ table: tbl, floor: flr, restaurant: rest });
      }
    }
  }, [cleanQrCode, selectedTable, restaurants, floors, tables]);

  // QR API Loading & Notice States
  const [isLoadingQrTable, setIsLoadingQrTable] = useState<boolean>(false);
  const [qrNoticeMessage, setQrNoticeMessage] = useState<string | null>(null);
  const [qrErrorMessage, setQrErrorMessage] = useState<string | null>(null);

  // Store findTableByQrCode in ref to avoid effect recreation & premature cleanup
  const findTableByQrCodeRef = React.useRef(findTableByQrCode);
  useEffect(() => {
    findTableByQrCodeRef.current = findTableByQrCode;
  }, [findTableByQrCode]);

  // Ref tracking current requested QR code to avoid race conditions
  const currentQrRef = React.useRef<string | null>(null);
  const lastFetchedQrRef = React.useRef<string | null>(null);

  // Effect: Fetch table information from Backend API whenever cleanQrCode changes
  useEffect(() => {
    if (!cleanQrCode) {
      currentQrRef.current = null;
      lastFetchedQrRef.current = null;
      setIsLoadingQrTable(false);
      return;
    }

    if (lastFetchedQrRef.current === cleanQrCode) {
      return;
    }

    lastFetchedQrRef.current = cleanQrCode;
    currentQrRef.current = cleanQrCode;
    setIsLoadingQrTable(true);
    setQrErrorMessage(null);
    setQrNoticeMessage(null);

    const fetchTableInfo = async () => {
      try {
        const tableData = await findTableByQrCodeRef.current(cleanQrCode);

        // If another QR was requested in the meantime, discard
        if (currentQrRef.current !== cleanQrCode) {
          return;
        }

        if (!tableData) {
          setQrErrorMessage(`Không tìm thấy dữ liệu bàn cho mã QR: '${cleanQrCode}'`);
          setIsLoadingQrTable(false);
          return;
        }

        const restaurantName = tableData.restaurantName || `Nhà hàng ID #${tableData.restaurantId}`;
        const restaurantAddress = tableData.restaurantAddress || 'Số 42 Phố Hoàng Cầu, Đống Đa, Hà Nội';
        const floorIndex = tableData.floorIndex ?? 1;
        const floorName = `Tầng ${floorIndex}`;

        const rest: Restaurant = {
          id: tableData.restaurantId,
          name: restaurantName,
          address: restaurantAddress,
          phone: '024 3852 9999',
          status: 'ACTIVE',
          createdAt: tableData.createdAt || new Date().toISOString(),
          updatedAt: tableData.updatedAt || new Date().toISOString(),
        };

        const flr: Floor = {
          id: tableData.floorId,
          restaurantId: tableData.restaurantId,
          index: floorIndex,
          name: floorName,
          status: 'ACTIVE',
          createdAt: tableData.createdAt || new Date().toISOString(),
          updatedAt: tableData.updatedAt || new Date().toISOString(),
        };

        const tableNum =
          tableData.index !== undefined && tableData.index !== null
            ? String(tableData.index)
            : (tableData.tableNumber || '1');

        const tbl: Table = {
          id: tableData.id,
          restaurantId: tableData.restaurantId,
          floorId: tableData.floorId,
          index: tableData.index,
          tableNumber: tableNum,
          qrCode: tableData.qrCode || cleanQrCode,
          status: (tableData.status as TableStatus) || 'EMPTY',
          maxPerson: tableData.maxPerson || 4,
          createdAt: tableData.createdAt || new Date().toISOString(),
          updatedAt: tableData.updatedAt || new Date().toISOString(),
        };

        setSelectedTable({
          table: tbl,
          floor: flr,
          restaurant: rest,
        });

        setQrNoticeMessage(
          `Đã nhận thông tin bàn qua API (/restaurant/api/table/qrCode/${tableData.qrCode || cleanQrCode}): Bàn ${tbl.tableNumber} - ${flr.name} (${rest.name} - ${rest.address})`
        );
      } catch (err: any) {
        if (currentQrRef.current !== cleanQrCode) return;
        setQrErrorMessage(err?.message || `Không thể gọi API lấy thông tin bàn cho mã QR '${cleanQrCode}'`);
      } finally {
        if (currentQrRef.current === cleanQrCode) {
          setIsLoadingQrTable(false);
        }
      }
    };

    fetchTableInfo();
  }, [cleanQrCode]);

  // Cart State (Initialized from localStorage, reset if older than 1 day / 24 hours)
  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    const { items } = loadCartFromLocalStorage();
    return items;
  });
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [cartResetNotice, setCartResetNotice] = useState<boolean>(() => {
    const { wasExpired } = loadCartFromLocalStorage();
    return wasExpired;
  });

  // Save cart items & timestamp to localStorage whenever cartItems changes
  useEffect(() => {
    saveCartToLocalStorage(cartItems);
  }, [cartItems]);

  // Check cart expiration on window focus or mount
  useEffect(() => {
    const checkExpiration = () => {
      const { wasExpired } = loadCartFromLocalStorage();
      if (wasExpired) {
        setCartItems([]);
        setCartResetNotice(true);
      }
    };

    window.addEventListener('focus', checkExpiration);
    return () => {
      window.removeEventListener('focus', checkExpiration);
    };
  }, []);

  // Cart Actions
  const handleAddToCart = (food: Food, quantity = 1, notes = '') => {
    setCartItems((prev) => {
      const existingIdx = prev.findIndex((i) => i.food.id === food.id);
      if (existingIdx >= 0) {
        const updated = [...prev];
        updated[existingIdx] = {
          ...updated[existingIdx],
          quantity: updated[existingIdx].quantity + quantity,
          notes: notes || updated[existingIdx].notes,
        };
        return updated;
      } else {
        return [...prev, { food, quantity, notes }];
      }
    });
  };

  const handleAddComboToCart = (combo: ComboWithDetails) => {
    // Add all foods in combo to cart
    combo.foods.forEach((f) => {
      handleAddToCart(f, 1, `Thuộc Combo: ${combo.name}`);
    });
    setIsCartOpen(true);
  };

  const handleUpdateCartQuantity = (foodId: number, quantity: number) => {
    if (quantity <= 0) {
      handleRemoveCartItem(foodId);
    } else {
      setCartItems((prev) =>
        prev.map((i) => (i.food.id === foodId ? { ...i, quantity } : i))
      );
    }
  };

  const handleRemoveCartItem = (foodId: number) => {
    setCartItems((prev) => prev.filter((i) => i.food.id !== foodId));
  };

  const handleClearCart = () => {
    setCartItems([]);
    clearCartFromLocalStorage();
  };

  const cartTotal = cartItems.reduce(
    (sum, item) => sum + item.food.price * item.quantity,
    0
  );

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  // Submit Order directly to Backend API (OrderController.create matching order-api.md)
  const handleSubmitOrder = async (customerData: {
    customerName: string;
    customerPhone: string;
  }) => {
    if (!selectedTable) {
      throw new Error('Chưa có thông tin bàn ăn. Vui lòng quét mã QR hoặc chọn bàn trước khi đặt món.');
    }

    if (cartItems.length === 0) {
      throw new Error('Giỏ hàng trống! Vui lòng chọn ít nhất một món ăn.');
    }

    const foodsPayload = cartItems.map((item) => ({
      id: item.food.id,
      quantity: item.quantity,
      currentPrice: item.food.price,
      foodName: item.food.name,
    }));

    const totalPrice = cartItems.reduce(
      (sum, item) => sum + item.food.price * item.quantity,
      0
    );

    // Call POST /order/api/order using create method in orderApi (matching order-api.md)
    // If backend returns error (e.g. 400 Bad Request, message), error is thrown and caught by UI
    const createdOrderEntity = await create({
      customerPhone: customerData.customerPhone.trim() || '0000000000',
      customerName: customerData.customerName.trim() || 'Khách tại bàn',
      totalPrice: totalPrice,
      foods: foodsPayload,
      tableId: selectedTable.table.id,
      floorId: selectedTable.floor.id,
      restaurantId: selectedTable.restaurant.id,
    });

    if (!createdOrderEntity || !createdOrderEntity.id) {
      throw new Error('Máy chủ không trả về mã đơn hàng hợp lệ.');
    }

    const returnedOrderId = createdOrderEntity.id;

    // Accumulate loyalty points: 1 món = +1 điểm
    const totalQuantity = cartItems.reduce((sum, item) => sum + item.quantity, 0);
    const phone = customerData.customerPhone.trim();
    if (phone && totalQuantity > 0) {
      const matched = customers.find((c) => c.phone.trim() === phone);
      if (matched) {
        adjustLoyaltyPoints(
          matched.id,
          totalQuantity,
          `Tích +${totalQuantity} điểm từ đơn gọi món #${returnedOrderId} tại bàn ${selectedTable.table.tableNumber} (Quy ước: 1 món = +1 điểm)`
        );
      } else {
        addCustomer(
          {
            fullName: customerData.customerName.trim() || 'Khách tại bàn',
            phone: phone,
            status: 'ACTIVE',
          },
          totalQuantity
        );
      }
    }

    // Clear cart upon successful API creation
    clearCartFromLocalStorage();
    setCartItems([]);

    return returnedOrderId;
  };

  return (
    <div className="min-h-screen bg-[#F7F4F2] text-[#2E2825] font-sans antialiased flex flex-col">
      {/* Customer Top Header */}
      <CustomerHeader
        activeTab={activeTab}
        onSelectTab={(tab) => setActiveTab(tab)}
        selectedTable={selectedTable}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onOpenCart={() => setIsCartOpen(true)}
      />

      {cartResetNotice && (
        <div className="bg-amber-500 text-amber-950 border-b border-amber-600 px-4 py-2.5 text-xs font-bold flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2 max-w-5xl mx-auto w-full">
            <Clock className="w-4 h-4 text-amber-950 shrink-0" />
            <span>Giỏ hàng cũ từ lượt truy cập trước (quá 24 giờ) đã được tự động làm mới để đảm bảo chính xác khi gọi món tại bàn.</span>
          </div>
          <button
            type="button"
            onClick={() => setCartResetNotice(false)}
            className="text-amber-950 hover:underline text-xs font-bold cursor-pointer shrink-0 ml-2"
          >
            Đã hiểu
          </button>
        </div>
      )}

      {/* QR Code Banner Status / Alerts */}
      {isLoadingQrTable && (
        <div className="bg-blue-600 text-white px-4 py-2.5 text-xs font-bold flex items-center justify-center gap-2 shadow-inner">
          <Loader2 className="w-4 h-4 animate-spin" />
          <span>Đang gửi request API GET `/restaurant/api/table/qrCode/${cleanQrCode}` lấy thông tin bàn...</span>
        </div>
      )}

      {qrNoticeMessage && !isLoadingQrTable && (
        <div className="bg-emerald-800 text-emerald-50 border-b border-emerald-900 px-4 py-2.5 text-xs font-semibold flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2 max-w-5xl mx-auto w-full">
            <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
            <span className="truncate">{qrNoticeMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setQrNoticeMessage(null)}
            className="text-emerald-200 hover:text-white text-xs font-bold underline cursor-pointer shrink-0 ml-2"
          >
            Ẩn
          </button>
        </div>
      )}

      {qrErrorMessage && !isLoadingQrTable && (
        <div className="bg-rose-700 text-rose-50 border-b border-rose-800 px-4 py-2.5 text-xs font-semibold flex items-center justify-between shadow-xs">
          <div className="flex items-center gap-2 max-w-5xl mx-auto w-full">
            <AlertCircle className="w-4 h-4 text-rose-300 shrink-0" />
            <span className="truncate">{qrErrorMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setQrErrorMessage(null)}
            className="text-rose-200 hover:text-white text-xs font-bold underline cursor-pointer shrink-0 ml-2"
          >
            Đóng
          </button>
        </div>
      )}

      {/* Main Container View */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {activeTab === 'menu' && (
          <CustomerMenu
            cartItems={cartItems}
            onAddToCart={handleAddToCart}
            onUpdateCartQuantity={handleUpdateCartQuantity}
            onAddComboToCart={handleAddComboToCart}
          />
        )}

        {activeTab === 'orders' && (
          <CustomerOrdersTracker
            selectedTable={selectedTable}
            qrCodeParam={cleanQrCode}
            onOpenMenu={() => setActiveTab('menu')}
          />
        )}
      </main>

      {/* Floating Bottom Cart Bar for Mobile */}
      {cartCount > 0 && !isCartOpen && (
        <div className="fixed bottom-4 left-4 right-4 z-40 sm:hidden animate-slideUp">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="w-full bg-[#5C534E] hover:bg-[#4A433F] text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between font-bold text-xs cursor-pointer"
          >
            <div className="flex items-center gap-2.5">
              <span className="w-6 h-6 rounded-full bg-amber-400 text-slate-950 font-black text-xs flex items-center justify-center">
                {cartCount}
              </span>
              <span>Xem giỏ hàng ({cartCount} món)</span>
            </div>

            <span className="text-sm font-black">
              {new Intl.NumberFormat('vi-VN', {
                style: 'currency',
                currency: 'VND',
              }).format(cartTotal)}
            </span>
          </button>
        </div>
      )}

      {/* Slide-over Cart Drawer */}
      <CustomerCartDrawer
        isOpen={isCartOpen}
        onClose={() => setIsCartOpen(false)}
        items={cartItems}
        onUpdateQuantity={handleUpdateCartQuantity}
        onRemoveItem={handleRemoveCartItem}
        onClearCart={handleClearCart}
        selectedTable={selectedTable}
        onSubmitOrder={handleSubmitOrder}
      />
    </div>
  );
};
