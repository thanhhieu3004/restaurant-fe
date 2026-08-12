import React, { createContext, useContext, useState, useEffect } from 'react';
import type { Reservation, ReserveStatus } from '../types/reservation';
import { canTransitionReserveStatus } from '../types/reservation';
import { initialReservations } from '../mock/initialReservationData';
import { useRestaurant } from './RestaurantContext';

interface ReservationContextType {
  reservations: Reservation[];
  
  // Actions
  addReservation: (
    data: Omit<Reservation, 'id' | 'createdAt' | 'updatedAt' | 'status'> & { status?: ReserveStatus }
  ) => Reservation;
  updateReservation: (
    id: number,
    data: Partial<Omit<Reservation, 'id' | 'createdAt'>>
  ) => void;
  updateReservationStatus: (id: number, newStatus: ReserveStatus) => boolean;
  deleteReservation: (id: number) => void;
  
  // Query Helpers
  getReservationsByRestaurant: (restaurantId: number) => Reservation[];
  getReservationsByFloor: (floorId: number) => Reservation[];
  getReservationsByTable: (tableId: number) => Reservation[];
  
  // Reset
  resetToDefaultData: () => void;
}

const ReservationContext = createContext<ReservationContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY_RESERVATIONS = 'restaurant_os_reservations_v1';

export const ReservationProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { updateTableStatus } = useRestaurant();

  const [reservations, setReservations] = useState<Reservation[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_RESERVATIONS);
      return saved ? JSON.parse(saved) : initialReservations;
    } catch {
      return initialReservations;
    }
  });

  // Sync to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_RESERVATIONS, JSON.stringify(reservations));
    } catch (e) {
      console.error('Failed to save reservations to localStorage:', e);
    }
  }, [reservations]);

  // Query Helpers
  const getReservationsByRestaurant = (restaurantId: number) => {
    return reservations.filter((r) => r.restaurantId === restaurantId);
  };

  const getReservationsByFloor = (floorId: number) => {
    return reservations.filter((r) => r.floorId === floorId);
  };

  const getReservationsByTable = (tableId: number) => {
    return reservations.filter((r) => r.tableId === tableId);
  };

  // Add Reservation
  const addReservation = (
    data: Omit<Reservation, 'id' | 'createdAt' | 'updatedAt' | 'status'> & { status?: ReserveStatus }
  ): Reservation => {
    const now = new Date().toISOString();
    const newId = Date.now();
    const newReservation: Reservation = {
      ...data,
      id: newId,
      status: data.status || 'CONFIRMED',
      createdAt: now,
      updatedAt: now,
    };

    setReservations((prev) => [newReservation, ...prev]);

    // Automatically set the table status to 'RESERVED' if reservation is confirmed
    if (newReservation.status === 'CONFIRMED') {
      updateTableStatus(data.tableId, 'RESERVED');
    }

    return newReservation;
  };

  // Update Reservation details
  const updateReservation = (
    id: number,
    data: Partial<Omit<Reservation, 'id' | 'createdAt'>>
  ) => {
    const now = new Date().toISOString();
    setReservations((prev) =>
      prev.map((r) => {
        if (r.id === id) {
          const updated = { ...r, ...data, updatedAt: now };
          return updated;
        }
        return r;
      })
    );
  };

  // Update Status adhering to valid transitions
  const updateReservationStatus = (id: number, newStatus: ReserveStatus): boolean => {
    const target = reservations.find((r) => r.id === id);
    if (!target) return false;

    if (!canTransitionReserveStatus(target.status, newStatus)) {
      console.warn(`Invalid reservation status transition from ${target.status} to ${newStatus}`);
      return false;
    }

    const now = new Date().toISOString();
    setReservations((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: newStatus, updatedAt: now } : r))
    );

    // Sync table status
    if (newStatus === 'CHECKED_IN') {
      updateTableStatus(target.tableId, 'OCCUPIED');
    } else if (newStatus === 'CANCELLED') {
      updateTableStatus(target.tableId, 'EMPTY');
    }

    return true;
  };

  // Delete Reservation
  const deleteReservation = (id: number) => {
    setReservations((prev) => prev.filter((r) => r.id !== id));
  };

  const resetToDefaultData = () => {
    setReservations(initialReservations);
    localStorage.removeItem(LOCAL_STORAGE_KEY_RESERVATIONS);
  };

  return (
    <ReservationContext.Provider
      value={{
        reservations,
        addReservation,
        updateReservation,
        updateReservationStatus,
        deleteReservation,
        getReservationsByRestaurant,
        getReservationsByFloor,
        getReservationsByTable,
        resetToDefaultData,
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
