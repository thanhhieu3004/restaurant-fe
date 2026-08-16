import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { Floor, TableEntity, TableCreateRequest, TableStatus } from '../types/restaurant';
import {
  findAllRestaurantsApi,
  getRestaurantByIdApi,
  createRestaurantApi,
  updateRestaurantApi,
  deleteRestaurantApi,
  type RestaurantCreateRequest,
  type RestaurantUpdateRequest,
  type RestaurantEntity,
} from '../services/restaurantApi';
import {
  getFloorsByRestaurantApi,
  createFloorApi,
  deleteFloorApi,
  type FloorCreateRequest,
  type FloorEntity,
} from '../services/floorApi';
import {
  getAllTablesApi,
  getTableByIdApi,
  createTableApi,
  getTableQrImageBlobApi,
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

  // Async API operations matching restaurant-api.md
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

  // Floor API operations matching restaurant-api.md
  refreshFloors: (restaurantId?: number) => Promise<void>;
  createFloor: (
    data: FloorCreateRequest
  ) => Promise<{ success: boolean; data?: FloorEntity; message?: string }>;
  deleteFloor: (id: number) => Promise<{ success: boolean; message?: string }>;

  // Table API operations matching table-api.md
  refreshTables: () => Promise<void>;
  createTable: (
    data: TableCreateRequest
  ) => Promise<{ success: boolean; data?: TableEntity; message?: string }>;
  getTableById: (id: number) => Promise<TableEntity | null>;
  getTableQrBlob: (tableId: number) => Promise<Blob>;

  // Optional local status updater for ephemeral UI state (e.g. active order)
  updateTableStatus: (tableId: number, status: TableStatus) => void;

  // Helper Queries
  getFloorsByRestaurant: (restaurantId: number) => Floor[];
  getTablesByRestaurant: (restaurantId: number) => TableEntity[];
  getTablesByFloor: (floorId: number) => TableEntity[];
}

const RestaurantContext = createContext<RestaurantContextType | undefined>(undefined);

export const RestaurantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [restaurants, setRestaurants] = useState<RestaurantEntity[]>([]);
  const [floors, setFloors] = useState<Floor[]>([]);
  const [tables, setTables] = useState<TableEntity[]>([]);
  const [selectedRestaurantId, setSelectedRestaurantIdState] = useState<number | null>(null);

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isFloorsLoading, setIsFloorsLoading] = useState<boolean>(false);
  const [isTablesLoading, setIsTablesLoading] = useState<boolean>(false);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [isApiConnected, setIsApiConnected] = useState<boolean>(true);
  const [apiNotice, setApiNotice] = useState<string | null>(null);
  const [apiError, setApiError] = useState<string | null>(null);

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
   * GET /restaurant/api/floor?restaurantId={restaurantId}
   * Loads floors for a restaurant from backend API Gateway (findByRestaurantId)
   */
  const refreshFloors = useCallback(async (restaurantId?: number) => {
    const targetId = restaurantId ?? selectedRestaurantId;
    if (!targetId) return;

    setIsFloorsLoading(true);
    try {
      const result = await getFloorsByRestaurantApi(targetId);
      const list = Array.isArray(result.body) ? result.body : [];
      setFloors((prev) => {
        const otherFloors = prev.filter((f) => f.restaurantId !== targetId);
        return [...otherFloors, ...list];
      });
    } catch (err: any) {
      console.error(`API error when fetching floors for restaurant #${targetId}:`, err);
      setApiError(err?.message || `Không thể tải danh sách lầu của nhà hàng #${targetId}.`);
    } finally {
      setIsFloorsLoading(false);
    }
  }, [selectedRestaurantId]);

  /**
   * GET /restaurant/api/table
   * Loads all tables from backend API Gateway (getAll in TableController)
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

  // Fetch restaurants & tables on initial mount
  useEffect(() => {
    refreshRestaurants();
    refreshTables();
  }, [refreshRestaurants, refreshTables]);

  // Fetch floors whenever selectedRestaurantId changes
  useEffect(() => {
    if (selectedRestaurantId) {
      refreshFloors(selectedRestaurantId);
    }
  }, [selectedRestaurantId, refreshFloors]);

  // Helper Queries
  const getFloorsByRestaurant = (restaurantId: number) => {
    return floors
      .filter((f) => f.restaurantId === restaurantId)
      .sort((a, b) => a.index - b.index);
  };

  const getTablesByRestaurant = (restaurantId: number) => {
    // Find all floor IDs belonging to this restaurant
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
   * GET /restaurant/api/restaurant/{id}
   * Async Get Single Restaurant by ID (getRestaurantById)
   */
  const getRestaurantById = async (id: number): Promise<RestaurantEntity | null> => {
    try {
      const res = await getRestaurantByIdApi(id);
      return res.body;
    } catch (err: any) {
      console.error(`Failed to fetch restaurant #${id} from API:`, err);
      setApiError(err?.message || `Không thể tải thông tin chi tiết nhà hàng ID #${id}`);
      return null;
    }
  };

  /**
   * POST /restaurant/api/restaurant
   * Async Create Restaurant (createRestaurant)
   */
  const createRestaurant = async (
    data: RestaurantCreateRequest
  ): Promise<{ success: boolean; data?: RestaurantEntity; message?: string }> => {
    setIsLoading(true);
    setApiError(null);
    try {
      const response = await createRestaurantApi(data);
      const newRestaurant = response.body;

      if (newRestaurant) {
        setRestaurants((prev) => [newRestaurant, ...prev]);
        setSelectedRestaurantIdState(newRestaurant.id);
      } else {
        await refreshRestaurants();
      }

      setApiNotice(response.message || 'Tạo nhà hàng thành công');
      setIsLoading(false);
      return { success: true, data: newRestaurant, message: response.message };
    } catch (err: any) {
      console.error('Lỗi khi tạo nhà hàng qua API:', err);
      const errorMsg = err?.message || 'Lỗi kết nối máy chủ khi tạo nhà hàng';
      setApiError(errorMsg);
      setIsLoading(false);
      return { success: false, message: errorMsg };
    }
  };

  /**
   * PUT /restaurant/api/restaurant/{id}
   * Async Update Restaurant (updateRestaurant)
   */
  const updateRestaurant = async (
    id: number,
    data: RestaurantUpdateRequest
  ): Promise<{ success: boolean; data?: RestaurantEntity; message?: string }> => {
    setIsLoading(true);
    setApiError(null);
    try {
      const response = await updateRestaurantApi(id, data);
      const updated = response.body;

      if (updated) {
        setRestaurants((prev) => prev.map((r) => (r.id === id ? updated : r)));
      } else {
        await refreshRestaurants();
      }

      setApiNotice(response.message || 'Cập nhật nhà hàng thành công');
      setIsLoading(false);
      return { success: true, data: updated, message: response.message };
    } catch (err: any) {
      console.error(`Lỗi khi cập nhật nhà hàng ID #${id} qua API:`, err);
      const errorMsg = err?.message || `Lỗi kết nối máy chủ khi cập nhật nhà hàng ID #${id}`;
      setApiError(errorMsg);
      setIsLoading(false);
      return { success: false, message: errorMsg };
    }
  };

  /**
   * DELETE /restaurant/api/restaurant/{id}
   * Async Delete Restaurant (deleteRestaurant)
   */
  const deleteRestaurant = async (
    id: number
  ): Promise<{ success: boolean; message?: string }> => {
    setIsLoading(true);
    setApiError(null);
    try {
      const response = await deleteRestaurantApi(id);

      setRestaurants((prev) => prev.filter((r) => r.id !== id));
      setFloors((prev) => prev.filter((f) => f.restaurantId !== id));
      setTables((prev) => prev.filter((t) => t.restaurantId !== id));

      if (selectedRestaurantId === id) {
        const remaining = restaurants.filter((r) => r.id !== id);
        if (remaining.length > 0) {
          setSelectedRestaurantIdState(remaining[0].id);
        } else {
          setSelectedRestaurantIdState(null);
        }
      }

      setApiNotice(response.message || 'Xóa nhà hàng thành công');
      setIsLoading(false);
      return { success: true, message: response.message };
    } catch (err: any) {
      console.error(`Lỗi khi xóa nhà hàng ID #${id} qua API:`, err);
      const errorMsg = err?.message || `Lỗi kết nối máy chủ khi xóa nhà hàng ID #${id}`;
      setApiError(errorMsg);
      setIsLoading(false);
      return { success: false, message: errorMsg };
    }
  };

  /**
   * POST /restaurant/api/floor
   * Async Create Floor (createFloor)
   */
  const createFloor = async (
    data: FloorCreateRequest
  ): Promise<{ success: boolean; data?: FloorEntity; message?: string }> => {
    setIsFloorsLoading(true);
    setApiError(null);
    try {
      const response = await createFloorApi(data);
      const newFloor = response.body;

      if (newFloor) {
        setFloors((prev) => {
          const exists = prev.some((f) => f.id === newFloor.id);
          if (exists) {
            return prev.map((f) => (f.id === newFloor.id ? newFloor : f));
          }
          return [...prev, newFloor];
        });
      } else {
        await refreshFloors(data.restaurantId);
      }

      setApiNotice(response.message || 'Tạo lầu thành công');
      setIsFloorsLoading(false);
      return { success: true, data: newFloor, message: response.message };
    } catch (err: any) {
      console.error('Lỗi khi tạo lầu qua API:', err);
      const errorMsg = err?.message || 'Lỗi kết nối máy chủ khi tạo lầu';
      setApiError(errorMsg);
      setIsFloorsLoading(false);
      return { success: false, message: errorMsg };
    }
  };

  /**
   * DELETE /restaurant/api/floor?id={id}
   * Async Delete Floor (deleteFloor)
   */
  const deleteFloor = async (
    id: number
  ): Promise<{ success: boolean; message?: string }> => {
    setIsFloorsLoading(true);
    setApiError(null);
    try {
      const response = await deleteFloorApi(id);
      setFloors((prev) => prev.filter((f) => f.id !== id));
      setTables((prev) => prev.filter((t) => t.floorId !== id));

      setApiNotice(response.message || 'Xóa lầu thành công');
      setIsFloorsLoading(false);
      return { success: true, message: response.message };
    } catch (err: any) {
      console.error(`Lỗi khi xóa lầu ID #${id} qua API:`, err);
      const errorMsg = err?.message || `Lỗi kết nối máy chủ khi xóa lầu ID #${id}`;
      setApiError(errorMsg);
      setIsFloorsLoading(false);
      return { success: false, message: errorMsg };
    }
  };

  /**
   * POST /restaurant/api/table
   * Async Create Table (create in TableController)
   */
  const createTable = async (
    data: TableCreateRequest
  ): Promise<{ success: boolean; data?: TableEntity; message?: string }> => {
    setIsTablesLoading(true);
    setApiError(null);
    try {
      const response = await createTableApi(data);
      const newTable = response.body;

      if (newTable) {
        setTables((prev) => {
          const exists = prev.some((t) => t.id === newTable.id);
          if (exists) {
            return prev.map((t) => (t.id === newTable.id ? newTable : t));
          }
          return [...prev, newTable];
        });
      }

      // Refetch table list from backend to guarantee complete sync
      await refreshTables();

      setApiNotice(response.message || 'Tạo bàn thành công');
      setIsTablesLoading(false);
      return { success: true, data: newTable, message: response.message };
    } catch (err: any) {
      console.error('Lỗi khi tạo bàn qua API:', err);
      const errorMsg = err?.message || 'Lỗi kết nối máy chủ khi tạo bàn';
      setApiError(errorMsg);
      setIsTablesLoading(false);
      return { success: false, message: errorMsg };
    }
  };

  /**
   * GET /restaurant/api/table/{id}
   * Async Get Single Table by ID (getById in TableController)
   */
  const getTableById = async (id: number): Promise<TableEntity | null> => {
    try {
      const res = await getTableByIdApi(id);
      return res.body;
    } catch (err: any) {
      console.error(`Failed to fetch table #${id} from API:`, err);
      setApiError(err?.message || `Không thể tải thông tin chi tiết bàn ID #${id}`);
      return null;
    }
  };

  /**
   * GET /restaurant/api/table/qr/{tableId}
   * Async Get Table QR image as Blob (generateTableQr in TableController)
   */
  const getTableQrBlob = async (tableId: number): Promise<Blob> => {
    return await getTableQrImageBlobApi(tableId);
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
        refreshRestaurants,
        getRestaurantById,
        createRestaurant,
        updateRestaurant,
        deleteRestaurant,
        refreshFloors,
        createFloor,
        deleteFloor,
        refreshTables,
        createTable,
        getTableById,
        getTableQrBlob,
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


