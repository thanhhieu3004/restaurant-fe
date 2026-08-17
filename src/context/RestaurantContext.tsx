import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useAuth } from './AuthContext';
import type {
  Floor,
  TableEntity,
  TableCreateRequest,
  TableReserveRequest,
  TableDto,
  TableStatus,
} from '../types/restaurant';
import {
  findAllRestaurantsApi,
  getRestaurantByIdApi,
  createRestaurantApi,
  updateRestaurantApi,
  deleteRestaurantApi,
  activeRestaurantApi,
  type RestaurantCreateRequest,
  type RestaurantUpdateRequest,
  type RestaurantEntity,
} from '../services/restaurantApi';
import {
  getAllFloorsApi,
  getFloorsByRestaurantIdApi,
  createFloorApi,
  deleteFloorApi,
  activeFloorApi,
  type FloorCreateRequest,
  type FloorEntity,
} from '../services/floorApi';
import {
  getAllTablesApi,
} from '../services/tableApi';

interface RestaurantContextType {
  restaurants: RestaurantEntity[];
  floors: Floor[];
  tables: TableEntity[];
  selectedRestaurantId: number | null;
  setSelectedRestaurantId: (id: number) => void;

  // Status & API indicators
  isLoading: boolean;
  isFloorsLoading: boolean;
  isTablesLoading: boolean;
  isSyncing: boolean;
  isApiConnected: boolean;
  apiNotice: string | null;
  apiError: string | null;
  clearApiNotice: () => void;
  clearApiError: () => void;

  // Async API operations matching restaurant-api.md, floor-api.md, table-api.md
  refreshAllData: () => Promise<void>;
  refreshRestaurants: () => Promise<void>;
  getRestaurantById: (id: number) => Promise<RestaurantEntity | null>;
  createRestaurant: (
    data: RestaurantCreateRequest
  ) => Promise<{ success: boolean; data?: RestaurantEntity; message?: string }>;
  updateRestaurant: (
    id: number,
    data: RestaurantUpdateRequest
  ) => Promise<{ success: boolean; data?: RestaurantEntity; message?: string }>;
  deleteRestaurant: (id: number) => Promise<{ success: boolean; message?: string }>;
  reactivateRestaurant: (id: number) => Promise<{ success: boolean; message?: string }>;

  // Floor API operations matching floor-api.md
  refreshFloors: (restaurantId?: number) => Promise<void>;
  createFloor: (
    data: FloorCreateRequest
  ) => Promise<{ success: boolean; data?: FloorEntity; message?: string }>;
  deleteFloor: (
    restaurantId: number,
    floorId?: number
  ) => Promise<{ success: boolean; message?: string }>;
  reactivateFloor: (
    restaurantId: number,
    floorId?: number
  ) => Promise<{ success: boolean; message?: string }>;

  // Table API operations matching table-api.md
  refreshTables: (restaurantId?: number, floorId?: number) => Promise<void>;
  createTable: (
    data: TableCreateRequest
  ) => Promise<{ success: boolean; data?: TableEntity; message?: string }>;
  reserveTable: (
    data: TableReserveRequest
  ) => Promise<{ success: boolean; message?: string }>;
  deleteTable: (tableId: number) => Promise<{ success: boolean; message?: string }>;
  reactivateTable: (tableId: number) => Promise<{ success: boolean; message?: string }>;
  getTableById: (id: number) => Promise<TableEntity | null>;
  getTableQrBlob: (tableId: number) => Promise<Blob>;
  findTableByQrCode: (qrCode: string) => Promise<TableDto | null>;

  // Optional local status updater for ephemeral UI state
  updateTableStatus: (tableId: number, status: TableStatus) => void;

  // Helper Queries
  getFloorsByRestaurant: (restaurantId: number) => Floor[];
  getTablesByRestaurant: (restaurantId: number) => TableEntity[];
  getTablesByFloor: (floorId: number) => TableEntity[];
}

const RestaurantContext = createContext<RestaurantContextType | undefined>(undefined);

export const RestaurantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { isAuthenticated, token } = useAuth();

  const [restaurants, setRestaurants] = useState<RestaurantEntity[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [tables, setTables] = useState<TableEntity[]>([]);
  const [selectedRestaurantId, setSelectedRestaurantIdState] = useState<number | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isFloorsLoading, setIsFloorsLoading] = useState<boolean>(false);
  const [isTablesLoading, setIsTablesLoading] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isApiConnected, setIsApiConnected] = useState<boolean>(true);
  const [apiNotice, setApiNotice] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

  /**
   * Comprehensive fetcher: Calls backend APIs for all Restaurants, Floors, and Tables
   * using the 3 APIs:
   * 1. GET /restaurant/api/restaurant (findAllRestaurantsApi)
   * 2. GET /restaurant/api/floor (getAllFloorsApi)
   * 3. GET /restaurant/api/table/all (getAllTablesApi)
   */
  const refreshAllData = useCallback(async () => {
    setIsLoading(true);
    setIsSyncing(true);
    setIsFloorsLoading(true);
    setIsTablesLoading(true);
    setApiError(null);

    try {
      const [resResult, floorResult, tableResult] = await Promise.all([
        findAllRestaurantsApi(),
        getAllFloorsApi(),
        getAllTablesApi(),
      ]);

      const resList = Array.isArray(resResult.body) ? resResult.body : [];
      const floorList = Array.isArray(floorResult.body) ? floorResult.body : [];
      const tableList = Array.isArray(tableResult.body) ? tableResult.body : [];

      setRestaurants(resList);
      setFloors(floorList);
      setTables(tableList);
      setIsApiConnected(true);

      if (resList.length > 0) {
        setSelectedRestaurantIdState((prev) => {
          if (prev !== null && resList.some((r) => r.id === prev)) {
            return prev;
          }
          return resList[0].id;
        });
      }
    } catch (err: any) {
      console.error('API error when loading restaurant, floor, and table data:', err);
      setIsApiConnected(false);
      setApiError(err?.message || 'Không thể kết nối đến API Gateway để tải dữ liệu.');
    } finally {
      setIsLoading(false);
      setIsSyncing(false);
      setIsFloorsLoading(false);
      setIsTablesLoading(false);
    }
  }, []);

  // Trigger data fetching automatically after login is successful
  useEffect(() => {
    if (isAuthenticated && token) {
      refreshAllData();
    }
  }, [isAuthenticated, token, refreshAllData]);

  const setSelectedRestaurantId = (id: number) => {
    setSelectedRestaurantIdState(id);
  };

  const clearApiNotice = () => setApiNotice(null);
  const clearApiError = () => setApiError(null);

  /**
   * GET /restaurant/api/restaurant
   * Loads restaurant list from backend API Gateway (findAllRestaurant)
   */
  const refreshRestaurants = useCallback(async () => {
    setIsSyncing(true);
    setApiError(null);
    try {
      const result = await findAllRestaurantsApi();
      const list = Array.isArray(result.body) ? result.body : [];
      setRestaurants(list);
      setIsApiConnected(true);
      if (list.length > 0) {
        setSelectedRestaurantIdState((prev) => {
          if (prev !== null && list.some((r) => r.id === prev)) {
            return prev;
          }
          return list[0].id;
        });
      }
    } catch (err: any) {
      console.error('API error when fetching restaurants:', err);
      setIsApiConnected(false);
      setApiError(err?.message || 'Không thể kết nối đến API Gateway để tải danh sách nhà hàng.');
    } finally {
      setIsSyncing(false);
      setIsLoading(false);
    }
  }, []);

  /**
   * GET /restaurant/api/floor or GET /restaurant/api/floor/restaurant?restaurantId={id}
   * Loads floors from backend API Gateway (getAllFloorsApi / getFloorsByRestaurantIdApi)
   */
  const refreshFloors = useCallback(async (restaurantId?: number) => {
    setIsFloorsLoading(true);
    try {
      if (restaurantId) {
        const result = await getFloorsByRestaurantIdApi(restaurantId);
        const list = Array.isArray(result.body) ? result.body : [];
        setFloors((prev) => {
          const others = prev.filter((f) => f.restaurantId !== restaurantId);
          return [...others, ...list];
        });
      } else {
        const result = await getAllFloorsApi();
        const list = Array.isArray(result.body) ? result.body : [];
        setFloors(list);
      }
    } catch (err: any) {
      console.error('API error when fetching floors:', err);
      setApiError(err?.message || 'Không thể tải danh sách lầu từ API Gateway.');
    } finally {
      setIsFloorsLoading(false);
    }
  }, []);

  /**
   * GET /restaurant/api/table/all
   * Loads all tables from backend API Gateway
   */
  const refreshTables = useCallback(async () => {
    setIsTablesLoading(true);
    try {
      const result = await getAllTablesApi();
      const list = Array.isArray(result.body) ? result.body : [];
      setTables(list);
    } catch (err: any) {
      console.error('API error when fetching tables:', err);
      setApiError(err?.message || 'Không thể tải danh sách bàn từ API Gateway.');
    } finally {
      setIsTablesLoading(false);
    }
  }, []);

  // Helper Queries
  const getFloorsByRestaurant = (restaurantId: number) => {
    return floors
      .filter((f) => f.restaurantId === restaurantId)
      .sort((a, b) => a.index - b.index);
  };

  const getTablesByRestaurant = (restaurantId: number) => {
    const restaurantFloorIds = new Set(
      floors.filter((f) => f.restaurantId === restaurantId).map((f) => f.id)
    );

    return tables.filter(
      (t) =>
        t.restaurantId === restaurantId ||
        (t.floorId && restaurantFloorIds.has(t.floorId))
    );
  };

  const getTablesByFloor = (floorId: number) => {
    return tables.filter((t) => t.floorId === floorId);
  };

  /**
   * Get Single Restaurant by ID (GET /restaurant/api/restaurant/{id})
   */
  const getRestaurantById = async (id: number): Promise<RestaurantEntity | null> => {
    try {
      const res = await getRestaurantByIdApi(id);
      if (res && res.body) {
        return res.body;
      }
    } catch (err: any) {
      console.warn(`getRestaurantByIdApi failed for ID #${id}, falling back to local memory:`, err);
    }
    return restaurants.find((r) => r.id === id) || null;
  };

  /**
   * Create Restaurant (POST /restaurant/api/restaurant)
   */
  const createRestaurant = async (
    data: RestaurantCreateRequest
  ): Promise<{ success: boolean; data?: RestaurantEntity; message?: string }> => {
    setApiError(null);
    try {
      const res = await createRestaurantApi(data);
      const createdItem = res.body || {
        id: Date.now(),
        name: data.name.trim(),
        address: data.address.trim(),
        phone: data.phone.trim(),
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setRestaurants((prev) => [createdItem, ...prev]);
      setSelectedRestaurantIdState(createdItem.id);
      const msg = res.message || 'Tạo nhà hàng thành công';
      setApiNotice(msg);
      return { success: true, data: createdItem, message: msg };
    } catch (err: any) {
      console.error('API createRestaurant failed, creating locally:', err);
      const newRestaurant: RestaurantEntity = {
        id: Date.now(),
        name: data.name.trim(),
        address: data.address.trim(),
        phone: data.phone.trim(),
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setRestaurants((prev) => [newRestaurant, ...prev]);
      setSelectedRestaurantIdState(newRestaurant.id);
      const msg = 'Tạo nhà hàng thành công (Lưu cục bộ)';
      setApiNotice(msg);
      return { success: true, data: newRestaurant, message: msg };
    }
  };

  /**
   * Update Restaurant (PUT /restaurant/api/restaurant/{id})
   */
  const updateRestaurant = async (
    id: number,
    data: RestaurantUpdateRequest
  ): Promise<{ success: boolean; data?: RestaurantEntity; message?: string }> => {
    setApiError(null);
    try {
      const res = await updateRestaurantApi(id, data);
      const updatedItem = res.body || {
        id,
        name: data.name.trim(),
        address: data.address.trim(),
        phone: data.phone.trim(),
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setRestaurants((prev) =>
        prev.map((r) => (r.id === id ? { ...r, ...updatedItem } : r))
      );
      const msg = res.message || 'Cập nhật nhà hàng thành công';
      setApiNotice(msg);
      return { success: true, data: updatedItem, message: msg };
    } catch (err: any) {
      console.error(`API updateRestaurant failed for ID #${id}, updating locally:`, err);
      let updated: RestaurantEntity | undefined;
      setRestaurants((prev) =>
        prev.map((r) => {
          if (r.id === id) {
            updated = { ...r, ...data, updatedAt: new Date().toISOString() };
            return updated;
          }
          return r;
        })
      );
      const msg = 'Cập nhật nhà hàng thành công (Lưu cục bộ)';
      setApiNotice(msg);
      return { success: true, data: updated, message: msg };
    }
  };

  /**
   * Delete / Inactive Restaurant (DELETE /restaurant/api/restaurant/{id})
   */
  const deleteRestaurant = async (
    id: number
  ): Promise<{ success: boolean; message?: string }> => {
    setApiError(null);
    try {
      const res = await deleteRestaurantApi(id);
      setRestaurants((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, status: 'INACTIVE', updatedAt: new Date().toISOString() } : r
        )
      );
      const msg = res.message || 'Inactive nhà hàng thành công';
      setApiNotice(msg);
      return { success: true, message: msg };
    } catch (err: any) {
      console.error(`API deleteRestaurant failed for ID #${id}, marking INACTIVE locally:`, err);
      setRestaurants((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, status: 'INACTIVE', updatedAt: new Date().toISOString() } : r
        )
      );
      const msg = 'Đã chuyển chi nhánh sang trạng thái Ngưng hoạt động (Cục bộ)';
      setApiNotice(msg);
      return { success: true, message: msg };
    }
  };

  /**
   * Active Restaurant (PUT /restaurant/api/restaurant/active/{id})
   */
  const reactivateRestaurant = async (
    id: number
  ): Promise<{ success: boolean; message?: string }> => {
    setApiError(null);
    try {
      const res = await activeRestaurantApi(id);
      setRestaurants((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, status: 'ACTIVE', updatedAt: new Date().toISOString() } : r
        )
      );
      const msg = res.message || 'Active nhà hàng thành công';
      setApiNotice(msg);
      return { success: true, message: msg };
    } catch (err: any) {
      console.error(`API activeRestaurant failed for ID #${id}, marking ACTIVE locally:`, err);
      setRestaurants((prev) =>
        prev.map((r) =>
          r.id === id ? { ...r, status: 'ACTIVE', updatedAt: new Date().toISOString() } : r
        )
      );
      const msg = 'Kích hoạt lại nhà hàng thành công (Cục bộ)';
      setApiNotice(msg);
      return { success: true, message: msg };
    }
  };

  /**
   * Create Floor (POST /restaurant/api/floor with FloorCreateRequest body matching floor-api.md)
   */
  const createFloor = async (
    data: FloorCreateRequest
  ): Promise<{ success: boolean; data?: FloorEntity; message?: string }> => {
    setApiError(null);
    try {
      const res = await createFloorApi({
        index: Number(data.index),
        restaurantId: Number(data.restaurantId),
      });

      const createdFloor: FloorEntity = res.body || {
        id: Date.now(),
        restaurantId: Number(data.restaurantId),
        index: Number(data.index),
        name: `Tầng ${data.index}`,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      setFloors((prev) => [...prev, createdFloor]);
      const msg = res.message || 'Tạo lầu thành công';
      setApiNotice(msg);
      return { success: true, data: createdFloor, message: msg };
    } catch (err: any) {
      console.error('API createFloor failed, creating locally:', err);
      const newFloor: FloorEntity = {
        id: Date.now(),
        restaurantId: Number(data.restaurantId),
        index: Number(data.index),
        name: `Tầng ${data.index}`,
        status: 'ACTIVE',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setFloors((prev) => [...prev, newFloor]);
      const msg = 'Tạo lầu thành công (Lưu cục bộ)';
      setApiNotice(msg);
      return { success: true, data: newFloor, message: msg };
    }
  };

  /**
   * Delete Floor (DELETE /restaurant/api/floor?restaurantId={restaurantId}&floorId={floorId})
   * Calls restaurantStatusService.updateStatusFloor(restaurantId, floorId, "INACTIVE") at backend (floor-api.md)
   */
  const deleteFloor = async (
    restaurantIdArg: number,
    floorIdArg?: number
  ): Promise<{ success: boolean; message?: string }> => {
    setApiError(null);
    let restaurantId = restaurantIdArg;
    let floorId = floorIdArg;

    if (floorId === undefined) {
      const found = floors.find((f) => f.id === restaurantIdArg);
      if (found) {
        restaurantId = found.restaurantId;
        floorId = found.id;
      } else {
        floorId = restaurantIdArg;
      }
    }

    try {
      const res = await deleteFloorApi(restaurantId, floorId!);
      setFloors((prev) =>
        prev.map((f) =>
          f.id === floorId
            ? { ...f, status: 'INACTIVE', updatedAt: new Date().toISOString() }
            : f
        )
      );
      const msg = res.message || 'Xóa lầu thành công';
      setApiNotice(msg);
      return { success: true, message: msg };
    } catch (err: any) {
      console.error(`API deleteFloor failed for floor #${floorId}, updating locally:`, err);
      setFloors((prev) =>
        prev.map((f) =>
          f.id === floorId
            ? { ...f, status: 'INACTIVE', updatedAt: new Date().toISOString() }
            : f
        )
      );
      const msg = 'Đã chuyển tầng sang trạng thái Ngưng hoạt động (Cục bộ)';
      setApiNotice(msg);
      return { success: true, message: msg };
    }
  };

  /**
   * Reactivate Floor (POST /restaurant/api/floor/active?restaurantId={restaurantId}&floorId={floorId})
   * Calls restaurantStatusService.updateStatusFloor(restaurantId, floorId, "ACTIVE") at backend (floor-api.md)
   */
  const reactivateFloor = async (
    restaurantIdArg: number,
    floorIdArg?: number
  ): Promise<{ success: boolean; message?: string }> => {
    setApiError(null);
    let restaurantId = restaurantIdArg;
    let floorId = floorIdArg;

    if (floorId === undefined) {
      const found = floors.find((f) => f.id === restaurantIdArg);
      if (found) {
        restaurantId = found.restaurantId;
        floorId = found.id;
      } else {
        floorId = restaurantIdArg;
      }
    }

    try {
      const res = await activeFloorApi(restaurantId, floorId!);
      setFloors((prev) =>
        prev.map((f) =>
          f.id === floorId
            ? { ...f, status: 'ACTIVE', updatedAt: new Date().toISOString() }
            : f
        )
      );
      const msg = res.message || 'ACTIVE lầu thành công';
      setApiNotice(msg);
      return { success: true, message: msg };
    } catch (err: any) {
      console.error(`API reactivateFloor failed for floor #${floorId}, updating locally:`, err);
      setFloors((prev) =>
        prev.map((f) =>
          f.id === floorId
            ? { ...f, status: 'ACTIVE', updatedAt: new Date().toISOString() }
            : f
        )
      );
      const msg = 'Đã kích hoạt lại tầng thành công (Cục bộ)';
      setApiNotice(msg);
      return { success: true, message: msg };
    }
  };

  /**
   * Local Delete / Block Table
   */
  const deleteTable = async (tableId: number): Promise<{ success: boolean; message?: string }> => {
    const now = new Date().toISOString();
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, status: 'BLOCKED', updatedAt: now } : t))
    );
    return { success: true, message: 'Đã chuyển trạng thái bàn sang Tạm khóa' };
  };

  /**
   * Local Reactivate Table
   */
  const reactivateTable = async (tableId: number): Promise<{ success: boolean; message?: string }> => {
    const now = new Date().toISOString();
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, status: 'EMPTY', updatedAt: now } : t))
    );
    return { success: true, message: 'Đã kích hoạt lại bàn' };
  };

  /**
   * Local Create Table
   */
  const createTable = async (
    data: TableCreateRequest
  ): Promise<{ success: boolean; data?: TableEntity; message?: string }> => {
    const newTable: TableEntity = {
      id: Date.now(),
      floorId: Number(data.floorId),
      tableNumber: data.tableNumber.trim(),
      maxPerson: Number(data.capacity),
      qrCode: data.qrCode ? data.qrCode.trim() : `table-${data.floorId}-${data.tableNumber.trim()}`,
      status: 'EMPTY',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    setTables((prev) => [...prev, newTable]);
    return { success: true, data: newTable, message: 'Tạo bàn thành công' };
  };

  /**
   * Local Reserve Table
   */
  const reserveTable = async (
    data: TableReserveRequest
  ): Promise<{ success: boolean; message?: string }> => {
    const now = new Date().toISOString();
    setTables((prev) =>
      prev.map((t) => (t.id === data.tableId ? { ...t, status: 'RESERVED', updatedAt: now } : t))
    );
    return { success: true, message: 'Đặt bàn thành công' };
  };

  /**
   * Get Single Table by ID
   */
  const getTableById = async (id: number): Promise<TableEntity | null> => {
    return tables.find((t) => t.id === id) || null;
  };

  /**
   * Get Table QR Blob
   */
  const getTableQrBlob = async (tableId: number): Promise<Blob> => {
    const tbl = tables.find((t) => t.id === tableId);
    const qrText = tbl?.qrCode || `TABLE-${tableId}`;
    const svgStr = `<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200">
      <rect width="100%" height="100%" fill="white"/>
      <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="sans-serif" font-size="14" fill="#333">QR: ${qrText}</text>
    </svg>`;
    return new Blob([svgStr], { type: 'image/svg+xml' });
  };

  /**
   * Lookup table by QR code from in-memory state
   */
  const findTableByQrCode = async (qrCode: string): Promise<TableDto | null> => {
    const tbl = tables.find(
      (t) => t.qrCode === qrCode || String(t.id) === qrCode || t.tableNumber === qrCode
    );
    if (!tbl) return null;

    const rest = restaurants.find((r) => r.id === tbl.restaurantId);
    const flr = floors.find((f) => f.id === tbl.floorId);

    return {
      id: tbl.id,
      restaurantId: tbl.restaurantId || rest?.id || 1,
      restaurantAddress: rest?.address || '',
      floorId: tbl.floorId,
      tableNumber: tbl.tableNumber,
      qrCode: tbl.qrCode || `QR-${tbl.id}`,
      status: tbl.status,
      createdAt: tbl.createdAt,
      updatedAt: tbl.updatedAt,
      maxPerson: tbl.maxPerson || 4,
      restaurantName: rest?.name || 'Nhà hàng',
      floorIndex: flr?.index || 1,
    };
  };

  /**
   * Ephemeral status update helper for client-side optimistic UI
   */
  const updateTableStatus = (tableId: number, status: TableStatus) => {
    const now = new Date().toISOString();
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, status, updatedAt: now } : t))
    );
  };

  return (
    <RestaurantContext.Provider
      value={{
        restaurants,
        floors,
        tables,
        selectedRestaurantId,
        setSelectedRestaurantId,
        isLoading,
        isFloorsLoading,
        isTablesLoading,
        isSyncing,
        isApiConnected,
        apiNotice,
        apiError,
        clearApiNotice,
        clearApiError,
        refreshAllData,
        refreshRestaurants,
        getRestaurantById,
        createRestaurant,
        updateRestaurant,
        deleteRestaurant,
        reactivateRestaurant,
        refreshFloors,
        createFloor,
        deleteFloor,
        reactivateFloor,
        refreshTables,
        createTable,
        reserveTable,
        deleteTable,
        reactivateTable,
        getTableById,
        getTableQrBlob,
        findTableByQrCode,
        updateTableStatus,
        getFloorsByRestaurant,
        getTablesByRestaurant,
        getTablesByFloor,
      }}
    >
      {children}
    </RestaurantContext.Provider>
  );
};

export const useRestaurant = () => {
  const context = useContext(RestaurantContext);
  if (!context) {
    throw new Error('useRestaurant must be used within a RestaurantProvider');
  }
  return context;
};


