import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type {
  Order,
  OrderDetail,
  OrderStatus,
  OrderDetailStatus,
  OrderWithDetails,
  FoodOrder,
  FoodOrderDetail,
  FoodOrderStatus,
  DetailStatus,
  FoodOrderWithDetails,
} from '../types/order';
import {
  canTransitionOrderStatus,
  canTransitionOrderDetailStatus,
  canTransitionFoodOrderStatus,
  canTransitionDetailStatus,
} from '../types/order';
import { useRestaurant } from './RestaurantContext';
import {
  cookFoodApi,
  soldOutFoodApi,
  cancelFoodApi,
  fetchFoodOrdersByRestaurantApi,
} from '../services/kitchenApi';

interface OrderContextType {
  orders: Order[];
  orderDetails: OrderDetail[];

  // FoodOrder & FoodOrderDetail Entities (Quản lý đơn bếp nấu)
  foodOrders: FoodOrder[];
  foodOrderDetails: FoodOrderDetail[];

  // Order Actions
  addOrder: (
    orderData: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'totalPrice'>,
    items: Array<{ foodId: number; foodName: string; currentPrice: number; quantity: number }>
  ) => Order;

  updateOrderStatus: (
    orderId: number,
    newStatus: OrderStatus
  ) => { success: boolean; message?: string };

  updateOrderDetailStatus: (
    orderId: number,
    foodId: number,
    newStatus: OrderDetailStatus
  ) => { success: boolean; message?: string };

  addItemsToOrder: (
    orderId: number,
    items: Array<{ foodId: number; foodName: string; currentPrice: number; quantity: number }>
  ) => { success: boolean; message?: string };

  removeOrderDetailItem: (
    orderId: number,
    foodId: number
  ) => { success: boolean; message?: string };

  // FoodOrder Actions (Kitchen Management)
  addFoodOrder: (
    orderData: {
      tableId: number;
      floorId: number;
      restaurantId: number;
      orderId: number;
      orderCreatedAt?: string;
    },
    items: Array<{ foodId: number; foodName: string; price: number; quantity: number }>
  ) => FoodOrder;

  updateFoodOrderStatus: (
    foodOrderId: number,
    newStatus: FoodOrderStatus
  ) => { success: boolean; message?: string };

  updateFoodOrderDetailStatus: (
    foodOrderId: number,
    foodId: number,
    newStatus: DetailStatus
  ) => Promise<{ success: boolean; message?: string }>;

  batchUpdateFoodOrderDetails: (
    foodOrderId: number,
    newStatus: DetailStatus
  ) => { success: boolean; message?: string };

  refreshFoodOrdersByRestaurant: (restaurantId: number) => Promise<void>;

  // Helper Queries
  getOrderWithDetails: (orderId: number) => OrderWithDetails | undefined;
  getOrdersByRestaurant: (restaurantId: number) => OrderWithDetails[];
  getOrdersByTable: (tableId: number) => OrderWithDetails[];

  getFoodOrderWithDetails: (foodOrderId: number) => FoodOrderWithDetails | undefined;
  getFoodOrdersByRestaurant: (restaurantId: number) => FoodOrderWithDetails[];

  // Utility
  resetToDefaultOrderData: () => void;
}

const OrderContext = createContext<OrderContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY_ORDERS = 'restaurant_os_orders_v1';
const LOCAL_STORAGE_KEY_ORDER_DETAILS = 'restaurant_os_order_details_v1';
const LOCAL_STORAGE_KEY_FOOD_ORDERS = 'restaurant_os_food_orders_v1';
const LOCAL_STORAGE_KEY_FOOD_ORDER_DETAILS = 'restaurant_os_food_order_details_v1';

export const OrderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { restaurants, floors, tables, updateTableStatus } = useRestaurant();

  const [orders, setOrders] = useState<Order[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_ORDERS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [orderDetails, setOrderDetails] = useState<OrderDetail[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_ORDER_DETAILS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [foodOrders, setFoodOrders] = useState<FoodOrder[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_FOOD_ORDERS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [foodOrderDetails, setFoodOrderDetails] = useState<FoodOrderDetail[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_FOOD_ORDER_DETAILS);
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Save to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_ORDERS, JSON.stringify(orders));
    } catch (e) {
      console.error(e);
    }
  }, [orders]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_ORDER_DETAILS, JSON.stringify(orderDetails));
    } catch (e) {
      console.error(e);
    }
  }, [orderDetails]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_FOOD_ORDERS, JSON.stringify(foodOrders));
    } catch (e) {
      console.error(e);
    }
  }, [foodOrders]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_FOOD_ORDER_DETAILS, JSON.stringify(foodOrderDetails));
    } catch (e) {
      console.error(e);
    }
  }, [foodOrderDetails]);

  // Helper Enrich Queries
  const getOrderWithDetails = (orderId: number): OrderWithDetails | undefined => {
    const order = orders.find((o) => o.id === orderId);
    if (!order) return undefined;

    const details = orderDetails.filter((d) => d.orderId === orderId);
    const table = tables.find((t) => t.id === order.tableId);
    const floor = floors.find((f) => f.id === order.floorId);
    const restaurant = restaurants.find((r) => r.id === order.restaurantId);

    return {
      ...order,
      details,
      tableName: table ? `Bàn ${table.tableNumber}` : `Bàn #${order.tableId}`,
      floorName: floor ? floor.name : `Tầng #${order.floorId}`,
      restaurantName: restaurant ? restaurant.name : `Cơ sở #${order.restaurantId}`,
    };
  };

  const getFoodOrderWithDetails = (foodOrderId: number): FoodOrderWithDetails | undefined => {
    const fo = foodOrders.find((f) => f.id === foodOrderId);
    if (!fo) return undefined;

    const details = foodOrderDetails.filter((d) => d.foodOrderId === foodOrderId);
    const table = tables.find((t) => t.id === fo.tableId);
    const floor = floors.find((f) => f.id === fo.floorId);
    const restaurant = restaurants.find((r) => r.id === fo.restaurantId);
    const parentOrder = orders.find((o) => o.id === fo.orderId);

    return {
      ...fo,
      details,
      tableName: table ? `Bàn ${table.tableNumber}` : `Bàn #${fo.tableId}`,
      floorName: floor ? floor.name : `Tầng #${fo.floorId}`,
      restaurantName: restaurant ? restaurant.name : `Cơ sở #${fo.restaurantId}`,
      customerName: parentOrder?.customerName || 'Khách tại bàn',
      customerPhone: parentOrder?.customerPhone || '',
    };
  };

  const getOrdersByRestaurant = (restaurantId: number): OrderWithDetails[] => {
    return orders
      .filter((o) => o.restaurantId === restaurantId)
      .map((o) => getOrderWithDetails(o.id)!)
      .filter(Boolean);
  };

  const getFoodOrdersByRestaurant = (restaurantId: number): FoodOrderWithDetails[] => {
    return foodOrders
      .filter((fo) => fo.restaurantId === restaurantId)
      .map((fo) => getFoodOrderWithDetails(fo.id)!)
      .filter(Boolean);
  };

  const getOrdersByTable = (tableId: number): OrderWithDetails[] => {
    return orders
      .filter((o) => o.tableId === tableId)
      .map((o) => getOrderWithDetails(o.id)!)
      .filter(Boolean);
  };

  // Add FoodOrder (Bếp nấu)
  const addFoodOrder = (
    orderData: {
      tableId: number;
      floorId: number;
      restaurantId: number;
      orderId: number;
      orderCreatedAt?: string;
    },
    items: Array<{ foodId: number; foodName: string; price: number; quantity: number }>
  ): FoodOrder => {
    const now = new Date().toISOString();
    const newFoodOrderId = Math.floor(5000 + Math.random() * 4000);

    const newFoodOrder: FoodOrder = {
      id: newFoodOrderId,
      status: 'WAITING',
      tableId: orderData.tableId,
      floorId: orderData.floorId,
      restaurantId: orderData.restaurantId,
      orderId: orderData.orderId,
      orderCreatedAt: orderData.orderCreatedAt || now,
      createdAt: now,
      updatedAt: now,
    };

    const newDetails: FoodOrderDetail[] = items.map((item) => ({
      foodOrderId: newFoodOrderId,
      foodId: item.foodId,
      foodName: item.foodName,
      quantity: item.quantity,
      price: item.price,
      status: 'WAITING',
    }));

    setFoodOrders((prev) => [newFoodOrder, ...prev]);
    setFoodOrderDetails((prev) => [...prev, ...newDetails]);

    return newFoodOrder;
  };

  // Add Order (also triggers a FoodOrder for kitchen)
  const addOrder = (
    orderData: Omit<Order, 'id' | 'createdAt' | 'updatedAt' | 'totalPrice'>,
    items: Array<{ foodId: number; foodName: string; currentPrice: number; quantity: number }>
  ): Order => {
    const now = new Date().toISOString();
    const newOrderId = Math.floor(1000 + Math.random() * 9000);

    const calculatedTotalPrice = items.reduce(
      (sum, item) => sum + item.currentPrice * item.quantity,
      0
    );

    const newOrder: Order = {
      ...orderData,
      id: newOrderId,
      totalPrice: calculatedTotalPrice,
      createdAt: now,
      updatedAt: now,
    };

    const newDetails: OrderDetail[] = items.map((item) => ({
      orderId: newOrderId,
      foodId: item.foodId,
      quantity: item.quantity,
      foodName: item.foodName,
      currentPrice: item.currentPrice,
      status: 'COOKING',
    }));

    setOrders((prev) => [newOrder, ...prev]);
    setOrderDetails((prev) => [...prev, ...newDetails]);

    // Automatically update Table Status to OCCUPIED
    if (orderData.tableId) {
      updateTableStatus(orderData.tableId, 'OCCUPIED');
    }

    // Automatically dispatch a FoodOrder ticket for Kitchen Management
    addFoodOrder(
      {
        tableId: orderData.tableId,
        floorId: orderData.floorId,
        restaurantId: orderData.restaurantId,
        orderId: newOrderId,
        orderCreatedAt: now,
      },
      items.map((i) => ({
        foodId: i.foodId,
        foodName: i.foodName,
        price: i.currentPrice,
        quantity: i.quantity,
      }))
    );

    return newOrder;
  };

  // Update Order Status with strict validation according to backend transition logic
  const updateOrderStatus = (
    orderId: number,
    newStatus: OrderStatus
  ): { success: boolean; message?: string } => {
    const targetOrder = orders.find((o) => o.id === orderId);
    if (!targetOrder) {
      return { success: false, message: 'Không tìm thấy đơn hàng!' };
    }

    if (targetOrder.status === newStatus) {
      return { success: true };
    }

    if (!canTransitionOrderStatus(targetOrder.status, newStatus)) {
      return {
        success: false,
        message: `Không thể chuyển trạng thái đơn hàng từ '${targetOrder.status}' sang '${newStatus}'. Vui lòng tuân thủ quy trình xử lý đơn!`,
      };
    }

    const now = new Date().toISOString();
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status: newStatus, updatedAt: now } : o))
    );

    if (newStatus === 'COMPLETED') {
      updateTableStatus(targetOrder.tableId, 'DIRTY');
    } else if (newStatus === 'CANCELED') {
      updateTableStatus(targetOrder.tableId, 'EMPTY');

      setOrderDetails((prev) =>
        prev.map((d) => (d.orderId === orderId ? { ...d, status: 'CANCELED' } : d))
      );
    }

    return { success: true };
  };

  // Update Order Detail Status
  const updateOrderDetailStatus = (
    orderId: number,
    foodId: number,
    newStatus: OrderDetailStatus
  ): { success: boolean; message?: string } => {
    const detail = orderDetails.find((d) => d.orderId === orderId && d.foodId === foodId);
    if (!detail) {
      return { success: false, message: 'Không tìm thấy món trong đơn hàng!' };
    }

    if (detail.status === newStatus) {
      return { success: true };
    }

    if (!canTransitionOrderDetailStatus(detail.status, newStatus)) {
      return {
        success: false,
        message: `Không thể chuyển trạng thái món ăn từ '${detail.status}' sang '${newStatus}'.`,
      };
    }

    setOrderDetails((prev) =>
      prev.map((d) =>
        d.orderId === orderId && d.foodId === foodId ? { ...d, status: newStatus } : d
      )
    );

    return { success: true };
  };

  // FoodOrder Status update
  const updateFoodOrderStatus = (
    foodOrderId: number,
    newStatus: FoodOrderStatus
  ): { success: boolean; message?: string } => {
    const fo = foodOrders.find((f) => f.id === foodOrderId);
    if (!fo) {
      return { success: false, message: 'Không tìm thấy đơn bếp!' };
    }

    if (fo.status === newStatus) {
      return { success: true };
    }

    if (!canTransitionFoodOrderStatus(fo.status, newStatus)) {
      return {
        success: false,
        message: `Không thể chuyển trạng thái đơn bếp từ '${fo.status}' sang '${newStatus}'.`,
      };
    }

    const now = new Date().toISOString();
    setFoodOrders((prev) =>
      prev.map((f) => (f.id === foodOrderId ? { ...f, status: newStatus, updatedAt: now } : f))
    );

    return { success: true };
  };

  // Load / refresh food orders by restaurant from backend API (GET /kitchen/api/food-order/restaurant/{restaurantId})
  const refreshFoodOrdersByRestaurant = useCallback(async (restaurantId: number) => {
    if (!restaurantId) return;
    const result = await fetchFoodOrdersByRestaurantApi(restaurantId);
    if (result.success && result.data) {
      const dtos = result.data;
      const newFoodOrders: FoodOrder[] = [];
      const newFoodOrderDetails: FoodOrderDetail[] = [];

      dtos.forEach((dto) => {
        newFoodOrders.push({
          id: dto.id,
          status: dto.status,
          tableId: dto.tableId,
          floorId: dto.floorId,
          restaurantId: dto.restaurantId,
          orderId: dto.orderId,
          orderCreatedAt: dto.createdAt || new Date().toISOString(),
          createdAt: dto.createdAt || new Date().toISOString(),
          updatedAt: dto.updatedAt || new Date().toISOString(),
        });

        dto.lDetailDtos?.forEach((detail, idx) => {
          newFoodOrderDetails.push({
            foodOrderId: dto.id,
            foodId: detail.foodId || idx + 1,
            foodName: detail.foodName,
            quantity: detail.quantity,
            price: detail.price || 0,
            status: detail.status,
          });
        });
      });

      setFoodOrders((prev) => {
        const otherResOrders = prev.filter((fo) => fo.restaurantId !== restaurantId);
        return [...otherResOrders, ...newFoodOrders];
      });

      setFoodOrderDetails((prev) => {
        const newFoIds = new Set(newFoodOrders.map((fo) => fo.id));
        const otherDetails = prev.filter((d) => !newFoIds.has(d.foodOrderId));
        return [...otherDetails, ...newFoodOrderDetails];
      });
    }
  }, []);

  // FoodOrderDetail Status update with API calls (cook, sold-out, cancel) and auto-check if all details are processed
  const updateFoodOrderDetailStatus = async (
    foodOrderId: number,
    foodId: number,
    newStatus: DetailStatus
  ): Promise<{ success: boolean; message?: string }> => {
    const detail = foodOrderDetails.find(
      (d) => d.foodOrderId === foodOrderId && d.foodId === foodId
    );
    if (!detail) {
      return { success: false, message: 'Không tìm thấy món ăn trong đơn bếp!' };
    }

    if (detail.status === newStatus) {
      return { success: true };
    }

    if (!canTransitionDetailStatus(detail.status, newStatus)) {
      return {
        success: false,
        message: `Không thể chuyển trạng thái món bếp từ '${detail.status}' sang '${newStatus}'.`,
      };
    }

    const targetFo = foodOrders.find((fo) => fo.id === foodOrderId);
    const orderId = targetFo ? targetFo.orderId : 1;

    let apiResult: { success: boolean; message?: string; error?: string } = { success: true };

    if (newStatus === 'COOKED') {
      apiResult = await cookFoodApi(foodOrderId, foodId, orderId);
    } else if (newStatus === 'SOLD_OUT') {
      apiResult = await soldOutFoodApi(foodOrderId, foodId, orderId);
    } else if (newStatus === 'CANCELLED') {
      apiResult = await cancelFoodApi(foodOrderId, foodId, orderId);
    }

    if (!apiResult.success) {
      return {
        success: false,
        message: apiResult.error || apiResult.message || 'Lỗi khi cập nhật trạng thái món với máy chủ.',
      };
    }

    setFoodOrderDetails((prev) => {
      const updated = prev.map((d) =>
        d.foodOrderId === foodOrderId && d.foodId === foodId ? { ...d, status: newStatus } : d
      );

      // Check auto transition for parent FoodOrder
      const siblingDetails = updated.filter((d) => d.foodOrderId === foodOrderId);
      const hasWaiting = siblingDetails.some((d) => d.status === 'WAITING');

      if (!hasWaiting) {
        // Automatically set parent FoodOrder status to COMPLETED
        const now = new Date().toISOString();
        setFoodOrders((foPrev) =>
          foPrev.map((f) =>
            f.id === foodOrderId && f.status === 'WAITING'
              ? { ...f, status: 'COMPLETED', updatedAt: now }
              : f
          )
        );
      }

      return updated;
    });

    return { success: true, message: apiResult.message };
  };

  // Batch update food order details in a single ticket
  const batchUpdateFoodOrderDetails = (
    foodOrderId: number,
    newStatus: DetailStatus
  ): { success: boolean; message?: string } => {
    const targetDetails = foodOrderDetails.filter((d) => d.foodOrderId === foodOrderId);
    if (targetDetails.length === 0) {
      return { success: false, message: 'Không có món ăn nào trong đơn bếp này!' };
    }

    setFoodOrderDetails((prev) =>
      prev.map((d) => (d.foodOrderId === foodOrderId ? { ...d, status: newStatus } : d))
    );

    const now = new Date().toISOString();
    setFoodOrders((prev) =>
      prev.map((f) =>
        f.id === foodOrderId && f.status === 'WAITING'
          ? { ...f, status: 'COMPLETED', updatedAt: now }
          : f
      )
    );

    return { success: true };
  };

  // Add items to existing open order
  const addItemsToOrder = (
    orderId: number,
    items: Array<{ foodId: number; foodName: string; currentPrice: number; quantity: number }>
  ): { success: boolean; message?: string } => {
    const targetOrder = orders.find((o) => o.id === orderId);
    if (!targetOrder) {
      return { success: false, message: 'Không tìm thấy đơn hàng!' };
    }

    if (targetOrder.status === 'COMPLETED' || targetOrder.status === 'CANCELED') {
      return {
        success: false,
        message: 'Đơn hàng đã hoàn thành hoặc đã bị hủy, không thể thêm món!',
      };
    }

    const now = new Date().toISOString();
    const addedTotal = items.reduce((sum, item) => sum + item.currentPrice * item.quantity, 0);

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              totalPrice: o.totalPrice + addedTotal,
              updatedAt: now,
            }
          : o
      )
    );

    // Merge or add items in details
    setOrderDetails((prev) => {
      const updated = [...prev];
      items.forEach((item) => {
        const existingIndex = updated.findIndex(
          (d) => d.orderId === orderId && d.foodId === item.foodId
        );
        if (existingIndex >= 0) {
          updated[existingIndex] = {
            ...updated[existingIndex],
            quantity: updated[existingIndex].quantity + item.quantity,
          };
        } else {
          updated.push({
            orderId,
            foodId: item.foodId,
            quantity: item.quantity,
            foodName: item.foodName,
            currentPrice: item.currentPrice,
            status: 'COOKING',
          });
        }
      });
      return updated;
    });

    // Also dispatch an additional FoodOrder ticket for Kitchen
    addFoodOrder(
      {
        tableId: targetOrder.tableId,
        floorId: targetOrder.floorId,
        restaurantId: targetOrder.restaurantId,
        orderId: targetOrder.id,
        orderCreatedAt: targetOrder.createdAt,
      },
      items.map((i) => ({
        foodId: i.foodId,
        foodName: i.foodName,
        price: i.currentPrice,
        quantity: i.quantity,
      }))
    );

    return { success: true };
  };

  // Remove detail item from order
  const removeOrderDetailItem = (
    orderId: number,
    foodId: number
  ): { success: boolean; message?: string } => {
    const detail = orderDetails.find((d) => d.orderId === orderId && d.foodId === foodId);
    if (!detail) {
      return { success: false, message: 'Không tìm thấy món để xóa!' };
    }

    const itemTotal = detail.currentPrice * detail.quantity;
    const now = new Date().toISOString();

    setOrderDetails((prev) =>
      prev.filter((d) => !(d.orderId === orderId && d.foodId === foodId))
    );

    setOrders((prev) =>
      prev.map((o) =>
        o.id === orderId
          ? {
              ...o,
              totalPrice: Math.max(0, o.totalPrice - itemTotal),
              updatedAt: now,
            }
          : o
      )
    );

    return { success: true };
  };

  const resetToDefaultOrderData = () => {
    setOrders([]);
    setOrderDetails([]);
    setFoodOrders([]);
    setFoodOrderDetails([]);
    localStorage.removeItem(LOCAL_STORAGE_KEY_ORDERS);
    localStorage.removeItem(LOCAL_STORAGE_KEY_ORDER_DETAILS);
    localStorage.removeItem(LOCAL_STORAGE_KEY_FOOD_ORDERS);
    localStorage.removeItem(LOCAL_STORAGE_KEY_FOOD_ORDER_DETAILS);
  };

  return (
    <OrderContext.Provider
      value={{
        orders,
        orderDetails,
        foodOrders,
        foodOrderDetails,
        addOrder,
        updateOrderStatus,
        updateOrderDetailStatus,
        addFoodOrder,
        updateFoodOrderStatus,
        updateFoodOrderDetailStatus,
        batchUpdateFoodOrderDetails,
        refreshFoodOrdersByRestaurant,
        addItemsToOrder,
        removeOrderDetailItem,
        getOrderWithDetails,
        getOrdersByRestaurant,
        getOrdersByTable,
        getFoodOrderWithDetails,
        getFoodOrdersByRestaurant,
        resetToDefaultOrderData,
      }}
    >
      {children}
    </OrderContext.Provider>
  );
};

export const useOrder = () => {
  const context = useContext(OrderContext);
  if (!context) {
    throw new Error('useOrder must be used within an OrderProvider');
  }
  return context;
};

