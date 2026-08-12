import React, { createContext, useContext, useState, useEffect } from 'react';
import type { Restaurant, Floor, Table, TableStatus } from '../types/restaurant';
import { initialRestaurants, initialFloors, initialTables } from '../mock/initialData';

interface RestaurantContextType {
  restaurants: Restaurant[];
  floors: Floor[];
  tables: Table[];
  selectedRestaurantId: number;
  setSelectedRestaurantId: (id: number) => void;
  
  // Restaurant CRUD
  addRestaurant: (data: Omit<Restaurant, 'id' | 'createdAt' | 'updatedAt'>) => Restaurant;
  updateRestaurant: (id: number, data: Partial<Omit<Restaurant, 'id' | 'createdAt'>>) => void;
  deleteRestaurant: (id: number) => void;
  
  // Floor CRUD
  addFloor: (data: Omit<Floor, 'id' | 'createdAt' | 'updatedAt'>) => Floor;
  updateFloor: (id: number, data: Partial<Omit<Floor, 'id' | 'createdAt'>>) => void;
  deleteFloor: (id: number) => void;
  
  // Table CRUD
  addTable: (data: Omit<Table, 'id' | 'createdAt' | 'updatedAt' | 'qrCode'>) => Table;
  updateTable: (id: number, data: Partial<Omit<Table, 'id' | 'createdAt'>>) => void;
  updateTableStatus: (tableId: number, status: TableStatus) => void;
  deleteTable: (id: number) => void;
  
  // Helper Queries
  getFloorsByRestaurant: (restaurantId: number) => Floor[];
  getTablesByRestaurant: (restaurantId: number) => Table[];
  getTablesByFloor: (floorId: number) => Table[];
  
  // Utility
  resetToDefaultData: () => void;
}

const RestaurantContext = createContext<RestaurantContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY_RESTAURANTS = 'restaurant_os_restaurants_v1';
const LOCAL_STORAGE_KEY_FLOORS = 'restaurant_os_floors_v1';
const LOCAL_STORAGE_KEY_TABLES = 'restaurant_os_tables_v1';
const LOCAL_STORAGE_KEY_SELECTED_RES = 'restaurant_os_selected_res_id_v1';

export const RestaurantProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [restaurants, setRestaurants] = useState<Restaurant[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_RESTAURANTS);
      return saved ? JSON.parse(saved) : initialRestaurants;
    } catch {
      return initialRestaurants;
    }
  });

  const [floors, setFloors] = useState<Floor[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_FLOORS);
      return saved ? JSON.parse(saved) : initialFloors;
    } catch {
      return initialFloors;
    }
  });

  const [tables, setTables] = useState<Table[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_TABLES);
      return saved ? JSON.parse(saved) : initialTables;
    } catch {
      return initialTables;
    }
  });

  const [selectedRestaurantId, setSelectedRestaurantIdState] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_SELECTED_RES);
      if (saved) return parseInt(saved, 10);
    } catch {
      // fallback
    }
    return initialRestaurants[0]?.id || 1;
  });

  // Sync to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_RESTAURANTS, JSON.stringify(restaurants));
    } catch (e) {
      console.error(e);
    }
  }, [restaurants]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_FLOORS, JSON.stringify(floors));
    } catch (e) {
      console.error(e);
    }
  }, [floors]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_TABLES, JSON.stringify(tables));
    } catch (e) {
      console.error(e);
    }
  }, [tables]);

  const setSelectedRestaurantId = (id: number) => {
    setSelectedRestaurantIdState(id);
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_SELECTED_RES, id.toString());
    } catch (e) {
      console.error(e);
    }
  };

  // Helper Queries
  const getFloorsByRestaurant = (restaurantId: number) => {
    return floors
      .filter((f) => f.restaurantId === restaurantId)
      .sort((a, b) => a.index - b.index);
  };

  const getTablesByRestaurant = (restaurantId: number) => {
    return tables.filter((t) => t.restaurantId === restaurantId);
  };

  const getTablesByFloor = (floorId: number) => {
    return tables.filter((t) => t.floorId === floorId);
  };

  // Restaurant Actions
  const addRestaurant = (data: Omit<Restaurant, 'id' | 'createdAt' | 'updatedAt'>): Restaurant => {
    const now = new Date().toISOString();
    const newId = Date.now();
    const newRestaurant: Restaurant = {
      ...data,
      id: newId,
      createdAt: now,
      updatedAt: now,
    };
    setRestaurants((prev) => [newRestaurant, ...prev]);

    // Automatically create a default Floor 1 for this new restaurant
    const defaultFloor: Floor = {
      id: newId + 1,
      restaurantId: newId,
      index: 1,
      name: 'Tầng 1 - Sảnh chính',
      status: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    };
    setFloors((prev) => [...prev, defaultFloor]);

    return newRestaurant;
  };

  const updateRestaurant = (id: number, data: Partial<Omit<Restaurant, 'id' | 'createdAt'>>) => {
    const now = new Date().toISOString();
    setRestaurants((prev) =>
      prev.map((r) => (r.id === id ? { ...r, ...data, updatedAt: now } : r))
    );
  };

  const deleteRestaurant = (id: number) => {
    setRestaurants((prev) => prev.filter((r) => r.id !== id));
    // Cascade delete floors & tables
    setFloors((prev) => prev.filter((f) => f.restaurantId !== id));
    setTables((prev) => prev.filter((t) => t.restaurantId !== id));

    // Update selected ID if deleted
    if (selectedRestaurantId === id) {
      const remaining = restaurants.filter((r) => r.id !== id);
      if (remaining.length > 0) {
        setSelectedRestaurantId(remaining[0].id);
      }
    }
  };

  // Floor Actions
  const addFloor = (data: Omit<Floor, 'id' | 'createdAt' | 'updatedAt'>): Floor => {
    const now = new Date().toISOString();
    const newId = Date.now();
    const newFloor: Floor = {
      ...data,
      id: newId,
      createdAt: now,
      updatedAt: now,
    };
    setFloors((prev) => [...prev, newFloor]);
    return newFloor;
  };

  const updateFloor = (id: number, data: Partial<Omit<Floor, 'id' | 'createdAt'>>) => {
    const now = new Date().toISOString();
    setFloors((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...data, updatedAt: now } : f))
    );
  };

  const deleteFloor = (id: number) => {
    setFloors((prev) => prev.filter((f) => f.id !== id));
    // Cascade delete tables in this floor
    setTables((prev) => prev.filter((t) => t.floorId !== id));
  };

  // Table Actions
  const addTable = (data: Omit<Table, 'id' | 'createdAt' | 'updatedAt' | 'qrCode'>): Table => {
    const now = new Date().toISOString();
    const newId = Date.now();
    const qrCode = `https://restaurant-os.app/qr/res-${data.restaurantId}-tbl-${newId}`;
    const newTable: Table = {
      ...data,
      id: newId,
      qrCode,
      createdAt: now,
      updatedAt: now,
    };
    setTables((prev) => [...prev, newTable]);
    return newTable;
  };

  const updateTable = (id: number, data: Partial<Omit<Table, 'id' | 'createdAt'>>) => {
    const now = new Date().toISOString();
    setTables((prev) =>
      prev.map((t) => (t.id === id ? { ...t, ...data, updatedAt: now } : t))
    );
  };

  const updateTableStatus = (tableId: number, status: TableStatus) => {
    const now = new Date().toISOString();
    setTables((prev) =>
      prev.map((t) => (t.id === tableId ? { ...t, status, updatedAt: now } : t))
    );
  };

  const deleteTable = (id: number) => {
    setTables((prev) => prev.filter((t) => t.id !== id));
  };

  const resetToDefaultData = () => {
    setRestaurants(initialRestaurants);
    setFloors(initialFloors);
    setTables(initialTables);
    setSelectedRestaurantIdState(initialRestaurants[0].id);
    localStorage.removeItem(LOCAL_STORAGE_KEY_RESTAURANTS);
    localStorage.removeItem(LOCAL_STORAGE_KEY_FLOORS);
    localStorage.removeItem(LOCAL_STORAGE_KEY_TABLES);
    localStorage.removeItem(LOCAL_STORAGE_KEY_SELECTED_RES);
  };

  return (
    <RestaurantContext.Provider
      value={{
        restaurants,
        floors,
        tables,
        selectedRestaurantId,
        setSelectedRestaurantId,
        addRestaurant,
        updateRestaurant,
        deleteRestaurant,
        addFloor,
        updateFloor,
        deleteFloor,
        addTable,
        updateTable,
        updateTableStatus,
        deleteTable,
        getFloorsByRestaurant,
        getTablesByRestaurant,
        getTablesByFloor,
        resetToDefaultData,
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
