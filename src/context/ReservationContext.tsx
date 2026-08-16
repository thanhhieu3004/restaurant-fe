import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type {
  ReserveEntity,
  ReserveTableRequest,
  ReserveStatus,
  SpringPage,
} from '../types/reservation';
import {
  findAllReservationsApi,
  findReservationsByRestaurantIdApi,
  getReservationByIdApi,
  reserveTableApi,
  checkinReservationApi,
  cancelReservationApi,
  findReservationsByCustomerPhoneApi,
} from '../services/reservationApi';
import { useRestaurant } from './RestaurantContext';

interface ReservationContextType {
  reservations: ReserveEntity[];
  pageData: SpringPage<ReserveEntity> | null;
  currentPage: number;
  pageSize: number;
  totalPages: number;
  totalElements: number;
  isLoading: boolean;
  error: string | null;
  filterRestaurantId: number | null;

  // Real backend API actions matching reservation-api.md
  fetchReservations: (page?: number, size?: number, restaurantId?: number | null) => Promise<void>;
  fetchReservationsByRestaurant: (restaurantId: number, page?: number, size?: number) => Promise<void>;
  fetchReservationsByCustomerPhone: (customerPhone: string) => Promise<ReserveEntity[]>;
  getReservationById: (id: number) => Promise<ReserveEntity>;
  reserveTable: (request: ReserveTableRequest) => Promise<boolean>;
  checkinReservation: (id: number) => Promise<ReserveEntity>;
  cancelReservation: (id: number) => Promise<ReserveEntity>;

  // Status transition helper matching Spring Boot endpoints
  updateReservationStatus: (id: number, newStatus: ReserveStatus) => Promise<boolean>;

  // Pagination, filter & state helpers
  setPage: (page: number) => void;
  setPageSize: (size: number) => void;
  setFilterRestaurantId: (restaurantId: number | null) => void;
  refresh: () => Promise<void>;
  clearError: () => void;

  // Compatibility helper for create modals
  addReservation: (request: ReserveTableRequest) => Promise<boolean>;
}

const ReservationContext = createContext<ReservationContextType | undefined>(undefined);

export const ReservationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { updateTableStatus } = useRestaurant();

  const [reservations, setReservations] = useState<ReserveEntity[]>([]);
  const [pageData, setPageData] = useState<SpringPage<ReserveEntity> | null>(null);
  const [currentPage, setCurrentPage] = useState<number>(0);
  const [pageSize, setPageSizeState] = useState<number>(10);
  const [filterRestaurantId, setFilterRestaurantIdState] = useState<number | null>(null);
  const [totalPages, setTotalPages] = useState<number>(0);
  const [totalElements, setTotalElements] = useState<number>(0);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch paginated list of reservations:
   * - If restaurantId is specified -> GET /reservation/api/reservation/restaurant/{restaurantId}?page={page}&size={size}
   * - Otherwise -> GET /reservation/api/reservation?page={page}&size={size}
   */
  const fetchReservations = useCallback(
    async (page = currentPage, size = pageSize, restaurantId = filterRestaurantId) => {
      setIsLoading(true);
      setError(null);
      try {
        const response =
          restaurantId !== null && restaurantId !== undefined
            ? await findReservationsByRestaurantIdApi(restaurantId, page, size)
            : await findAllReservationsApi(page, size);

        if (response?.body) {
          const p = response.body;
          setPageData(p);
          setReservations(p.content || []);
          setCurrentPage(p.number ?? page);
          setPageSizeState(p.size ?? size);
          setTotalPages(p.totalPages ?? 0);
          setTotalElements(p.totalElements ?? 0);
        } else {
          setReservations([]);
          setPageData(null);
          setTotalPages(0);
          setTotalElements(0);
        }
      } catch (err: any) {
        const message =
          err?.message ||
          (restaurantId
            ? `Không thể tải danh sách lịch đặt bàn của nhà hàng #${restaurantId}`
            : 'Không thể tải danh sách lịch đặt bàn từ máy chủ');
        setError(message);
        setReservations([]);
        setPageData(null);
        setTotalPages(0);
        setTotalElements(0);
        console.error('[Reservation API] Fetch error:', err);
      } finally {
        setIsLoading(false);
      }
    },
    [currentPage, pageSize, filterRestaurantId]
  );

  /**
   * Explicit helper for viewing reservations by restaurant
   * GET /reservation/api/reservation/restaurant/{restaurantId}?page={page}&size={size}
   */
  const fetchReservationsByRestaurant = useCallback(
    async (restaurantId: number, page = 0, size = pageSize) => {
      setFilterRestaurantIdState(restaurantId);
      setCurrentPage(page);
      await fetchReservations(page, size, restaurantId);
    },
    [pageSize, fetchReservations]
  );

  const setFilterRestaurantId = (restaurantId: number | null) => {
    setFilterRestaurantIdState(restaurantId);
    setCurrentPage(0);
  };

  // Initial fetch on mount or when page/pageSize/filter changes
  useEffect(() => {
    fetchReservations(currentPage, pageSize, filterRestaurantId);
  }, [currentPage, pageSize, filterRestaurantId, fetchReservations]);

  /**
   * Fetch single reservation detail: GET /reservation/api/reservation/{id}
   */
  const getReservationById = async (id: number): Promise<ReserveEntity> => {
    try {
      const response = await getReservationByIdApi(id);
      if (!response.body) {
        throw new Error(response.message || `Không tìm thấy thông tin đặt bàn #${id}`);
      }
      return response.body;
    } catch (err: any) {
      console.error(`[Reservation API] getById #${id} error:`, err);
      throw err;
    }
  };

  /**
   * Reserve a table: POST /reservation/api/reservation/reserve
   */
  const reserveTable = async (request: ReserveTableRequest): Promise<boolean> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await reserveTableApi(request);
      if (response.body === true || response.body !== null) {
        // Sync table status if table API is connected
        if (request.tableId) {
          updateTableStatus(request.tableId, 'RESERVED');
        }
        // Refetch current list to reflect newly created reservation
        await fetchReservations(0, pageSize, filterRestaurantId);
        return true;
      }
      throw new Error(response.message || 'Đặt bàn không thành công');
    } catch (err: any) {
      const message = err?.message || 'Lỗi khi đặt bàn';
      setError(message);
      console.error('[Reservation API] reserveTable error:', err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Check-in reservation: POST /reservation/api/reservation/checkin/{id}
   */
  const checkinReservation = async (id: number): Promise<ReserveEntity> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await checkinReservationApi(id);
      const updatedEntity = response.body;

      if (updatedEntity) {
        // Update local item in list
        setReservations((prev) =>
          prev.map((r) => (r.id === id ? updatedEntity : r))
        );
        // Sync table status to OCCUPIED
        if (updatedEntity.tableId) {
          updateTableStatus(updatedEntity.tableId, 'OCCUPIED');
        }
      }

      // Refresh list to keep page synchronization
      await fetchReservations(currentPage, pageSize, filterRestaurantId);
      return updatedEntity;
    } catch (err: any) {
      const message = err?.message || `Lỗi khi check-in lịch đặt bàn #${id}`;
      setError(message);
      console.error(`[Reservation API] checkinReservation #${id} error:`, err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Cancel reservation: POST /reservation/api/reservation/cancel/{id}
   */
  const cancelReservation = async (id: number): Promise<ReserveEntity> => {
    setIsLoading(true);
    setError(null);
    try {
      const response = await cancelReservationApi(id);
      const updatedEntity = response.body;

      if (updatedEntity) {
        // Update local item in list
        setReservations((prev) =>
          prev.map((r) => (r.id === id ? updatedEntity : r))
        );
        // Sync table status to EMPTY
        if (updatedEntity.tableId) {
          updateTableStatus(updatedEntity.tableId, 'EMPTY');
        }
      }

      // Refresh list
      await fetchReservations(currentPage, pageSize, filterRestaurantId);
      return updatedEntity;
    } catch (err: any) {
      const message = err?.message || `Lỗi khi hủy lịch đặt bàn #${id}`;
      setError(message);
      console.error(`[Reservation API] cancelReservation #${id} error:`, err);
      throw err;
    } finally {
      setIsLoading(false);
    }
  };

  /**
   * Fetch customer reservation history by phone number
   * GET /reservation/api/reservation/customer/{customerPhone}
   */
  const fetchReservationsByCustomerPhone = async (customerPhone: string): Promise<ReserveEntity[]> => {
    if (!customerPhone || !customerPhone.trim()) return [];
    try {
      const response = await findReservationsByCustomerPhoneApi(customerPhone);
      return response.body || [];
    } catch (err: any) {
      console.error(`[Reservation API] fetchReservationsByCustomerPhone error for ${customerPhone}:`, err);
      throw err;
    }
  };

  /**
   * Update reservation status based on ReserveStatus
   */
  const updateReservationStatus = async (id: number, newStatus: ReserveStatus): Promise<boolean> => {
    if (newStatus === 'CHECKED_IN') {
      await checkinReservation(id);
      return true;
    } else if (newStatus === 'CANCELLED') {
      await cancelReservation(id);
      return true;
    }
    return false;
  };

  const setPage = (page: number) => {
    setCurrentPage(page);
  };

  const setPageSize = (size: number) => {
    setPageSizeState(size);
    setCurrentPage(0);
  };

  const refresh = async () => {
    await fetchReservations(currentPage, pageSize, filterRestaurantId);
  };

  const clearError = () => {
    setError(null);
  };

  return (
    <ReservationContext.Provider
      value={{
        reservations,
        pageData,
        currentPage,
        pageSize,
        totalPages,
        totalElements,
        isLoading,
        error,
        filterRestaurantId,
        fetchReservations,
        fetchReservationsByRestaurant,
        fetchReservationsByCustomerPhone,
        getReservationById,
        reserveTable,
        checkinReservation,
        cancelReservation,
        updateReservationStatus,
        setPage,
        setPageSize,
        setFilterRestaurantId,
        refresh,
        clearError,
        addReservation: reserveTable,
      }}
    >
      {children}
    </ReservationContext.Provider>
  );
};

export const useReservation = () => {
  const context = useContext(ReservationContext);
  if (!context) {
    throw new Error('useReservation must be used within a ReservationProvider');
  }
  return context;
};
