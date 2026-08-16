import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import type { Category, Food, Combo, ComboDetail, ComboWithDetails } from '../types/food';
import {
  fetchCategoriesFromApi,
  createCategoryApi,
  updateCategoryApi,
  deleteCategoryApi,
  fetchCategoryByIdApi,
} from '../services/menuApi';
import {
  getAllFoodsApi,
  getFoodsByCategoryIdApi,
  createFoodApi,
  updateFoodApi,
  deleteFoodApi,
  type FoodCreateRequest,
  type FoodUpdateRequest,
} from '../services/foodApi';
import {
  getCombosDtoApi,
  createComboApi,
  updateComboApi,
  deleteComboApi,
  type ComboDto,
  type ComboCreateRequest,
  type ComboUpdateRequest,
} from '../services/comboApi';

interface MenuContextType {
  categories: Category[];
  foods: Food[];
  combos: Combo[];
  comboDetails: ComboDetail[];

  // Category API State & Actions
  isLoadingCategories: boolean;
  categoryError: string | null;
  refetchCategories: () => Promise<void>;
  addCategory: (name: string) => Promise<{ success: boolean; data?: Category; message?: string }>;
  updateCategory: (id: number, name: string) => Promise<{ success: boolean; data?: Category; message?: string }>;
  deleteCategory: (id: number) => Promise<{ success: boolean; message?: string }>;
  reactivateCategory: (id: number) => Promise<{ success: boolean; message?: string }>;
  getCategoryByIdFromApi: (id: number) => Promise<Category | null>;

  // Combo API State & Actions (matching combo-api.md)
  isLoadingCombos: boolean;
  comboError: string | null;
  refetchCombos: () => Promise<void>;
  addCombo: (
    name: string,
    foodIds?: number[]
  ) => Promise<{ success: boolean; data?: ComboDto; message?: string }>;
  updateCombo: (
    id: number,
    name: string,
    foodIds?: number[]
  ) => Promise<{ success: boolean; data?: ComboDto; message?: string }>;
  deleteCombo: (id: number) => Promise<{ success: boolean; message?: string }>;
  reactivateCombo: (id: number) => Promise<{ success: boolean; message?: string }>;

  // Food API State & Actions (matching food-api.md)
  isLoadingFoods: boolean;
  foodError: string | null;
  refetchFoods: (categoryId?: number | 'ALL') => Promise<void>;
  addFood: (data: FoodCreateRequest) => Promise<{ success: boolean; data?: Food; message?: string }>;
  updateFood: (id: number, data: FoodUpdateRequest) => Promise<{ success: boolean; data?: Food; message?: string }>;
  deleteFood: (id: number) => Promise<{ success: boolean; data?: Food; message?: string }>;
  reactivateFood: (id: number) => Promise<{ success: boolean; data?: Food; message?: string }>;
  toggleFoodStatus: (id: number) => Promise<{ success: boolean; message?: string }>;
  getFoodsByCategoryFromApi: (categoryId: number) => Promise<Food[]>;

  // Food & Combo Global Loading State
  isLoadingMenu: boolean;
  isUsingApiData: boolean;
  apiError: string | null;
  refetchMenuFromApi: (includeCombos?: boolean) => Promise<void>;
  loadCombosFromApi: () => Promise<{ success: boolean; combos?: Combo[]; comboDetails?: ComboDetail[]; error?: string }>;

  // Combo Detail Item Management
  addFoodToCombo: (comboId: number, foodId: number) => Promise<{ success: boolean; message?: string }>;
  removeFoodFromCombo: (comboId: number, foodId: number) => Promise<{ success: boolean; message?: string }>;
  setComboFoods: (comboId: number, foodIds: number[]) => Promise<{ success: boolean; message?: string }>;

  // Helper Queries
  getCategoryById: (id: number) => Category | undefined;
  getFoodsByCategory: (categoryId: number) => Food[];
  getFoodsByCombo: (comboId: number) => Food[];
  getCombosByFood: (foodId: number) => Combo[];
  getComboWithDetails: (comboId: number) => ComboWithDetails | undefined;
}

const MenuContext = createContext<MenuContextType | undefined>(undefined);

export const MenuProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  // Categories loaded directly from API (No mock data)
  const [categories, setCategories] = useState<Category[]>([]);
  const [isLoadingCategories, setIsLoadingCategories] = useState<boolean>(false);
  const [categoryError, setCategoryError] = useState<string | null>(null);

  // Combos & ComboDetails loaded directly from API (No mock data)
  const [combos, setCombos] = useState<Combo[]>([]);
  const [comboDetails, setComboDetails] = useState<ComboDetail[]>([]);
  const [isLoadingCombos, setIsLoadingCombos] = useState<boolean>(false);
  const [comboError, setComboError] = useState<string | null>(null);

  // Foods loaded directly from API (No mock data - initialized to empty array)
  const [foods, setFoods] = useState<Food[]>([]);
  const [isLoadingFoods, setIsLoadingFoods] = useState<boolean>(false);
  const [foodError, setFoodError] = useState<string | null>(null);

  // Global Menu Loading State
  const [isLoadingMenu, setIsLoadingMenu] = useState<boolean>(false);
  const [isUsingApiData, setIsUsingApiData] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string | null>(null);

  /**
   * Fetch categories from GET /menu/api/category (or /api/category)
   */
  const refetchCategories = useCallback(async () => {
    setIsLoadingCategories(true);
    setCategoryError(null);
    try {
      const result = await fetchCategoriesFromApi();
      if (result.success && result.data) {
        setCategories(result.data);
      } else {
        setCategoryError(result.error || 'Không thể tải danh sách danh mục');
      }
    } catch (err: any) {
      setCategoryError(err?.message || 'Lỗi khi gọi API danh mục');
    } finally {
      setIsLoadingCategories(false);
    }
  }, []);

  /**
   * Fetch combos from GET /menu/api/combo (ComboController.getCombosDto)
   */
  const refetchCombos = useCallback(async () => {
    setIsLoadingCombos(true);
    setComboError(null);
    try {
      const result = await getCombosDtoApi();
      const comboList: Combo[] = [];
      const detailList: ComboDetail[] = [];

      if (Array.isArray(result.body)) {
        result.body.forEach((c) => {
          comboList.push({
            id: c.id,
            name: c.name,
            status: c.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
            createdAt: c.createdAt || new Date().toISOString(),
            updatedAt: c.updatedAt || new Date().toISOString(),
          });

          if (Array.isArray(c.comboDetailDtos)) {
            c.comboDetailDtos.forEach((dt) => {
              detailList.push({
                comboId: dt.comboId || c.id,
                foodId: dt.foodId,
                createdAt: dt.createdAt || new Date().toISOString(),
              });
            });
          }
        });
      }

      setCombos(comboList);
      setComboDetails(detailList);
    } catch (err: any) {
      setComboError(err?.message || 'Không thể tải danh sách combo từ máy chủ.');
    } finally {
      setIsLoadingCombos(false);
    }
  }, []);

  /**
   * Fetch foods from GET /menu/api/food or GET /menu/api/food/category/{id}
   * (Strictly matching FoodController in food-api.md)
   */
  const refetchFoods = useCallback(async (categoryId?: number | 'ALL') => {
    setIsLoadingFoods(true);
    setFoodError(null);
    try {
      let result;
      if (categoryId && categoryId !== 'ALL') {
        result = await getFoodsByCategoryIdApi(categoryId);
      } else {
        result = await getAllFoodsApi();
      }

      if (result.success && result.data) {
        setFoods(result.data);
      } else {
        setFoodError(result.error || 'Không thể tải danh sách món ăn từ máy chủ.');
      }
    } catch (err: any) {
      setFoodError(err?.message || 'Lỗi khi gọi API món ăn');
    } finally {
      setIsLoadingFoods(false);
    }
  }, []);

  /**
   * Create category via POST /menu/api/category
   */
  const addCategory = async (
    name: string
  ): Promise<{ success: boolean; data?: Category; message?: string }> => {
    setIsLoadingCategories(true);
    setCategoryError(null);
    try {
      const result = await createCategoryApi(name);
      if (result.success && result.data) {
        setCategories((prev) => [result.data!, ...prev.filter((c) => c.id !== result.data!.id)]);
        return {
          success: true,
          data: result.data,
          message: result.message || 'Tạo danh mục thành công',
        };
      } else {
        const errorMsg = result.error || 'Không thể tạo danh mục';
        setCategoryError(errorMsg);
        return { success: false, message: errorMsg };
      }
    } catch (err: any) {
      const errorMsg = err?.message || 'Lỗi khi kết nối máy chủ';
      setCategoryError(errorMsg);
      return { success: false, message: errorMsg };
    } finally {
      setIsLoadingCategories(false);
    }
  };

  /**
   * Update category via PUT /menu/api/category/{id}
   */
  const updateCategory = async (
    id: number,
    name: string
  ): Promise<{ success: boolean; data?: Category; message?: string }> => {
    setIsLoadingCategories(true);
    setCategoryError(null);
    try {
      const result = await updateCategoryApi(id, name);
      if (result.success && result.data) {
        setCategories((prev) =>
          prev.map((c) => (c.id === id ? result.data! : c))
        );
        return {
          success: true,
          data: result.data,
          message: result.message || 'Sửa danh mục thành công',
        };
      } else {
        const errorMsg = result.error || 'Không thể cập nhật danh mục';
        setCategoryError(errorMsg);
        return { success: false, message: errorMsg };
      }
    } catch (err: any) {
      const errorMsg = err?.message || 'Lỗi khi kết nối máy chủ';
      setCategoryError(errorMsg);
      return { success: false, message: errorMsg };
    } finally {
      setIsLoadingCategories(false);
    }
  };

  /**
   * Delete category (soft delete / set status INACTIVE)
   * via DELETE /menu/api/category/{categoryId}
   */
  const deleteCategory = async (
    id: number
  ): Promise<{ success: boolean; message?: string }> => {
    setIsLoadingCategories(true);
    setCategoryError(null);
    try {
      const result = await deleteCategoryApi(id);
      if (result.success) {
        // Soft delete: update status to INACTIVE instead of removing from list
        setCategories((prev) =>
          prev.map((c) => (c.id === id ? { ...c, status: 'INACTIVE', updatedAt: new Date().toISOString() } : c))
        );
        return {
          success: true,
          message: result.message || 'Đã chuyển danh mục sang trạng thái Ngưng hoạt động',
        };
      } else {
        const errorMsg = result.error || 'Không thể cập nhật trạng thái danh mục';
        setCategoryError(errorMsg);
        return { success: false, message: errorMsg };
      }
    } catch (err: any) {
      const errorMsg = err?.message || 'Lỗi khi kết nối máy chủ';
      setCategoryError(errorMsg);
      return { success: false, message: errorMsg };
    } finally {
      setIsLoadingCategories(false);
    }
  };

  /**
   * Reactivate category (set status ACTIVE)
   */
  const reactivateCategory = async (
    id: number
  ): Promise<{ success: boolean; message?: string }> => {
    setIsLoadingCategories(true);
    setCategoryError(null);
    try {
      const cat = categories.find((c) => c.id === id);
      if (cat) {
        await updateCategoryApi(id, cat.name);
      }
      setCategories((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: 'ACTIVE', updatedAt: new Date().toISOString() } : c))
      );
      return {
        success: true,
        message: 'Đã kích hoạt lại danh mục thành công',
      };
    } catch (err: any) {
      const errorMsg = err?.message || 'Lỗi khi kích hoạt lại danh mục';
      setCategoryError(errorMsg);
      return { success: false, message: errorMsg };
    } finally {
      setIsLoadingCategories(false);
    }
  };

  /**
   * Find category by ID via GET /menu/api/category/{id}
   */
  const getCategoryByIdFromApi = async (id: number): Promise<Category | null> => {
    try {
      const result = await fetchCategoryByIdApi(id);
      if (result.success && result.data) {
        return result.data;
      }
      return null;
    } catch {
      return null;
    }
  };

  /**
   * Create Food via POST /menu/api/food (FoodController.createFood)
   */
  const addFood = async (
    data: FoodCreateRequest
  ): Promise<{ success: boolean; data?: Food; message?: string }> => {
    setIsLoadingFoods(true);
    setFoodError(null);
    try {
      const result = await createFoodApi(data);
      if (result.success && result.data) {
        setFoods((prev) => [result.data!, ...prev.filter((f) => f.id !== result.data!.id)]);
        return {
          success: true,
          data: result.data,
          message: result.message || 'Tạo món ăn thành công',
        };
      } else {
        const errorMsg = result.error || 'Không thể tạo món ăn';
        setFoodError(errorMsg);
        return { success: false, message: errorMsg };
      }
    } catch (err: any) {
      const errorMsg = err?.message || 'Lỗi khi kết nối máy chủ để tạo món ăn';
      setFoodError(errorMsg);
      return { success: false, message: errorMsg };
    } finally {
      setIsLoadingFoods(false);
    }
  };

  /**
   * Update Food via PUT /menu/api/food/{id} (FoodController.update)
   */
  const updateFood = async (
    id: number,
    data: FoodUpdateRequest
  ): Promise<{ success: boolean; data?: Food; message?: string }> => {
    setIsLoadingFoods(true);
    setFoodError(null);
    try {
      const result = await updateFoodApi(id, data);
      if (result.success && result.data) {
        setFoods((prev) =>
          prev.map((f) => (f.id === id ? result.data! : f))
        );
        return {
          success: true,
          data: result.data,
          message: result.message || 'Cập nhật món ăn thành công',
        };
      } else {
        const errorMsg = result.error || `Không thể cập nhật món ăn #${id}`;
        setFoodError(errorMsg);
        return { success: false, message: errorMsg };
      }
    } catch (err: any) {
      const errorMsg = err?.message || 'Lỗi khi kết nối máy chủ để cập nhật món ăn';
      setFoodError(errorMsg);
      return { success: false, message: errorMsg };
    } finally {
      setIsLoadingFoods(false);
    }
  };

  /**
   * Delete Food (soft delete / set status INACTIVE)
   * via PUT /menu/api/food/delete/{id} (FoodController.deleteFood)
   */
  const deleteFood = async (
    id: number
  ): Promise<{ success: boolean; data?: Food; message?: string }> => {
    setIsLoadingFoods(true);
    setFoodError(null);
    try {
      const result = await deleteFoodApi(id);
      // Soft delete: keep food in list, mark status as INACTIVE
      setFoods((prev) =>
        prev.map((f) => (f.id === id ? { ...f, status: 'INACTIVE', updatedAt: new Date().toISOString() } : f))
      );
      return {
        success: true,
        data: result.data,
        message: result.message || 'Đã chuyển món ăn sang trạng thái Ngưng hoạt động',
      };
    } catch (err: any) {
      const errorMsg = err?.message || 'Lỗi khi kết nối máy chủ để cập nhật trạng thái món ăn';
      setFoodError(errorMsg);
      return { success: false, message: errorMsg };
    } finally {
      setIsLoadingFoods(false);
    }
  };

  /**
   * Reactivate Food (set status ACTIVE)
   */
  const reactivateFood = async (
    id: number
  ): Promise<{ success: boolean; data?: Food; message?: string }> => {
    setIsLoadingFoods(true);
    setFoodError(null);
    try {
      const target = foods.find((f) => f.id === id);
      if (target) {
        await updateFoodApi(id, {
          name: target.name,
          price: target.price,
          url: target.url,
          categoryId: target.categoryId,
          status: 'ACTIVE',
        });
      }
      setFoods((prev) =>
        prev.map((f) => (f.id === id ? { ...f, status: 'ACTIVE', updatedAt: new Date().toISOString() } : f))
      );
      return {
        success: true,
        message: 'Đã kích hoạt lại món ăn thành công',
      };
    } catch (err: any) {
      const errorMsg = err?.message || 'Lỗi khi kích hoạt lại món ăn';
      setFoodError(errorMsg);
      return { success: false, message: errorMsg };
    } finally {
      setIsLoadingFoods(false);
    }
  };

  /**
   * Toggle Food status between ACTIVE and INACTIVE
   */
  const toggleFoodStatus = async (
    id: number
  ): Promise<{ success: boolean; message?: string }> => {
    const target = foods.find((f) => f.id === id);
    if (!target) return { success: false, message: 'Không tìm thấy món ăn' };

    if (target.status === 'ACTIVE') {
      return await deleteFood(id);
    } else {
      return await reactivateFood(id);
    }
  };

  /**
   * Fetch foods by category ID from API
   */
  const getFoodsByCategoryFromApi = async (categoryId: number): Promise<Food[]> => {
    try {
      const result = await getFoodsByCategoryIdApi(categoryId);
      if (result.success && result.data) {
        return result.data;
      }
      return [];
    } catch {
      return [];
    }
  };

  /**
   * Create Combo via POST /menu/api/combo (ComboController.createCombo)
   */
  const addCombo = async (
    name: string,
    foodIds: number[] = []
  ): Promise<{ success: boolean; data?: ComboDto; message?: string }> => {
    setIsLoadingCombos(true);
    setComboError(null);
    try {
      const request: ComboCreateRequest = {
        name: name.trim(),
        details: foodIds.map((foodId) => ({ foodId })),
      };

      const response = await createComboApi(request);
      const created = response.body;

      if (created) {
        const newCombo: Combo = {
          id: created.id,
          name: created.name,
          status: created.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
          createdAt: created.createdAt || new Date().toISOString(),
          updatedAt: created.updatedAt || new Date().toISOString(),
        };

        const newDetails: ComboDetail[] = Array.isArray(created.comboDetailDtos)
          ? created.comboDetailDtos.map((dt) => ({
              comboId: dt.comboId || created.id,
              foodId: dt.foodId,
              createdAt: dt.createdAt || new Date().toISOString(),
            }))
          : foodIds.map((fid) => ({
              comboId: created.id,
              foodId: fid,
              createdAt: new Date().toISOString(),
            }));

        setCombos((prev) => [newCombo, ...prev.filter((c) => c.id !== newCombo.id)]);
        setComboDetails((prev) => [
          ...prev.filter((cd) => cd.comboId !== created.id),
          ...newDetails,
        ]);

        return {
          success: true,
          data: created,
          message: response.message || 'Tạo combo thành công',
        };
      }

      return {
        success: false,
        message: response.message || 'Không thể tạo combo',
      };
    } catch (err: any) {
      const errorMsg = err?.message || 'Lỗi khi kết nối máy chủ tạo combo';
      setComboError(errorMsg);
      return { success: false, message: errorMsg };
    } finally {
      setIsLoadingCombos(false);
    }
  };

  /**
   * Update Combo via PUT /menu/api/combo/{id} (ComboController.update)
   */
  const updateCombo = async (
    id: number,
    name: string,
    foodIds?: number[]
  ): Promise<{ success: boolean; data?: ComboDto; message?: string }> => {
    setIsLoadingCombos(true);
    setComboError(null);
    try {
      const targetFoodIds =
        foodIds !== undefined
          ? foodIds
          : comboDetails.filter((cd) => cd.comboId === id).map((cd) => cd.foodId);

      const request: ComboUpdateRequest = {
        name: name.trim(),
        details: targetFoodIds.map((foodId) => ({ comboId: id, foodId })),
      };

      const response = await updateComboApi(id, request);
      const updated = response.body;

      if (updated) {
        const updatedCombo: Combo = {
          id: updated.id,
          name: updated.name,
          status: updated.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE',
          createdAt: updated.createdAt || new Date().toISOString(),
          updatedAt: updated.updatedAt || new Date().toISOString(),
        };

        const updatedDetails: ComboDetail[] = Array.isArray(updated.comboDetailDtos)
          ? updated.comboDetailDtos.map((dt) => ({
              comboId: dt.comboId || updated.id,
              foodId: dt.foodId,
              createdAt: dt.createdAt || new Date().toISOString(),
            }))
          : targetFoodIds.map((fid) => ({
              comboId: id,
              foodId: fid,
              createdAt: new Date().toISOString(),
            }));

        setCombos((prev) =>
          prev.map((c) => (c.id === id ? updatedCombo : c))
        );
        setComboDetails((prev) => [
          ...prev.filter((cd) => cd.comboId !== id),
          ...updatedDetails,
        ]);

        return {
          success: true,
          data: updated,
          message: response.message || 'Sửa combo thành công',
        };
      }

      return {
        success: false,
        message: response.message || 'Không thể cập nhật combo',
      };
    } catch (err: any) {
      const errorMsg = err?.message || 'Lỗi khi kết nối máy chủ sửa combo';
      setComboError(errorMsg);
      return { success: false, message: errorMsg };
    } finally {
      setIsLoadingCombos(false);
    }
  };

  /**
   * Delete Combo (soft delete / set status INACTIVE)
   * via DELETE /menu/api/combo/{comboId} (ComboController.deleteCombo)
   */
  const deleteCombo = async (
    id: number
  ): Promise<{ success: boolean; message?: string }> => {
    setIsLoadingCombos(true);
    setComboError(null);
    try {
      const response = await deleteComboApi(id);
      // Soft delete: keep combo in list, update status to INACTIVE
      setCombos((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: 'INACTIVE', updatedAt: new Date().toISOString() } : c))
      );

      return {
        success: true,
        message: response.message || 'Đã chuyển Combo sang trạng thái Ngưng hoạt động',
      };
    } catch (err: any) {
      const errorMsg = err?.message || 'Lỗi khi kết nối máy chủ cập nhật combo';
      setComboError(errorMsg);
      return { success: false, message: errorMsg };
    } finally {
      setIsLoadingCombos(false);
    }
  };

  /**
   * Reactivate Combo (set status ACTIVE)
   */
  const reactivateCombo = async (
    id: number
  ): Promise<{ success: boolean; message?: string }> => {
    setIsLoadingCombos(true);
    setComboError(null);
    try {
      const combo = combos.find((c) => c.id === id);
      if (combo) {
        await updateCombo(id, combo.name);
      }
      setCombos((prev) =>
        prev.map((c) => (c.id === id ? { ...c, status: 'ACTIVE', updatedAt: new Date().toISOString() } : c))
      );
      return {
        success: true,
        message: 'Đã kích hoạt lại Combo thành công',
      };
    } catch (err: any) {
      const errorMsg = err?.message || 'Lỗi khi kích hoạt lại combo';
      setComboError(errorMsg);
      return { success: false, message: errorMsg };
    } finally {
      setIsLoadingCombos(false);
    }
  };

  /**
   * Add Food to Combo by calling updateComboApi
   */
  const addFoodToCombo = async (
    comboId: number,
    foodId: number
  ): Promise<{ success: boolean; message?: string }> => {
    const combo = combos.find((c) => c.id === comboId);
    if (!combo) return { success: false, message: 'Không tìm thấy combo' };

    const currentFoodIds = comboDetails
      .filter((cd) => cd.comboId === comboId)
      .map((cd) => cd.foodId);

    if (currentFoodIds.includes(foodId)) {
      return { success: true, message: 'Món ăn đã có trong combo' };
    }

    const newFoodIds = [...currentFoodIds, foodId];
    return await updateCombo(comboId, combo.name, newFoodIds);
  };

  /**
   * Remove Food from Combo by calling updateComboApi
   */
  const removeFoodFromCombo = async (
    comboId: number,
    foodId: number
  ): Promise<{ success: boolean; message?: string }> => {
    const combo = combos.find((c) => c.id === comboId);
    if (!combo) return { success: false, message: 'Không tìm thấy combo' };

    const currentFoodIds = comboDetails
      .filter((cd) => cd.comboId === comboId)
      .map((cd) => cd.foodId);

    const newFoodIds = currentFoodIds.filter((fid) => fid !== foodId);
    return await updateCombo(comboId, combo.name, newFoodIds);
  };

  /**
   * Set Combo Foods in batch by calling updateComboApi
   */
  const setComboFoods = async (
    comboId: number,
    foodIds: number[]
  ): Promise<{ success: boolean; message?: string }> => {
    const combo = combos.find((c) => c.id === comboId);
    if (!combo) return { success: false, message: 'Không tìm thấy combo' };

    return await updateCombo(comboId, combo.name, foodIds);
  };

  /**
   * Backward-compatible helper for customer menu
   */
  const loadCombosFromApi = useCallback(async () => {
    try {
      await refetchCombos();
      return { success: true, combos, comboDetails };
    } catch (err) {
      return { success: false, error: String(err) };
    }
  }, [refetchCombos, combos, comboDetails]);

  /**
   * Main menu refetch (Category, Foods & Combos from API)
   */
  const refetchMenuFromApi = useCallback(async (_includeCombos = true) => {
    setIsLoadingMenu(true);
    setApiError(null);
    try {
      await Promise.allSettled([refetchCategories(), refetchCombos(), refetchFoods()]);
      setIsUsingApiData(true);
    } catch (err) {
      setIsUsingApiData(false);
      setApiError(String(err));
    } finally {
      setIsLoadingMenu(false);
    }
  }, [refetchCategories, refetchCombos, refetchFoods]);

  // Initial load on mount
  useEffect(() => {
    refetchCategories();
    refetchCombos();
    refetchFoods();
  }, [refetchCategories, refetchCombos, refetchFoods]);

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

  return (
    <MenuContext.Provider
      value={{
        categories,
        foods,
        combos,
        comboDetails,
        isLoadingCategories,
        categoryError,
        refetchCategories,
        addCategory,
        updateCategory,
        deleteCategory,
        reactivateCategory,
        getCategoryByIdFromApi,
        isLoadingCombos,
        comboError,
        refetchCombos,
        isLoadingFoods,
        foodError,
        refetchFoods,
        addFood,
        updateFood,
        deleteFood,
        reactivateFood,
        toggleFoodStatus,
        getFoodsByCategoryFromApi,
        isLoadingMenu,
        isUsingApiData,
        apiError,
        refetchMenuFromApi,
        loadCombosFromApi,
        addCombo,
        updateCombo,
        deleteCombo,
        reactivateCombo,
        addFoodToCombo,
        removeFoodFromCombo,
        setComboFoods,
        getCategoryById,
        getFoodsByCategory,
        getFoodsByCombo,
        getCombosByFood,
        getComboWithDetails,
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
