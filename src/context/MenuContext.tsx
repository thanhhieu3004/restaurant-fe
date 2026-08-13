import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { Category, Food, Combo, ComboDetail, ComboWithDetails } from '../types/food';
import {
  initialCategories,
  initialFoods,
  initialCombos,
  initialComboDetails,
} from '../mock/initialFoodData';
import { fetchMenuFromBackendApi, fetchCombosFromApi } from '../services/menuApi';

interface MenuContextType {
  categories: Category[];
  foods: Food[];
  combos: Combo[];
  comboDetails: ComboDetail[];

  // API State
  isLoadingMenu: boolean;
  isUsingApiData: boolean;
  apiError: string | null;
  refetchMenuFromApi: (includeCombos?: boolean) => Promise<void>;
  loadCombosFromApi: () => Promise<{ success: boolean; combos?: Combo[]; comboDetails?: ComboDetail[]; error?: string }>;

  // Category CRUD
  addCategory: (data: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>) => Category;
  updateCategory: (id: number, data: Partial<Omit<Category, 'id' | 'createdAt'>>) => void;
  deleteCategory: (id: number) => { success: boolean; message?: string };

  // Food CRUD
  addFood: (data: Omit<Food, 'id' | 'createdAt' | 'updatedAt'>) => Food;
  updateFood: (id: number, data: Partial<Omit<Food, 'id' | 'createdAt'>>) => void;
  deleteFood: (id: number) => void;

  // Combo CRUD & ComboDetails
  addCombo: (
    data: Omit<Combo, 'id' | 'createdAt' | 'updatedAt'>,
    selectedFoodIds?: number[]
  ) => Combo;
  updateCombo: (
    id: number,
    data: Partial<Omit<Combo, 'id' | 'createdAt'>>,
    selectedFoodIds?: number[]
  ) => void;
  deleteCombo: (id: number) => void;

  // Combo Detail Item Management
  addFoodToCombo: (comboId: number, foodId: number) => void;
  removeFoodFromCombo: (comboId: number, foodId: number) => void;
  setComboFoods: (comboId: number, foodIds: number[]) => void;

  // Helper Queries
  getCategoryById: (id: number) => Category | undefined;
  getFoodsByCategory: (categoryId: number) => Food[];
  getFoodsByCombo: (comboId: number) => Food[];
  getCombosByFood: (foodId: number) => Combo[];
  getComboWithDetails: (comboId: number) => ComboWithDetails | undefined;

  // Reset
  resetToDefaultMenuData: () => void;
}

const MenuContext = createContext<MenuContextType | undefined>(undefined);

const LOCAL_STORAGE_KEY_CATEGORIES = 'restaurant_os_categories_v1';
const LOCAL_STORAGE_KEY_FOODS = 'restaurant_os_foods_v1';
const LOCAL_STORAGE_KEY_COMBOS = 'restaurant_os_combos_v1';
const LOCAL_STORAGE_KEY_COMBO_DETAILS = 'restaurant_os_combo_details_v1';

export const MenuProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [categories, setCategories] = useState<Category[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_CATEGORIES);
      return saved ? JSON.parse(saved) : initialCategories;
    } catch {
      return initialCategories;
    }
  });

  const [foods, setFoods] = useState<Food[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_FOODS);
      return saved ? JSON.parse(saved) : initialFoods;
    } catch {
      return initialFoods;
    }
  });

  const [combos, setCombos] = useState<Combo[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_COMBOS);
      return saved ? JSON.parse(saved) : initialCombos;
    } catch {
      return initialCombos;
    }
  });

  const [comboDetails, setComboDetails] = useState<ComboDetail[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_COMBO_DETAILS);
      return saved ? JSON.parse(saved) : initialComboDetails;
    } catch {
      return initialComboDetails;
    }
  });

  // API Integration State
  const [isLoadingMenu, setIsLoadingMenu] = useState<boolean>(false);
  const [isUsingApiData, setIsUsingApiData] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  const loadCombosFromApi = useCallback(async () => {
    try {
      const result = await fetchCombosFromApi();
      if (result.success) {
        if (result.combos) setCombos(result.combos);
        if (result.comboDetails) setComboDetails(result.comboDetails);
      }
      return result;
    } catch (err) {
      return { success: false, error: String(err) };
    }
  }, []);

  const refetchMenuFromApi = useCallback(async (includeCombos = false) => {
    setIsLoadingMenu(true);
    setApiError(null);
    try {
      const result = await fetchMenuFromBackendApi(includeCombos);
      if (result.success) {
        if (result.categories && result.categories.length > 0) {
          setCategories(result.categories);
        }
        if (result.foods && result.foods.length > 0) {
          setFoods(result.foods);
        }
        if (result.combos && result.combos.length > 0) {
          setCombos(result.combos);
        }
        if (result.comboDetails && result.comboDetails.length > 0) {
          setComboDetails(result.comboDetails);
        }
        setIsUsingApiData(true);
      } else {
        setIsUsingApiData(false);
        setApiError(result.error || 'Không kết nối được API Gateway tại /menu/api/**');
      }
    } catch (err) {
      setIsUsingApiData(false);
      setApiError(String(err));
    } finally {
      setIsLoadingMenu(false);
    }
  }, []);

  useEffect(() => {
    // Initial startup on customer route or app load: do NOT fetch combo API
    refetchMenuFromApi(false);
  }, [refetchMenuFromApi]);

  // Sync to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_CATEGORIES, JSON.stringify(categories));
    } catch (e) {
      console.error(e);
    }
  }, [categories]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_FOODS, JSON.stringify(foods));
    } catch (e) {
      console.error(e);
    }
  }, [foods]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_COMBOS, JSON.stringify(combos));
    } catch (e) {
      console.error(e);
    }
  }, [combos]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_COMBO_DETAILS, JSON.stringify(comboDetails));
    } catch (e) {
      console.error(e);
    }
  }, [comboDetails]);

  // Helper Queries
  const getCategoryById = useCallback((id: number) => {
    return categories.find((c) => c.id === id);
  }, [categories]);

  const getFoodsByCategory = useCallback((categoryId: number) => {
    return foods.filter((f) => f.categoryId === categoryId);
  }, [foods]);

  const getFoodsByCombo = useCallback((comboId: number) => {
    const details = comboDetails.filter((cd) => cd.comboId === comboId);
    const foodIds = new Set(details.map((d) => d.foodId));
    return foods.filter((f) => foodIds.has(f.id));
  }, [comboDetails, foods]);

  const getCombosByFood = useCallback((foodId: number) => {
    const details = comboDetails.filter((cd) => cd.foodId === foodId);
    const comboIds = new Set(details.map((d) => d.comboId));
    return combos.filter((c) => comboIds.has(c.id));
  }, [comboDetails, combos]);

  const getComboWithDetails = useCallback((comboId: number): ComboWithDetails | undefined => {
    const combo = combos.find((c) => c.id === comboId);
    if (!combo) return undefined;

    const comboFoods = getFoodsByCombo(comboId);
    const totalOriginalPrice = comboFoods.reduce((sum, f) => sum + f.price, 0);

    return {
      ...combo,
      foods: comboFoods,
      totalOriginalPrice,
    };
  }, [combos, getFoodsByCombo]);

  // Category Actions
  const addCategory = (data: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>): Category => {
    const now = new Date().toISOString();
    const newId = Date.now();
    const newCategory: Category = {
      ...data,
      id: newId,
      createdAt: now,
      updatedAt: now,
    };
    setCategories((prev) => [newCategory, ...prev]);
    return newCategory;
  };

  const updateCategory = (id: number, data: Partial<Omit<Category, 'id' | 'createdAt'>>) => {
    const now = new Date().toISOString();
    setCategories((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...data, updatedAt: now } : c))
    );
  };

  const deleteCategory = (id: number): { success: boolean; message?: string } => {
    const attachedFoods = foods.filter((f) => f.categoryId === id);
    if (attachedFoods.length > 0) {
      return {
        success: false,
        message: `Không thể xóa danh mục này vì đang có ${attachedFoods.length} món ăn liên kết! Hãy chuyển hoặc xóa các món ăn trước.`,
      };
    }
    setCategories((prev) => prev.filter((c) => c.id !== id));
    return { success: true };
  };

  // Food Actions
  const addFood = (data: Omit<Food, 'id' | 'createdAt' | 'updatedAt'>): Food => {
    const now = new Date().toISOString();
    const newId = Date.now();
    const newFood: Food = {
      ...data,
      id: newId,
      createdAt: now,
      updatedAt: now,
    };
    setFoods((prev) => [newFood, ...prev]);
    return newFood;
  };

  const updateFood = (id: number, data: Partial<Omit<Food, 'id' | 'createdAt'>>) => {
    const now = new Date().toISOString();
    setFoods((prev) =>
      prev.map((f) => (f.id === id ? { ...f, ...data, updatedAt: now } : f))
    );
  };

  const deleteFood = (id: number) => {
    setFoods((prev) => prev.filter((f) => f.id !== id));
    // Cascade remove from combo_details
    setComboDetails((prev) => prev.filter((cd) => cd.foodId !== id));
  };

  // Combo Actions
  const addCombo = (
    data: Omit<Combo, 'id' | 'createdAt' | 'updatedAt'>,
    selectedFoodIds: number[] = []
  ): Combo => {
    const now = new Date().toISOString();
    const newId = Date.now();
    const newCombo: Combo = {
      ...data,
      id: newId,
      createdAt: now,
      updatedAt: now,
    };

    setCombos((prev) => [newCombo, ...prev]);

    if (selectedFoodIds.length > 0) {
      const newDetails: ComboDetail[] = selectedFoodIds.map((foodId) => ({
        comboId: newId,
        foodId,
        createdAt: now,
      }));
      setComboDetails((prev) => [...prev, ...newDetails]);
    }

    return newCombo;
  };

  const updateCombo = (
    id: number,
    data: Partial<Omit<Combo, 'id' | 'createdAt'>>,
    selectedFoodIds?: number[]
  ) => {
    const now = new Date().toISOString();
    setCombos((prev) =>
      prev.map((c) => (c.id === id ? { ...c, ...data, updatedAt: now } : c))
    );

    if (selectedFoodIds !== undefined) {
      setComboFoods(id, selectedFoodIds);
    }
  };

  const deleteCombo = (id: number) => {
    setCombos((prev) => prev.filter((c) => c.id !== id));
    setComboDetails((prev) => prev.filter((cd) => cd.comboId !== id));
  };

  // Combo Details
  const addFoodToCombo = (comboId: number, foodId: number) => {
    const exists = comboDetails.some((cd) => cd.comboId === comboId && cd.foodId === foodId);
    if (exists) return;

    const now = new Date().toISOString();
    const newDetail: ComboDetail = {
      comboId,
      foodId,
      createdAt: now,
    };
    setComboDetails((prev) => [...prev, newDetail]);
  };

  const removeFoodFromCombo = (comboId: number, foodId: number) => {
    setComboDetails((prev) =>
      prev.filter((cd) => !(cd.comboId === comboId && cd.foodId === foodId))
    );
  };

  const setComboFoods = (comboId: number, foodIds: number[]) => {
    const now = new Date().toISOString();
    // Keep other combo details, replace for this comboId
    setComboDetails((prev) => {
      const filtered = prev.filter((cd) => cd.comboId !== comboId);
      const newDetails: ComboDetail[] = foodIds.map((foodId) => ({
        comboId,
        foodId,
        createdAt: now,
      }));
      return [...filtered, ...newDetails];
    });
  };

  const resetToDefaultMenuData = () => {
    setCategories(initialCategories);
    setFoods(initialFoods);
    setCombos(initialCombos);
    setComboDetails(initialComboDetails);
    localStorage.removeItem(LOCAL_STORAGE_KEY_CATEGORIES);
    localStorage.removeItem(LOCAL_STORAGE_KEY_FOODS);
    localStorage.removeItem(LOCAL_STORAGE_KEY_COMBOS);
    localStorage.removeItem(LOCAL_STORAGE_KEY_COMBO_DETAILS);
  };

  return (
    <MenuContext.Provider
      value={{
        categories,
        foods,
        combos,
        comboDetails,
        isLoadingMenu,
        isUsingApiData,
        apiError,
        refetchMenuFromApi,
        loadCombosFromApi,
        addCategory,
        updateCategory,
        deleteCategory,
        addFood,
        updateFood,
        deleteFood,
        addCombo,
        updateCombo,
        deleteCombo,
        addFoodToCombo,
        removeFoodFromCombo,
        setComboFoods,
        getCategoryById,
        getFoodsByCategory,
        getFoodsByCombo,
        getCombosByFood,
        getComboWithDetails,
        resetToDefaultMenuData,
      }}
    >
      {children}
    </MenuContext.Provider>
  );
};

export const useMenu = () => {
  const context = useContext(MenuContext);
  if (!context) {
    throw new Error('useMenu must be used within a MenuProvider');
  }
  return context;
};
