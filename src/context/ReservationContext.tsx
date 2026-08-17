import React, { createContext, useContext, useState, useCallback } from 'react';
import type {
  ReserveEntity,
  ReserveTableRequest,
  ReserveStatus,
} from '../types/reservation';
import {
  findAllReservationsApi,
  findReservationsByRestaurantIdApi,
  getReservationByIdApi,
  reserveTableApi,
  checkinReservationApi,
  cancelReservationApi,
  findReservationsByCustomerPhoneApi,
  deleteByStatusCheckinApi,
} from '../services/reservationApi';
import { useRestaurant } from './RestaurantContext';

interface ReservationContextType {
  reservations: ReserveEntity[];
  isLoading: boolean;
  error: string | null;
  filterRestaurantId: number | null;

  // Real backend API actions matching reservation-api.md
  fetchReservations: (restaurantId?: number | null) => Promise<void>;
  fetchReservationsByRestaurant: (restaurantId: number) => Promise<void>;
  fetchReservationsByCustomerPhone: (customerPhone: string) => Promise<ReserveEntity[]>;
  getReservationById: (id: number) => Promise<ReserveEntity>;
  reserveTable: (request: ReserveTableRequest) => Promise<boolean>;
  checkinReservation: (id: number) => Promise<ReserveEntity>;
  cancelReservation: (id: number) => Promise<ReserveEntity>;
  deleteCheckedInReservations: (ids: number[]) => Promise<boolean>;

  // Status transition helper matching Spring Boot endpoints
  updateReservationStatus: (id: number, newStatus: ReserveStatus) => Promise<boolean>;

  // State helpers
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
  const [filterRestaurantId, setFilterRestaurantIdState] = useState<number | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  /**
   * Fetch full list of reservations from backend:
   * - If restaurantId is specified -> GET /reservation/api/reservation/restaurant/{restaurantId}
   * - Otherwise -> GET /reservation/api/reservation
   * Backend returns ApiResponse<List<ReserveEntity>>
   */
  const fetchReservations = useCallback(
    async (restaurantId = filterRestaurantId) => {
      setIsLoading(true);
      setError(null);
      try {
        const response =
          restaurantId !== null && restaurantId !== undefined
            ? await findReservationsByRestaurantIdApi(restaurantId)
            : await findAllReservationsApi();

        if (response?.body && Array.isArray(response.body)) {
          setReservations(response.body);
        } else {
          setReservations([]);
        }
      } catch (err: any) {
        const message =
          err?.message ||
          (restaurantId
            ? `Không thể tải danh sách lịch đặt bàn của nhà hàng #${restaurantId}`
            : 'Không thể tải danh sách lịch đặt bàn từ máy chủ');
        setError(message);
        setReservations([]);
        console.error('[Reservation API] Fetch error:', err);
      } finally {
        setIsLoading(false);
      }
    },
    [filterRestaurantId]
  );

  /**
   * Helper for viewing reservations by restaurant
   * GET /reservation/api/reservation/restaurant/{restaurantId}
   */
  const fetchReservationsByRestaurant = useCallback(
    async (restaurantId: number) => {
      setFilterRestaurantIdState(restaurantId);
      await fetchReservations(restaurantId);
    },
    [fetchReservations]
  );

  const setFilterRestaurantId = (restaurantId: number | null) => {
    setFilterRestaurantIdState(restaurantId);
  };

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
        await fetchReservations(filterRestaurantId);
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

      // Refresh list to keep synchronization
      await fetchReservations(filterRestaurantId);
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
      await fetchReservations(filterRestaurantId);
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
   * Delete checked-in reservations: DELETE /reservation/api/reservation/reserve/checkin
   * Body: List<Long> (e.g. [1, 2, 3])
   */
  const deleteCheckedInReservations = async (ids: number[]): Promise<boolean> => {
    if (!ids || ids.length === 0) return false;
    setIsLoading(true);
    setError(null);
    try {
      await deleteByStatusCheckinApi(ids);
      // Remove deleted entities from local list
      setReservations((prev) => prev.filter((r) => !ids.includes(r.id)));
      // Refetch from backend to ensure synchronization
      await fetchReservations(filterRestaurantId);
      return true;
    } catch (err: any) {
      const message = err?.message || 'Lỗi khi xóa các lịch đặt bàn đã check-in';
      setError(message);
      console.error('[Reservation API] deleteCheckedInReservations error:', err);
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

  const refresh = async () => {
    await fetchReservations(filterRestaurantId);
  };

  const clearError = () => {
    setError(null);
  };

  return (
    <ReservationContext.Provider
      value={{
        reservations,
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
        deleteCheckedInReservations,
        updateReservationStatus,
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

