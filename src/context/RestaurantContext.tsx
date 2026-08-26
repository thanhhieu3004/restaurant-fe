import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { useAuth } from './AuthContext';
import type {
  Floor,
  TableEntity,
  TableCreateRequest,
  TableUpdateRequest,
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
  getTablesByRestaurantAndFloorApi,
  getTableByIdApi,
  createTableApi,
  updateTableApi,
  reserveTableApi,
  findTableByQrCodeApi,
  emptyTableApi,
  blockTableApi,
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
  updateTable: (
    data: TableUpdateRequest
  ) => Promise<{ success: boolean; data?: any; message?: string }>;
  reserveTable: (
    data: TableReserveRequest
  ) => Promise<{ success: boolean; message?: string }>;
  emptyTable: (
    restaurantId: number,
    floorId: number,
    tableId: number
  ) => Promise<{ success: boolean; message?: string }>;
  blockTable: (
    arg1: number,
    arg2?: number,
    arg3?: number
  ) => Promise<{ success: boolean; message?: string }>;
  deleteTable: (tableId: number) => Promise<{ success: boolean; message?: string }>;
  reactivateTable: (tableId: number) => Promise<{ success: boolean; message?: string }>;
  getTableById: (id: number) => Promise<TableEntity | null>;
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

  const hasInitialFetchedRef = React.useRef(false);

  // Keep state refs updated for stable callbacks
  const tablesRef = React.useRef(tables);
  const restaurantsRef = React.useRef(restaurants);
  const floorsRef = React.useRef(floors);

  useEffect(() => {
    tablesRef.current = tables;
    restaurantsRef.current = restaurants;
    floorsRef.current = floors;
  }, [tables, restaurants, floors]);

  // Trigger data fetching on mount
  useEffect(() => {
    if (!hasInitialFetchedRef.current) {
      hasInitialFetchedRef.current = true;
      refreshAllData();
    }
  }, [refreshAllData]);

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
   * GET /restaurant/api/table/all hoặc GET /restaurant/api/table?restaurantId={restaurantId}&floorId={floorId}
   * Loads tables from backend API Gateway
   */
  const refreshTables = useCallback(async (restaurantId?: number, floorId?: number) => {
    setIsTablesLoading(true);
    try {
      if (restaurantId && floorId) {
        const result = await getTablesByRestaurantAndFloorApi(restaurantId, floorId);
        const list = Array.isArray(result.body) ? result.body : [];
        setTables((prev) => {
          const others = prev.filter((t) => t.floorId !== floorId);
          return [...others, ...list];
        });
      } else {
        const result = await getAllTablesApi();
        const list = Array.isArray(result.body) ? result.body : [];
        setTables(list);
      }
    } catch (err: any) {
      console.error('API error when fetching tables:', err);
      setApiError(err?.message || 'Không thể tải danh sách bàn từ API Gateway.');
    } finally {
      setIsTablesLoading(false);
    }
  }, []);

  // Helper Queries
  const getFloorsByRestaurant = useCallback((restaurantId: number) => {
    return floors
      .filter((f) => f.restaurantId === restaurantId)
      .sort((a, b) => a.index - b.index);
  }, [floors]);

  const getTablesByRestaurant = useCallback((restaurantId: number) => {
    const restaurantFloorIds = new Set(
      floors.filter((f) => f.restaurantId === restaurantId).map((f) => f.id)
    );

    return tables.filter(
      (t) =>
        t.restaurantId === restaurantId ||
        (t.floorId && restaurantFloorIds.has(t.floorId))
    );
  }, [floors, tables]);

  const getTablesByFloor = useCallback((floorId: number) => {
    return tables.filter((t) => t.floorId === floorId);
  }, [tables]);

  /**
   * Get Single Restaurant by ID (GET /restaurant/api/restaurant/{id})
   */
  const getRestaurantById = useCallback(async (id: number): Promise<RestaurantEntity | null> => {
    try {
      const res = await getRestaurantByIdApi(id);
      if (res && res.body) {
        return res.body;
      }
    } catch (err: any) {
      console.warn(`getRestaurantByIdApi failed for ID #${id}, falling back to local memory:`, err);
    }
    return restaurants.find((r) => r.id === id) || null;
  }, [restaurants]);

  /**
   * Create Restaurant (POST /restaurant/api/restaurant)
   */
  const createRestaurant = async (
    data: RestaurantCreateRequest
  ): Promise<{ success: boolean; data?: RestaurantEntity; message?: string }> => {
    setApiError(null);
    try {
      const res = await createRestaurantApi(data);
      const createdItem = res.body;

      if (createdItem) {
        setRestaurants((prev) => [createdItem, ...prev]);
        setSelectedRestaurantIdState(createdItem.id);
      }
      const msg = res.message || 'Tạo nhà hàng thành công';
      setApiNotice(msg);
      return { success: true, data: createdItem, message: msg };
    } catch (err: any) {
      console.error('API createRestaurant failed:', err);
      const errMsg = err?.message || 'Tạo nhà hàng thất bại';
      setApiError(errMsg);
      return { success: false, message: errMsg };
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
      const updatedItem = res.body;

      if (updatedItem) {
        setRestaurants((prev) =>
          prev.map((r) => (r.id === id ? { ...r, ...updatedItem } : r))
        );
      }
      const msg = res.message || 'Cập nhật nhà hàng thành công';
      setApiNotice(msg);
      return { success: true, data: updatedItem, message: msg };
    } catch (err: any) {
      console.error(`API updateRestaurant failed for ID #${id}:`, err);
      const errMsg = err?.message || 'Cập nhật nhà hàng thất bại';
      setApiError(errMsg);
      return { success: false, message: errMsg };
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
      const msg = res.message || 'Ngưng hoạt động nhà hàng thành công';
      setApiNotice(msg);
      return { success: true, message: msg };
    } catch (err: any) {
      console.error(`API deleteRestaurant failed for ID #${id}:`, err);
      const errMsg = err?.message || 'Ngưng hoạt động nhà hàng thất bại';
      setApiError(errMsg);
      return { success: false, message: errMsg };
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
      const msg = res.message || 'Kích hoạt lại nhà hàng thành công';
      setApiNotice(msg);
      return { success: true, message: msg };
    } catch (err: any) {
      console.error(`API activeRestaurant failed for ID #${id}:`, err);
      const errMsg = err?.message || 'Kích hoạt lại nhà hàng thất bại';
      setApiError(errMsg);
      return { success: false, message: errMsg };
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

      const createdFloor: FloorEntity = res.body;

      if (createdFloor) {
        setFloors((prev) => [...prev, createdFloor]);
      }
      const msg = res.message || 'Tạo lầu thành công';
      setApiNotice(msg);
      return { success: true, data: createdFloor, message: msg };
    } catch (err: any) {
      console.error('API createFloor failed:', err);
      const errMsg = err?.message || 'Tạo lầu thất bại';
      setApiError(errMsg);
      return { success: false, message: errMsg };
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
      const msg = res.message || 'Ngưng hoạt động tầng thành công';
      setApiNotice(msg);
      return { success: true, message: msg };
    } catch (err: any) {
      console.error(`API deleteFloor failed for floor #${floorId}:`, err);
      const errMsg = err?.message || 'Ngưng hoạt động tầng thất bại';
      setApiError(errMsg);
      return { success: false, message: errMsg };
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
      const msg = res.message || 'Kích hoạt lại tầng thành công';
      setApiNotice(msg);
      return { success: true, message: msg };
    } catch (err: any) {
      console.error(`API reactivateFloor failed for floor #${floorId}:`, err);
      const errMsg = err?.message || 'Kích hoạt lại tầng thất bại';
      setApiError(errMsg);
      return { success: false, message: errMsg };
    }
  };

  /**
   * Create Table (POST /restaurant/api/table with CreateRequest: { floorId, restaurantId, index, qrCode, maxPerson })
   */
  const createTable = async (
    data: TableCreateRequest
  ): Promise<{ success: boolean; data?: TableEntity; message?: string }> => {
    setApiError(null);
    try {
      const res = await createTableApi(data);
      const tableNumStr = data.tableNumber ? data.tableNumber.trim() : `Bàn ${data.index || 1}`;
      const createdTable: TableEntity = res.body || {
        id: Date.now(),
        restaurantId: Number(data.restaurantId || selectedRestaurantId || 1),
        floorId: Number(data.floorId),
        index: Number(data.index) || 1,
        tableNumber: tableNumStr,
        maxPerson: data.maxPerson !== undefined ? Number(data.maxPerson) : (data.capacity !== undefined ? Number(data.capacity) : 4),
        qrCode: data.qrCode ? data.qrCode.trim() : `table-${data.floorId}-${tableNumStr}`,
        status: 'EMPTY',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      setTables((prev) => [...prev, createdTable]);
      const msg = res.message || 'Tạo bàn ăn thành công';
      setApiNotice(msg);
      return { success: true, data: createdTable, message: msg };
    } catch (err: any) {
      console.error('API createTable failed:', err);
      const msg = err?.message || 'Tạo bàn ăn thất bại';
      setApiError(msg);
      return { success: false, message: msg };
    }
  };

  /**
   * Update Table (PUT /restaurant/api/table)
   * Matches TableUpdateRequest in table-api.md: { tableId: Long, maxPerson: int, qrCode: String }
   */
  const updateTable = async (
    data: TableUpdateRequest
  ): Promise<{ success: boolean; data?: any; message?: string }> => {
    setApiError(null);
    try {
      const res = await updateTableApi(data);
      const msg = res.message || 'Cập nhật bàn ăn thành công';
      setTables((prev) =>
        prev.map((t) => {
          if (t.id === data.tableId) {
            return {
              ...t,
              maxPerson: data.maxPerson !== undefined ? data.maxPerson : t.maxPerson,
              qrCode: data.qrCode !== undefined ? data.qrCode : t.qrCode,
              updatedAt: new Date().toISOString(),
            };
          }
          return t;
        })
      );
      setApiNotice(msg);
      return { success: true, data: res.body, message: msg };
    } catch (err: any) {
      console.error('API updateTable failed:', err);
      const msg = err?.message || 'Cập nhật bàn ăn thất bại';
      setApiError(msg);
      return { success: false, message: msg };
    }
  };

  /**
   * Reserve Table (POST /restaurant/api/table/reserve)
   */
  const reserveTable = async (
    data: TableReserveRequest
  ): Promise<{ success: boolean; message?: string }> => {
    setApiError(null);
    try {
      const res = await reserveTableApi(data);
      const msg = res.message || 'Đặt bàn trước thành công';
      setTables((prev) =>
        prev.map((t) => (t.id === data.tableId ? { ...t, status: 'RESERVED', updatedAt: new Date().toISOString() } : t))
      );
      setApiNotice(msg);
      return { success: true, message: msg };
    } catch (err: any) {
      console.error('API reserveTable failed:', err);
      const msg = err?.message || 'Đặt bàn trước thất bại';
      setApiError(msg);
      return { success: false, message: msg };
    }
  };

  /**
   * Empty Table (POST /restaurant/api/table/empty?restaurantId={restaurantId}&floorId={floorId}&tableId={tableId})
   */
  const emptyTable = async (
    restaurantId: number,
    floorId: number,
    tableId: number
  ): Promise<{ success: boolean; message?: string }> => {
    setApiError(null);
    try {
      const res = await emptyTableApi(restaurantId, floorId, tableId);
      const msg = res.message || 'Bàn ăn đã được chuyển về trạng thái trống (EMPTY)';
      setTables((prev) =>
        prev.map((t) => (t.id === tableId ? { ...t, status: 'EMPTY', updatedAt: new Date().toISOString() } : t))
      );
      setApiNotice(msg);
      return { success: true, message: msg };
    } catch (err: any) {
      console.error('API emptyTable failed:', err);
      const msg = err?.message || 'Chuyển bàn về trạng thái EMPTY thất bại';
      setApiError(msg);
      return { success: false, message: msg };
    }
  };

  /**
   * Block Table (POST /restaurant/api/table/block?tableId={tableId})
   * Maps to block(@RequestParam("tableId") Long tableId) in TableController (table-api.md)
   */
  const blockTable = async (
    arg1: number,
    arg2?: number,
    arg3?: number
  ): Promise<{ success: boolean; message?: string }> => {
    setApiError(null);
    let tableId: number;
    let restaurantId: number | undefined;
    let floorId: number | undefined;

    if (arg2 !== undefined && arg3 !== undefined) {
      restaurantId = arg1;
      floorId = arg2;
      tableId = arg3;
    } else {
      tableId = arg1;
    }

    try {
      const res = await blockTableApi(tableId, restaurantId, floorId);
      const msg = res.message || 'Đã khóa bàn (BLOCKED) thành công';
      setTables((prev) =>
        prev.map((t) => (t.id === tableId ? { ...t, status: 'BLOCKED', updatedAt: new Date().toISOString() } : t))
      );
      setApiNotice(msg);
      return { success: true, message: msg };
    } catch (err: any) {
      console.error('API blockTable failed:', err);
      const msg = err?.message || 'Khóa bàn thất bại';
      setApiError(msg);
      return { success: false, message: msg };
    }
  };

  /**
   * Delete / Block Table
   */
  const deleteTable = async (tableId: number): Promise<{ success: boolean; message?: string }> => {
    const tbl = tables.find((t) => t.id === tableId);
    if (tbl) {
      const resId = tbl.restaurantId || selectedRestaurantId || 1;
      return blockTable(resId, tbl.floorId, tableId);
    }
    const now = new Date().toISOString();
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, status: 'BLOCKED', updatedAt: now } : t))
    );
    return { success: true, message: 'Đã chuyển trạng thái bàn sang Tạm khóa' };
  };

  /**
   * Reactivate / Empty Table
   */
  const reactivateTable = async (tableId: number): Promise<{ success: boolean; message?: string }> => {
    const tbl = tables.find((t) => t.id === tableId);
    if (tbl) {
      const resId = tbl.restaurantId || selectedRestaurantId || 1;
      return emptyTable(resId, tbl.floorId, tableId);
    }
    const now = new Date().toISOString();
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, status: 'EMPTY', updatedAt: now } : t))
    );
    return { success: true, message: 'Đã kích hoạt lại bàn' };
  };

  /**
   * Get Single Table by ID (GET /restaurant/api/table/{id})
   */
  const getTableById = useCallback(async (id: number): Promise<TableEntity | null> => {
    try {
      const res = await getTableByIdApi(id);
      if (res && res.body) {
        return res.body;
      }
    } catch (err: any) {
      console.warn(`getTableByIdApi failed for ID #${id}, falling back to local memory:`, err);
    }
    return tables.find((t) => t.id === id) || null;
  }, [tables]);

  /**
   * Lookup table by QR code (GET /restaurant/api/table/qrCode/{qrCode})
   */
  const findTableByQrCode = useCallback(async (qrCode: string): Promise<TableDto | null> => {
    const cleanCode = (qrCode || '').replace(/^\$/, '').trim();
    if (!cleanCode) return null;

    try {
      const res = await findTableByQrCodeApi(cleanCode);
      if (res && res.body) {
        const dto = res.body;
        const tableNum = dto.index !== undefined && dto.index !== null ? String(dto.index) : (dto.tableNumber || '1');
        return {
          ...dto,
          tableNumber: tableNum,
        };
      }
    } catch (err: any) {
      console.warn(`findTableByQrCodeApi failed for '${cleanCode}', checking local memory:`, err);
    }

    const tbl = tablesRef.current.find(
      (t) =>
        t.qrCode === cleanCode ||
        t.qrCode === qrCode ||
        (t.qrCode && t.qrCode.toLowerCase() === cleanCode.toLowerCase()) ||
        String(t.id) === cleanCode ||
        t.tableNumber === cleanCode ||
        String(t.index) === cleanCode
    );
    if (!tbl) return null;

    const rest = restaurantsRef.current.find((r) => r.id === tbl.restaurantId);
    const flr = floorsRef.current.find((f) => f.id === tbl.floorId);

    const tableNum = tbl.index !== undefined && tbl.index !== null ? String(tbl.index) : (tbl.tableNumber || '1');

    return {
      id: tbl.id,
      restaurantId: tbl.restaurantId || rest?.id || 1,
      restaurantAddress: rest?.address || '',
      floorId: tbl.floorId,
      index: tbl.index ?? (tbl.tableNumber ? parseInt(tbl.tableNumber.replace(/\D/g, ''), 10) || 1 : 1),
      tableNumber: tableNum,
      qrCode: tbl.qrCode || cleanCode || `QR-${tbl.id}`,
      status: tbl.status,
      createdAt: tbl.createdAt,
      updatedAt: tbl.updatedAt,
      maxPerson: tbl.maxPerson || 4,
      restaurantName: rest?.name || 'Nhà hàng',
      floorIndex: flr?.index || 1,
    };
  }, []);

  /**
   * Ephemeral status update helper for client-side optimistic UI
   */
  const updateTableStatus = useCallback((tableId: number, status: TableStatus) => {
    const now = new Date().toISOString();
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, status, updatedAt: now } : t))
    );
  }, []);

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
        updateTable,
        reserveTable,
        emptyTable,
        blockTable,
        deleteTable,
        reactivateTable,
        getTableById,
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


