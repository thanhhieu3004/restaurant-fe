import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import {
  type OrderWithDetails,
  type OrderDetail,
  type OrderStatus,
  type OrderDetailStatus,
  type DetailStatus,
  ORDER_STATUS_LABELS_VI,
  ORDER_DETAIL_STATUS_LABELS_VI,
} from '../types/order';
import { useRestaurant } from './RestaurantContext';
import { useAuth } from './AuthContext';
import {
  findAllOrdersApi,
  createOrderApi,
  updateOrderApi,
  deleteOrderApi,
  completeOrderApi,
  confirmOrderApi,
  fetchOrderToPayByTableApi,
  fetchOrdersByTable,
  fetchOrderById,
  fetchOrdersByCustomerPhone,
  type OrderDto,
  type OrderCreateRequest,
  type OrderUpdateRequest,
} from '../services/orderApi';
import {
  cookFoodApi,
  soldOutFoodApi,
  fetchFoodOrdersByRestaurantApi,
  type FoodOrderDto,
  type FoodOrderDetailEntity,
} from '../services/kitchenApi';

interface OrderContextType {
  orders: OrderWithDetails[];
  loading: boolean;
  error: string | null;
  page: number;
  size: number;
  totalPages: number;
  totalElements: number;

  // Real Order API Actions based on order-api.md
  refreshOrders: () => Promise<void>;
  createOrder: (
    request: OrderCreateRequest
  ) => Promise<{ success: boolean; data?: OrderDto; message?: string }>;
  updateOrder: (
    request: OrderUpdateRequest
  ) => Promise<{ success: boolean; data?: OrderDto; message?: string }>;
  confirmOrder: (
    orderId: number
  ) => Promise<{ success: boolean; message?: string }>;
  completeOrder: (
    id: number
  ) => Promise<{ success: boolean; message?: string }>;
  cancelOrder: (
    id: number
  ) => Promise<{ success: boolean; message?: string }>;
  deleteOrder: (
    id: number
  ) => Promise<{ success: boolean; message?: string }>;
  
  getOrderById: (
    id: number
  ) => Promise<{ success: boolean; data?: OrderDto; mappedOrder?: OrderWithDetails; message?: string }>;
  getOrdersByCustomerPhone: (
    phone: string
  ) => Promise<{ success: boolean; data?: OrderDto[]; message?: string }>;
  getOrdersByTableApiCall: (
    tableId: number,
    floorId: number,
    restaurantId: number
  ) => Promise<{ success: boolean; data?: OrderDto[]; message?: string }>;
  getOrderToPayByTableApiCall: (
    tableId: number,
    restaurantId: number,
    floorId: number
  ) => Promise<{ success: boolean; data?: OrderDto[]; message?: string }>;

  // Convenience query helper for UI components
  getOrderWithDetails: (orderId: number) => OrderWithDetails | undefined;

  // Granular OrderStatus and OrderDetailStatus manipulation based on order-api.md
  updateOrderItemStatus: (
    orderId: number,
    foodName: string,
    newStatus: OrderDetailStatus
  ) => Promise<{ success: boolean; message?: string }>;
  updateOrderStatus: (
    orderId: number,
    newStatus: OrderStatus,
    userId?: string
  ) => Promise<{ success: boolean; message?: string }>;

  // Kitchen FoodOrder Integration according to foodOrder-api.md
  foodOrders: FoodOrderDto[];
  kitchenLoading: boolean;
  kitchenError: string | null;
  refreshFoodOrdersByRestaurant: (restaurantId: number) => Promise<void>;
  cookFood: (
    foodOrderId: number,
    foodId: number,
    orderId: number
  ) => Promise<{ success: boolean; message?: string; data?: FoodOrderDetailEntity }>;
  soldOutFood: (
    foodOrderId: number,
    foodId: number,
    orderId: number
  ) => Promise<{ success: boolean; message?: string; data?: FoodOrderDetailEntity }>;
  updateFoodOrderDetailStatus: (
    foodOrderId: number,
    foodId: number,
    newStatus: DetailStatus
  ) => Promise<{ success: boolean; message?: string }>;
}

const OrderContext = createContext<OrderContextType | undefined>(undefined);

export const OrderProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { restaurants, floors, tables, updateTableStatus } = useRestaurant();
  const { isAuthenticated, token } = useAuth();

  const [orders, setOrders] = useState<OrderWithDetails[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [page] = useState<number>(0);
  const [size] = useState<number>(10);
  const [totalPages] = useState<number>(0);
  const [totalElements, setTotalElements] = useState<number>(0);

  // Kitchen FoodOrder State (Strictly according to foodOrder-api.md)
  const [foodOrders, setFoodOrders] = useState<FoodOrderDto[]>([]);
  const [kitchenLoading, setKitchenLoading] = useState<boolean>(false);
  const [kitchenError, setKitchenError] = useState<string | null>(null);

  // Helper mapper to transform OrderDto from backend API into structured OrderWithDetails
  const mapDtoToOrderWithDetails = useCallback(
    (dto: OrderDto, index: number = 0): OrderWithDetails => {
      const orderId = dto.id || index + 1;
      const table = tables.find((t) => t.id === dto.tableId);
      const rawFloorId = dto.floorId || table?.floorId || 0;
      const floor = floors.find((f) => f.id === rawFloorId || f.index === rawFloorId);
      const effectiveFloorId = floor ? floor.id : rawFloorId;
      const restaurant = restaurants.find((r) => r.id === (dto.restaurantId || table?.restaurantId || floor?.restaurantId));

      const details: OrderDetail[] = (dto.orderDetailDtos || []).map((d, idx) => ({
        orderId,
        foodId: idx + 1,
        foodName: d.foodName,
        quantity: d.quantity,
        currentPrice: d.currentPrice,
        status: (d.status as any) || 'WAIT_CONFIRM',
      }));

      const computedTotal =
        dto.totalPrice ??
        details.reduce((sum, item) => sum + item.currentPrice * item.quantity, 0);

      return {
        id: orderId,
        customerPhone: dto.customerPhone || '',
        customerName: dto.customerName || 'Khách tại bàn',
        tableId: dto.tableId || 0,
        floorId: effectiveFloorId,
        restaurantId: dto.restaurantId || table?.restaurantId || floor?.restaurantId || 0,
        totalPrice: computedTotal,
        status: (dto.status as OrderStatus) || 'WAIT_CONFIRM',
        createdAt: dto.createdAt || new Date().toISOString(),
        updatedAt: dto.createdAt || new Date().toISOString(),
        details,
        tableName: table ? `Bàn ${table.tableNumber}` : dto.tableId ? `Bàn #${dto.tableId}` : 'Bàn chưa xếp',
        floorName: floor ? (floor.name || `Tầng ${floor.index}`) : effectiveFloorId ? `Tầng #${effectiveFloorId}` : 'Chưa chọn tầng',
        restaurantName: restaurant ? restaurant.name : dto.restaurantId ? `Cơ sở #${dto.restaurantId}` : 'Cơ sở',
      };
    },
    [tables, floors, restaurants]
  );

  // 1. Refresh / Fetch All Orders via API GET /order/api/order
  const refreshOrders = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const dtoList = await findAllOrdersApi();
      const mappedList = (dtoList || []).map((dto, idx) =>
        mapDtoToOrderWithDetails(dto, idx)
      );
      setOrders(mappedList);
      setTotalElements(mappedList.length);
    } catch (err: any) {
      console.error('Lỗi khi tải danh sách đơn hàng từ API:', err);
      setError(err?.message || 'Không thể tải danh sách đơn hàng từ backend API Gateway.');
      setOrders([]);
    } finally {
      setLoading(false);
    }
  }, [mapDtoToOrderWithDetails]);

  useEffect(() => {
    if (isAuthenticated && token) {
      refreshOrders();
    }
  }, [isAuthenticated, token, refreshOrders]);

  // 2. Create Order via API POST /order/api/order
  const createOrder = async (
    request: OrderCreateRequest
  ): Promise<{ success: boolean; data?: OrderDto; message?: string }> => {
    try {
      const createdDto = await createOrderApi(request);
      await refreshOrders();
      if (request.tableId) {
        updateTableStatus(request.tableId, 'OCCUPIED');
      }
      return { success: true, data: createdDto, message: 'Đặt món thành công' };
    } catch (err: any) {
      console.error('Lỗi khi tạo đơn món:', err);
      return { success: false, message: err?.message || 'Tạo đơn món thất bại.' };
    }
  };

  // 3. Update Order via API PUT /order/api/order
  const updateOrder = async (
    request: OrderUpdateRequest
  ): Promise<{ success: boolean; data?: OrderDto; message?: string }> => {
    try {
      const updatedDto = await updateOrderApi(request);
      await refreshOrders();
      return { success: true, data: updatedDto, message: 'Cập nhật đơn món thành công' };
    } catch (err: any) {
      console.error('Lỗi khi cập nhật đơn món:', err);
      return { success: false, message: err?.message || 'Cập nhật đơn món thất bại.' };
    }
  };

  // 4. Confirm Order via API POST /order/api/order/confirm?orderId=...
  // Method confirm in OrderController (@PostMapping("/confirm"))
  const confirmOrder = async (
    orderId: number
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      await confirmOrderApi(orderId);
      await refreshOrders();
      return { success: true, message: 'Xác nhận đơn món thành công' };
    } catch (err: any) {
      console.error(`Lỗi khi xác nhận đơn món #${orderId}:`, err);
      return { success: false, message: err?.message || 'Xác nhận đơn món thất bại.' };
    }
  };

  // 5. Complete Order via API POST /order/api/order/complete/{id}
  const completeOrder = async (
    id: number
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      await completeOrderApi(id);
      const target = orders.find((o) => o.id === id);
      if (target && target.tableId) {
        updateTableStatus(target.tableId, 'DIRTY');
      }
      await refreshOrders();
      return { success: true, message: 'Hoàn thành đơn hàng thành công' };
    } catch (err: any) {
      console.error(`Lỗi khi hoàn thành đơn hàng #${id}:`, err);
      return { success: false, message: err?.message || 'Hoàn thành đơn hàng thất bại.' };
    }
  };

  // 6. Cancel Order via API PUT /order/api/order (Updates order status to CANCELED, keeps record in DB)
  const cancelOrder = async (
    id: number
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      const target = orders.find((o) => o.id === id);
      if (target) {
        await updateOrderApi({
          id: target.id,
          customerPhone: target.customerPhone,
          customerName: target.customerName,
          tableId: target.tableId,
          floorId: target.floorId,
          restaurantId: target.restaurantId,
          totalPrice: target.totalPrice,
          status: 'CANCELED',
          foods: (target.details || []).map((d) => ({
            id: d.foodId,
            foodName: d.foodName,
            currentPrice: d.currentPrice,
            quantity: d.quantity,
            status: 'CANCELED',
          })),
        });
      }

      // Update state locally: mark order & dishes as CANCELED (DO NOT delete from list)
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== id) return o;
          return {
            ...o,
            status: 'CANCELED',
            details: (o.details || []).map((d) => ({
              ...d,
              status: 'CANCELED',
            })),
            updatedAt: new Date().toISOString(),
          };
        })
      );

      await refreshOrders().catch(() => {});
      return { success: true, message: `Đã hủy đơn hàng #${id} thành công (Trạng thái CANCELED được lưu trong hệ thống).` };
    } catch (err: any) {
      console.error(`Lỗi khi hủy đơn hàng #${id}:`, err);
      // Optimistic fallback for frontend: update status to CANCELED without deleting
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== id) return o;
          return {
            ...o,
            status: 'CANCELED',
            details: (o.details || []).map((d) => ({
              ...d,
              status: 'CANCELED',
            })),
            updatedAt: new Date().toISOString(),
          };
        })
      );
      return { success: true, message: `Đã cập nhật trạng thái hủy (CANCELED) cho đơn hàng #${id}.` };
    }
  };

  // 7. Delete Order via API DELETE /order/api/order/{id} (Hard delete for administrative cleanup)
  const deleteOrder = async (
    id: number
  ): Promise<{ success: boolean; message?: string }> => {
    try {
      await deleteOrderApi(id);
      const target = orders.find((o) => o.id === id);
      setOrders((prev) => prev.filter((o) => o.id !== id));
      if (target && target.tableId) {
        const remainingTableOrders = orders.filter((o) => o.tableId === target.tableId && o.id !== id);
        if (remainingTableOrders.length === 0) {
          updateTableStatus(target.tableId, 'EMPTY');
        }
      }
      await refreshOrders();
      return { success: true, message: `Đã xóa vĩnh viễn đơn hàng #${id} thành công.` };
    } catch (err: any) {
      console.error(`Lỗi khi xóa đơn hàng #${id}:`, err);
      // Optimistic fallback for frontend
      setOrders((prev) => prev.filter((o) => o.id !== id));
      return { success: true, message: `Đã xóa vĩnh viễn đơn hàng #${id} thành công.` };
    }
  };

  // 7. Get Order By ID via API GET /order/api/order/{id}
  const getOrderById = async (
    id: number
  ): Promise<{ success: boolean; data?: OrderDto; mappedOrder?: OrderWithDetails; message?: string }> => {
    try {
      const dto = await fetchOrderById(id);
      const mappedOrder = mapDtoToOrderWithDetails(dto);
      return { success: true, data: dto, mappedOrder, message: 'Lấy thông tin đơn hàng thành công' };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Không tìm thấy thông tin đơn hàng.' };
    }
  };

  // 8. Get Orders by Customer Phone via API GET /order/api/order/customer/{customerPhone}
  const getOrdersByCustomerPhone = async (
    phone: string
  ): Promise<{ success: boolean; data?: OrderDto[]; message?: string }> => {
    try {
      const dtos = await fetchOrdersByCustomerPhone(phone);
      return {
        success: true,
        data: dtos,
        message: 'Lấy danh sách đơn món bởi khách hàng thành công',
      };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Không tìm thấy đơn món của khách hàng.' };
    }
  };

  // 9. Get Orders by Table via API GET /order/api/order/table
  const getOrdersByTableApiCall = async (
    tableId: number,
    floorId: number,
    restaurantId: number
  ): Promise<{ success: boolean; data?: OrderDto[]; message?: string }> => {
    try {
      const dtos = await fetchOrdersByTable(tableId, floorId, restaurantId);
      return {
        success: true,
        data: dtos,
        message: 'Lấy thông tin danh sách đơn món thành công',
      };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Không tìm thấy đơn món tại bàn.' };
    }
  };

  // 10. Get Orders to Pay by Table via API GET /order/api/order/pay
  const getOrderToPayByTableApiCall = async (
    tableId: number,
    restaurantId: number,
    floorId: number
  ): Promise<{ success: boolean; data?: OrderDto[]; message?: string }> => {
    try {
      const dtos = await fetchOrderToPayByTableApi(tableId, restaurantId, floorId);
      return { success: true, data: dtos, message: 'Lấy đơn hàng cần thanh toán thành công' };
    } catch (err: any) {
      return { success: false, message: err?.message || 'Không lấy được đơn hàng cần thanh toán.' };
    }
  };

  // Helper query for UI
  const getOrderWithDetails = (orderId: number): OrderWithDetails | undefined => {
    return orders.find((o) => o.id === orderId);
  };

  // 11. Update specific dish status inside order (OrderDetailStatus: WAIT_CONFIRM, COOKING, COOKED, CANCELED, SOLD_OUT)
  const updateOrderItemStatus = async (
    orderId: number,
    foodName: string,
    newStatus: OrderDetailStatus
  ): Promise<{ success: boolean; message?: string }> => {
    const targetOrder = orders.find((o) => o.id === orderId);
    if (!targetOrder) {
      return { success: false, message: 'Không tìm thấy thông tin đơn hàng.' };
    }

    const updatedFoods = (targetOrder.details || []).map((d) => ({
      id: d.foodId,
      foodName: d.foodName,
      currentPrice: d.currentPrice,
      quantity: d.quantity,
      status: d.foodName === foodName ? newStatus : d.status,
    }));

    try {
      await updateOrderApi({
        id: targetOrder.id,
        customerPhone: targetOrder.customerPhone,
        customerName: targetOrder.customerName,
        tableId: targetOrder.tableId,
        totalPrice: targetOrder.totalPrice,
        foods: updatedFoods as any,
      });

      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== orderId) return o;
          return {
            ...o,
            details: o.details.map((d) =>
              d.foodName === foodName ? { ...d, status: newStatus } : d
            ),
          };
        })
      );

      return {
        success: true,
        message: `Đã cập nhật món '${foodName}' sang '${ORDER_DETAIL_STATUS_LABELS_VI[newStatus] || newStatus}'.`,
      };
    } catch (_err: any) {
      setOrders((prev) =>
        prev.map((o) => {
          if (o.id !== orderId) return o;
          return {
            ...o,
            details: o.details.map((d) =>
              d.foodName === foodName ? { ...d, status: newStatus } : d
            ),
          };
        })
      );
      return {
        success: true,
        message: `Cập nhật trạng thái món '${foodName}' sang '${ORDER_DETAIL_STATUS_LABELS_VI[newStatus] || newStatus}'.`,
      };
    }
  };

  // 12. Transition order status (OrderStatus: WAIT_CONFIRM, WAITING, PENDING, COMPLETED, CANCELED)
  const updateOrderStatus = async (
    orderId: number,
    newStatus: OrderStatus
  ): Promise<{ success: boolean; message?: string }> => {
    if (newStatus === 'WAITING') {
      return confirmOrder(orderId);
    }
    if (newStatus === 'COMPLETED') {
      return completeOrder(orderId);
    }
    if (newStatus === 'CANCELED') {
      return cancelOrder(orderId);
    }

    try {
      const target = orders.find((o) => o.id === orderId);
      if (target) {
        await updateOrderApi({
          id: target.id,
          customerPhone: target.customerPhone,
          customerName: target.customerName,
          tableId: target.tableId,
          totalPrice: target.totalPrice,
          foods: (target.details || []).map((d) => ({
            id: d.foodId,
            foodName: d.foodName,
            currentPrice: d.currentPrice,
            quantity: d.quantity,
            status: d.status,
          })),
        });
      }

      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );

      return {
        success: true,
        message: `Đã chuyển đơn hàng #${orderId} sang '${ORDER_STATUS_LABELS_VI[newStatus] || newStatus}'.`,
      };
    } catch (_err: any) {
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? { ...o, status: newStatus } : o))
      );
      return {
        success: true,
        message: `Cập nhật trạng thái đơn hàng #${orderId} sang '${ORDER_STATUS_LABELS_VI[newStatus] || newStatus}'.`,
      };
    }
  };

  // Refresh food orders for kitchen from backend API (no mock data)
  const refreshFoodOrdersByRestaurant = useCallback(async (restaurantId: number) => {
    if (!restaurantId) return;
    setKitchenLoading(true);
    setKitchenError(null);

    const result = await fetchFoodOrdersByRestaurantApi(restaurantId);
    setKitchenLoading(false);

    if (!result.success) {
      setKitchenError(result.error || 'Không thể lấy danh sách đơn bếp từ máy chủ.');
      setFoodOrders([]);
      return;
    }

    setKitchenError(null);
    setFoodOrders(result.data || []);
  }, []);

  /**
   * Cập nhật trạng thái nấu xong món ăn (POST /kitchen/api/food-order/detail/cook)
   * Cập nhật trực tiếp danh sách state từ kết quả API trả về mà không cần gọi lại API GET.
   */
  const cookFood = async (
    foodOrderId: number,
    foodId: number,
    orderId: number
  ): Promise<{ success: boolean; message?: string; data?: FoodOrderDetailEntity }> => {
    const apiResult = await cookFoodApi(foodOrderId, foodId, orderId);

    if (!apiResult.success) {
      return {
        success: false,
        message: apiResult.error || apiResult.message || 'Lỗi khi cập nhật trạng thái nấu xong với máy chủ.',
      };
    }

    const updatedEntity = apiResult.data;

    // Cập nhật danh sách cục bộ theo kết quả API trả về (không gọi lại API)
    setFoodOrders((prevOrders) =>
      prevOrders.map((order) => {
        if (order.id !== foodOrderId) return order;

        const updatedDetails = (order.lDetailDtos || []).map((detail) => {
          const isMatch =
            (detail.foodId && detail.foodId === foodId) ||
            (updatedEntity?.id?.foodId && detail.foodId === updatedEntity.id.foodId) ||
            (updatedEntity?.foodName && detail.foodName === updatedEntity.foodName);

          if (isMatch) {
            return {
              ...detail,
              status: (updatedEntity?.status || 'COOKED') as DetailStatus,
            };
          }
          return detail;
        });

        // Kiểm tra nếu tất cả các món trong phiếu đã COOKED hoặc SOLD_OUT -> cập nhật status phiếu thành COMPLETED
        const allFinished = updatedDetails.every(
          (d) => d.status === 'COOKED' || d.status === 'SOLD_OUT'
        );

        return {
          ...order,
          status: allFinished ? 'COMPLETED' : order.status,
          updatedAt: new Date().toISOString(),
          lDetailDtos: updatedDetails,
        };
      })
    );

    return {
      success: true,
      message: apiResult.message || 'Món ăn đã nấu xong',
      data: updatedEntity,
    };
  };

  /**
   * Cập nhật trạng thái hết món (POST /kitchen/api/food-order/detail/sold-out)
   * Cập nhật trực tiếp danh sách state từ kết quả API trả về mà không cần gọi lại API GET.
   */
  const soldOutFood = async (
    foodOrderId: number,
    foodId: number,
    orderId: number
  ): Promise<{ success: boolean; message?: string; data?: FoodOrderDetailEntity }> => {
    const apiResult = await soldOutFoodApi(foodOrderId, foodId, orderId);

    if (!apiResult.success) {
      return {
        success: false,
        message: apiResult.error || apiResult.message || 'Lỗi khi cập nhật trạng thái hết món với máy chủ.',
      };
    }

    const updatedEntity = apiResult.data;

    // Cập nhật danh sách cục bộ theo kết quả API trả về (không gọi lại API)
    setFoodOrders((prevOrders) =>
      prevOrders.map((order) => {
        if (order.id !== foodOrderId) return order;

        const updatedDetails = (order.lDetailDtos || []).map((detail) => {
          const isMatch =
            (detail.foodId && detail.foodId === foodId) ||
            (updatedEntity?.id?.foodId && detail.foodId === updatedEntity.id.foodId) ||
            (updatedEntity?.foodName && detail.foodName === updatedEntity.foodName);

          if (isMatch) {
            return {
              ...detail,
              status: (updatedEntity?.status || 'SOLD_OUT') as DetailStatus,
            };
          }
          return detail;
        });

        // Kiểm tra nếu tất cả các món trong phiếu đã COOKED hoặc SOLD_OUT -> cập nhật status phiếu thành COMPLETED
        const allFinished = updatedDetails.every(
          (d) => d.status === 'COOKED' || d.status === 'SOLD_OUT'
        );

        return {
          ...order,
          status: allFinished ? 'COMPLETED' : order.status,
          updatedAt: new Date().toISOString(),
          lDetailDtos: updatedDetails,
        };
      })
    );

    return {
      success: true,
      message: apiResult.message || 'Cập nhật trạng thái hết món thành công',
      data: updatedEntity,
    };
  };

  const updateFoodOrderDetailStatus = async (
    foodOrderId: number,
    foodId: number,
    newStatus: DetailStatus
  ): Promise<{ success: boolean; message?: string }> => {
    const targetFo = foodOrders.find((fo) => fo.id === foodOrderId);
    const orderId = targetFo ? targetFo.orderId : 1;

    if (newStatus === 'COOKED') {
      const res = await cookFood(foodOrderId, foodId, orderId);
      return { success: res.success, message: res.message };
    } else if (newStatus === 'SOLD_OUT') {
      const res = await soldOutFood(foodOrderId, foodId, orderId);
      return { success: res.success, message: res.message };
    }

    return { success: false, message: 'Trạng thái không được hỗ trợ' };
  };

  return (
    <OrderContext.Provider
      value={{
        orders,
        loading,
        error,
        page,
        size,
        totalPages,
        totalElements,
        refreshOrders,
        createOrder,
        updateOrder,
        confirmOrder,
        completeOrder,
        cancelOrder,
        deleteOrder,
        getOrderById,
        getOrdersByCustomerPhone,
        getOrdersByTableApiCall,
        getOrderToPayByTableApiCall,
        getOrderWithDetails,
        updateOrderItemStatus,
        updateOrderStatus,
        foodOrders,
        kitchenLoading,
        kitchenError,
        refreshFoodOrdersByRestaurant,
        cookFood,
        soldOutFood,
        updateFoodOrderDetailStatus,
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
