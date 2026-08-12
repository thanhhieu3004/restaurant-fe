import React, { useState } from 'react';
import { CustomerHeader } from './CustomerHeader';
import type { CustomerTab } from './CustomerHeader';
import { CustomerMenu } from './CustomerMenu';
import { CustomerOrdersTracker } from './CustomerOrdersTracker';
import { CustomerReservation } from './CustomerReservation';
import { CustomerLoyaltyPortal } from './CustomerLoyaltyPortal';
import { CustomerCartDrawer } from './CustomerCartDrawer';
import type { CartItem } from './CustomerCartDrawer';
import { TableSelectorModal } from './TableSelectorModal';

import { useRestaurant } from '../../context/RestaurantContext';
import { useOrder } from '../../context/OrderContext';
import type { Food, ComboWithDetails } from '../../types/food';
import type { Table, Floor, Restaurant } from '../../types/restaurant';

interface CustomerLayoutProps {
  onSwitchToAdmin: () => void;
}

export const CustomerLayout: React.FC<CustomerLayoutProps> = ({ onSwitchToAdmin }) => {
  const { restaurants, floors, tables } = useRestaurant();
  const { addOrder } = useOrder();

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

  // Cart State
  const [cartItems, setCartItems] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState<boolean>(false);
  const [isTableSelectorOpen, setIsTableSelectorOpen] = useState<boolean>(false);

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
  };

  const cartTotal = cartItems.reduce(
    (sum, item) => sum + item.food.price * item.quantity,
    0
  );

  const cartCount = cartItems.reduce((sum, item) => sum + item.quantity, 0);

  // Submit Order directly to OrderContext
  const handleSubmitOrder = async (customerData: {
    customerName: string;
    customerPhone: string;
    note: string;
  }) => {
    if (!selectedTable) return;

    const orderItems = cartItems.map((item) => ({
      foodId: item.food.id,
      foodName: item.food.name,
      currentPrice: item.food.price,
      quantity: item.quantity,
    }));

    const created = addOrder(
      {
        customerName: customerData.customerName,
        customerPhone: customerData.customerPhone,
        tableId: selectedTable.table.id,
        floorId: selectedTable.floor.id,
        restaurantId: selectedTable.restaurant.id,
        status: 'WAITING',
      },
      orderItems
    );

    return created.id;
  };

  return (
    <div className="min-h-screen bg-slate-100/70 text-slate-900 font-sans antialiased flex flex-col">
      {/* Customer Top Header */}
      <CustomerHeader
        activeTab={activeTab}
        onSelectTab={(tab) => setActiveTab(tab)}
        selectedTable={selectedTable}
        onOpenTableSelector={() => setIsTableSelectorOpen(true)}
        cartCount={cartCount}
        cartTotal={cartTotal}
        onOpenCart={() => setIsCartOpen(true)}
        onSwitchToAdmin={onSwitchToAdmin}
      />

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
            onOpenMenu={() => setActiveTab('menu')}
            onOpenTableSelector={() => setIsTableSelectorOpen(true)}
          />
        )}

        {activeTab === 'reservation' && <CustomerReservation />}

        {activeTab === 'loyalty' && <CustomerLoyaltyPortal />}
      </main>

      {/* Floating Bottom Cart Bar for Mobile */}
      {cartCount > 0 && !isCartOpen && (
        <div className="fixed bottom-4 left-4 right-4 z-40 sm:hidden animate-slideUp">
          <button
            type="button"
            onClick={() => setIsCartOpen(true)}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white p-4 rounded-2xl shadow-2xl flex items-center justify-between font-bold text-xs cursor-pointer"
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
        onOpenTableSelector={() => setIsTableSelectorOpen(true)}
        onSubmitOrder={handleSubmitOrder}
      />

      {/* Table & QR Selector Modal */}
      <TableSelectorModal
        isOpen={isTableSelectorOpen}
        onClose={() => setIsTableSelectorOpen(false)}
        selectedTableId={selectedTable?.table.id || null}
        onSelectTable={(table, floor, restaurant) => {
          setSelectedTable({ table, floor, restaurant });
        }}
      />
    </div>
  );
};
