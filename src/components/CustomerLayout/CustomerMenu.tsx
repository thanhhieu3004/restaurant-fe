import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  SlidersHorizontal,
  Flame,
  Plus,
  Minus,
  Eye,
  CheckCircle2,
  AlertCircle,
  Layers,
  Utensils,
  RefreshCw,
  Server,
  Wifi,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  ArrowRight,
  Database,
} from 'lucide-react';
import type { Food, ComboWithDetails } from '../../types/food';
import { useMenu } from '../../context/MenuContext';
import { fetchFoodsByCategoryIdApi } from '../../services/menuApi';
import { FoodDetailModal } from './FoodDetailModal';
import type { CartItem } from './CustomerCartDrawer';

interface CustomerMenuProps {
  cartItems: CartItem[];
  onAddToCart: (food: Food, quantity?: number, notes?: string) => void;
  onUpdateCartQuantity: (foodId: number, quantity: number) => void;
  onAddComboToCart: (combo: ComboWithDetails) => void;
}

export const CustomerMenu: React.FC<CustomerMenuProps> = ({
  cartItems,
  onAddToCart,
  onUpdateCartQuantity,
  onAddComboToCart,
}) => {
  const {
    categories,
    foods: contextFoods,
    combos,
    getComboWithDetails,
    isLoadingMenu,
    isUsingApiData,
    apiError,
    refetchMenuFromApi,
    loadCombosFromApi,
  } = useMenu();

  const [selectedCategoryId, setSelectedCategoryId] = useState<number | 'ALL' | 'COMBOS'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'POPULAR' | 'PRICE_ASC' | 'PRICE_DESC'>('POPULAR');

  // FRONTEND PAGINATION STATE (Client-side array slicing based on API data)
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [pageSize, setPageSize] = useState<number>(8);
  const [jumpPageInput, setJumpPageInput] = useState<string>('');

  // Category API foods state (loaded from API once per category change, then paginated on frontend)
  const [categoryApiFoods, setCategoryApiFoods] = useState<Food[] | null>(null);
  const [isCategoryApiLoading, setIsCategoryApiLoading] = useState<boolean>(false);
  const [lastApiEndpoint, setLastApiEndpoint] = useState<string>('/menu/api/food');
  const [lastApiStatus, setLastApiStatus] = useState<string>('200 OK (Dữ liệu API)');

  // Modal Detail State
  const [inspectFood, setInspectFood] = useState<Food | null>(null);

  // Active Categories (Exclude Inactive)
  const activeCategories = useMemo(() => {
    return categories.filter((c) => c.status === 'ACTIVE');
  }, [categories]);

  // Enriched Active Combos with Details
  const activeCombosWithDetails = useMemo(() => {
    return combos
      .filter((c) => c.status === 'ACTIVE')
      .map((c) => getComboWithDetails(c.id))
      .filter((c): c is ComboWithDetails => c !== undefined && c.foods.length > 0);
  }, [combos, getComboWithDetails]);

  /**
   * Fetch full list from API Gateway when category changes, then perform 100% frontend pagination.
   * Changing pages (currentPage / pageSize) DOES NOT trigger API requests!
   */
  useEffect(() => {
    let isMounted = true;

    const loadCategoryDataFromApi = async () => {
      setCategoryApiFoods(null);
      // 1. If a specific category ID is selected, fetch full list from API
      if (typeof selectedCategoryId === 'number') {
        setIsCategoryApiLoading(true);
        const endpoint = `/menu/api/food/category/${selectedCategoryId}`;
        setLastApiEndpoint(endpoint);

        try {
          const res = await fetchFoodsByCategoryIdApi(selectedCategoryId);
          if (isMounted) {
            if (res.success && res.data) {
              setCategoryApiFoods(res.data);
              setLastApiStatus(`200 OK (Tải ${res.data.length} món từ API)`);
            } else {
              setCategoryApiFoods(null);
              setLastApiStatus('Không có dữ liệu từ API');
            }
          }
        } catch (err) {
          if (isMounted) {
            setCategoryApiFoods(null);
            setLastApiStatus(`Lỗi API: ${String(err)}`);
          }
        } finally {
          if (isMounted) setIsCategoryApiLoading(false);
        }
        return;
      }

      // 2. If COMBOS selected: load combos lazily from API
      if (selectedCategoryId === 'COMBOS') {
        setIsCategoryApiLoading(true);
        setCategoryApiFoods(null);
        setLastApiEndpoint('/menu/api/combo');
        try {
          const comboRes = await loadCombosFromApi();
          if (isMounted) {
            if (comboRes.success) {
              setLastApiStatus(`200 OK (Tải Combo từ API)`);
            } else {
              setLastApiStatus('Không có dữ liệu Combo từ API');
            }
          }
        } catch (err) {
          if (isMounted) {
            setLastApiStatus(`Lỗi API: ${String(err)}`);
          }
        } finally {
          if (isMounted) setIsCategoryApiLoading(false);
        }
        return;
      }

      // 3. Default 'ALL': use full list loaded from API in context
      setCategoryApiFoods(null);
      setLastApiEndpoint('/menu/api/food');
      setLastApiStatus('200 OK (Tải toàn bộ món từ API)');
      setIsCategoryApiLoading(false);
      if (contextFoods.length === 0 || categories.length === 0) {
        refetchMenuFromApi();
      }
    };

    loadCategoryDataFromApi();

    return () => {
      isMounted = false;
    };
  }, [selectedCategoryId, loadCombosFromApi, contextFoods.length, categories.length, refetchMenuFromApi]);

  // Base items for the current selected view (from API array)
  const baseFoodsList = useMemo(() => {
    if (selectedCategoryId === 'COMBOS') return [];
    if (typeof selectedCategoryId === 'number' && categoryApiFoods) {
      return categoryApiFoods;
    }
    if (typeof selectedCategoryId === 'number') {
      return contextFoods.filter((f) => f.categoryId === selectedCategoryId);
    }
    return contextFoods;
  }, [selectedCategoryId, categoryApiFoods, contextFoods]);

  // Filtered Foods Array (API data filtered on frontend by search, status, sorting)
  const filteredFoods = useMemo(() => {
    let list = baseFoodsList.filter((f) => f.status !== 'INACTIVE');

    if (onlyAvailable) {
      list = list.filter((f) => f.status === 'AVAILABLE');
    }

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      list = list.filter(
        (f) =>
          f.name.toLowerCase().includes(query) ||
          f.id.toString().includes(query)
      );
    }

    if (sortBy === 'PRICE_ASC') {
      return [...list].sort((a, b) => a.price - b.price);
    } else if (sortBy === 'PRICE_DESC') {
      return [...list].sort((a, b) => b.price - a.price);
    }

    return list;
  }, [baseFoodsList, onlyAvailable, searchQuery, sortBy]);

  // Filtered Combos Array (API data filtered on frontend)
  const filteredCombos = useMemo(() => {
    let list = activeCombosWithDetails;

    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim();
      list = list.filter(
        (c) =>
          c.name.toLowerCase().includes(query) ||
          c.id.toString().includes(query) ||
          c.foods.some((f) => f.name.toLowerCase().includes(query))
      );
    }

    return list;
  }, [activeCombosWithDetails, searchQuery]);

  // Current Selected Button Name Label
  const currentCategoryName = useMemo(() => {
    if (selectedCategoryId === 'ALL') return 'Tất cả món';
    if (selectedCategoryId === 'COMBOS') return 'Combo Ưu Đãi';
    const found = categories.find((c) => c.id === selectedCategoryId);
    return found ? found.name : 'Danh mục';
  }, [selectedCategoryId, categories]);

  // Frontend Pagination Calculations
  const isCombosTab = selectedCategoryId === 'COMBOS';
  const totalElements = isCombosTab ? filteredCombos.length : filteredFoods.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / pageSize));
  const safeCurrentPage = Math.min(Math.max(1, currentPage), totalPages);

  const startIndex = (safeCurrentPage - 1) * pageSize;
  const endIndex = Math.min(startIndex + pageSize, totalElements);

  // Paginated Slices (Frontend Array Slicing)
  const paginatedFoods = useMemo(() => {
    if (isCombosTab) return [];
    return filteredFoods.slice(startIndex, endIndex);
  }, [isCombosTab, filteredFoods, startIndex, endIndex]);

  const paginatedCombos = useMemo(() => {
    if (!isCombosTab) return [];
    return filteredCombos.slice(startIndex, endIndex);
  }, [isCombosTab, filteredCombos, startIndex, endIndex]);

  // Reset page to 1 when filters change
  const handleCategorySelect = (catId: number | 'ALL' | 'COMBOS') => {
    setSelectedCategoryId(catId);
    setCurrentPage(1);
  };

  const handleSearchChange = (q: string) => {
    setSearchQuery(q);
    setCurrentPage(1);
  };

  const getPageNumbers = () => {
    const pages: (number | string)[] = [];
    if (totalPages <= 7) {
      for (let i = 1; i <= totalPages; i++) pages.push(i);
    } else {
      pages.push(1);
      if (safeCurrentPage > 3) pages.push('...');
      const start = Math.max(2, safeCurrentPage - 1);
      const end = Math.min(totalPages - 1, safeCurrentPage + 1);
      for (let i = start; i <= end; i++) pages.push(i);
      if (safeCurrentPage < totalPages - 2) pages.push('...');
      pages.push(totalPages);
    }
    return pages;
  };

  const formatVND = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const getItemQuantityInCart = (foodId: number) => {
    const item = cartItems.find((i) => i.food.id === foodId);
    return item ? item.quantity : 0;
  };

  return (
    <div className="space-y-6 pb-24">
      {/* Backend API & Frontend Pagination Indicator Banner */}
      <div
        className={`p-4 rounded-2xl border text-xs sm:text-sm flex flex-col lg:flex-row items-start lg:items-center justify-between gap-3 shadow-2xs transition-all ${
          isUsingApiData
            ? 'bg-emerald-50/90 border-emerald-200 text-emerald-900'
            : apiError
            ? 'bg-amber-50/90 border-amber-200 text-amber-900'
            : 'bg-blue-50/90 border-blue-200 text-blue-900'
        }`}
      >
        <div className="flex items-start gap-3">
          <div
            className={`p-2.5 rounded-xl shrink-0 mt-0.5 ${
              isUsingApiData ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'
            }`}
          >
            <Server className="w-5 h-5" />
          </div>
          <div className="space-y-1">
            <div className="font-extrabold flex flex-wrap items-center gap-2">
              <span className="text-sm">Phân Trang Frontend (Client-side Pagination)</span>
              <span
                className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wide ${
                  isUsingApiData ? 'bg-emerald-600 text-white' : 'bg-amber-500 text-white'
                }`}
              >
                <Wifi className="w-2.5 h-2.5" />
                {isUsingApiData ? 'API Gateway Live' : 'Chưa kết nối API'}
              </span>
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-900 text-white font-mono text-[11px] font-bold shadow-2xs">
                Frontend Array Slicing
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-700">
              <div className="flex items-center gap-1 font-mono text-blue-700 font-bold bg-white/80 px-2 py-0.5 rounded-md border border-slate-200">
                <Database className="w-3 h-3" />
                <span>Nguồn API: {lastApiEndpoint}</span>
              </div>
              <div className="flex items-center gap-1 font-medium">
                <span>Trạng thái dữ liệu:</span>
                <strong className="text-emerald-700 font-bold">{lastApiStatus}</strong>
              </div>
              <div className="flex items-center gap-1 font-medium">
                <span>Tổng phần tử API:</span>
                <strong className="text-slate-900 font-black">{totalElements}</strong>
              </div>
              <div className="flex items-center gap-1 font-medium">
                <span>Trang Frontend:</span>
                <strong className="text-blue-700 font-black">
                  {safeCurrentPage} / {totalPages}
                </strong>
              </div>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            refetchMenuFromApi();
            setCurrentPage(1);
          }}
          disabled={isLoadingMenu || isCategoryApiLoading}
          className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-800 font-bold text-xs border border-slate-200 shadow-2xs hover:shadow transition-all cursor-pointer disabled:opacity-50 shrink-0 self-end lg:self-center active:scale-95"
        >
          <RefreshCw
            className={`w-3.5 h-3.5 text-slate-600 ${
              isLoadingMenu || isCategoryApiLoading ? 'animate-spin' : ''
            }`}
          />
          <span>Tải lại dữ liệu API</span>
        </button>
      </div>

      {/* Search & Sort Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder={`Tìm theo tên, mã trong [${currentCategoryName}]...`}
              value={searchQuery}
              onChange={(e) => handleSearchChange(e.target.value)}
              className="w-full pl-10 pr-12 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-bold cursor-pointer"
              >
                Xóa
              </button>
            )}
          </div>

          {/* Controls */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 md:pb-0 scrollbar-none">
            {/* Only Available Toggle */}
            <button
              type="button"
              onClick={() => {
                setOnlyAvailable(!onlyAvailable);
                setCurrentPage(1);
              }}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border flex items-center gap-1.5 shrink-0 ${
                onlyAvailable
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <CheckCircle2
                className={`w-3.5 h-3.5 ${onlyAvailable ? 'text-emerald-600' : 'text-slate-400'}`}
              />
              <span>Chỉ món còn hàng</span>
            </button>

            {/* Sort Dropdown */}
            <div className="relative shrink-0">
              <select
                value={sortBy}
                onChange={(e) => {
                  setSortBy(e.target.value as any);
                  setCurrentPage(1);
                }}
                className="pl-3 pr-8 py-2 text-xs bg-white border border-slate-200 rounded-xl font-bold text-slate-700 focus:outline-none cursor-pointer appearance-none"
              >
                <option value="POPULAR">Món nổi bật</option>
                <option value="PRICE_ASC">Giá tăng dần</option>
                <option value="PRICE_DESC">Giá giảm dần</option>
              </select>
              <SlidersHorizontal className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Category Pills Bar */}
        <div className="flex items-center gap-2 overflow-x-auto pt-1 pb-1 scrollbar-none">
          <button
            type="button"
            onClick={() => handleCategorySelect('ALL')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategoryId === 'ALL'
                ? 'bg-blue-600 text-white shadow-xs shadow-blue-500/20'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            Tất cả món
          </button>

          <button
            type="button"
            onClick={() => handleCategorySelect('COMBOS')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
              selectedCategoryId === 'COMBOS'
                ? 'bg-amber-500 text-white shadow-xs shadow-amber-500/20'
                : 'bg-amber-50 text-amber-800 border border-amber-200/80 hover:bg-amber-100'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Combo Ưu Đãi</span>
          </button>

          {activeCategories.map((cat) => {
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleCategorySelect(cat.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                  selectedCategoryId === cat.id
                    ? 'bg-blue-600 text-white shadow-xs shadow-blue-500/20'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <span>{cat.name}</span>
              </button>
            );
          })}
        </div>

        {/* Search Results Feedback Banner */}
        {searchQuery.trim() && (
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2.5 pt-2 border-t border-slate-100 text-xs text-slate-700 font-medium">
            <div className="flex items-center gap-2 flex-wrap">
              <Search className="w-3.5 h-3.5 text-blue-600 shrink-0" />
              <span>
                Tìm kiếm từ khóa <strong className="font-extrabold text-blue-700">"{searchQuery}"</strong> trong phạm vi nút:
              </span>
              <span className="font-black text-blue-800 uppercase px-2.5 py-0.5 bg-blue-50 border border-blue-200/80 rounded-lg text-[11px] tracking-wide">
                {currentCategoryName}
              </span>
            </div>
            <div className="flex items-center gap-2 shrink-0 self-end sm:self-auto">
              <span className="font-extrabold bg-blue-600 text-white px-2.5 py-0.5 rounded-full text-[11px] shadow-2xs">
                {totalElements} kết quả
              </span>
              <button
                type="button"
                onClick={() => handleSearchChange('')}
                className="text-xs font-bold text-blue-700 hover:text-blue-900 underline cursor-pointer"
              >
                Xóa lọc
              </button>
            </div>
          </div>
        )}
      </div>



      {/* COMBOS TAB VIEW (WITH FRONTEND PAGINATION) */}
      {selectedCategoryId === 'COMBOS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <Flame className="w-5 h-5 text-amber-500 fill-amber-500" />
              <span>
                Danh Sách Combo Ưu Đãi — Trang {safeCurrentPage}/{totalPages} (Tổng: {totalElements} combo)
              </span>
            </h3>
          </div>

          {paginatedCombos.length === 0 ? (
            <div className="bg-white border border-dashed border-amber-200 rounded-2xl p-12 text-center space-y-3">
              <Flame className="w-10 h-10 text-amber-300 mx-auto" />
              <h4 className="text-sm font-bold text-slate-700">
                {searchQuery.trim()
                  ? `Không tìm thấy Combo nào phù hợp với từ khóa "${searchQuery}"`
                  : 'Hiện tại chưa có Combo ưu đãi nào'}
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {searchQuery.trim()
                  ? 'Hãy thử tìm kiếm từ khóa khác hoặc bấm Xóa lọc.'
                  : 'Vui lòng quay lại sau để cập nhật các gói Combo ưu đãi mới nhất.'}
              </p>
              {searchQuery.trim() && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCurrentPage(1);
                  }}
                  className="px-4 py-2 bg-amber-100 hover:bg-amber-200 text-amber-800 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  Xóa từ khóa tìm kiếm
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {paginatedCombos.map((combo) => (
                <div
                  key={combo.id}
                  className="bg-gradient-to-br from-amber-500/10 via-white to-amber-500/5 rounded-2xl border border-amber-200 p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-4 relative overflow-hidden group"
                >
                  <div className="absolute top-0 right-0 bg-amber-500 text-white text-[10px] font-black px-3 py-1 rounded-bl-xl uppercase tracking-wider">
                    Siêu Ưu Đãi
                  </div>

                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold text-sm shadow-xs">
                        <Utensils className="w-4 h-4" />
                      </div>
                      <h4 className="font-extrabold text-base text-slate-900 leading-snug">
                        {combo.name}
                      </h4>
                    </div>

                    <div className="pt-2">
                      <p className="text-xs font-bold text-slate-700 mb-1.5 flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5 text-amber-600" />
                        <span>Bao gồm {combo.foods.length} món ngon đặc sắc:</span>
                      </p>

                      <ul className="space-y-1">
                        {combo.foods.map((foodItem) => (
                          <li
                            key={foodItem.id}
                            className="text-xs text-slate-600 flex items-center justify-between bg-white/80 p-1.5 px-2.5 rounded-lg border border-slate-100"
                          >
                            <span className="truncate font-medium">{foodItem.name}</span>
                            <span className="text-[11px] font-bold text-slate-500 shrink-0 ml-2">
                              {formatVND(foodItem.price)}
                            </span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-amber-200/60 flex items-center justify-between gap-3">
                    <div>
                      <span className="text-[10px] font-semibold text-slate-500 block">
                        Tổng giá gốc: {formatVND(combo.totalOriginalPrice)}
                      </span>
                      <span className="text-lg font-black text-amber-700">
                        {formatVND(Math.round(combo.totalOriginalPrice * 0.85))}
                      </span>
                    </div>

                    <button
                      type="button"
                      onClick={() => onAddComboToCart(combo)}
                      className="px-4 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition-all cursor-pointer flex items-center gap-1.5 shrink-0 active:scale-95"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Thêm Combo</span>
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* CATEGORIES & FOODS GRID VIEW (WITH FRONTEND PAGINATION) */}
      {selectedCategoryId !== 'COMBOS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <Utensils className="w-4 h-4 text-blue-600" />
              <span>
                {typeof selectedCategoryId === 'number'
                  ? `Danh Mục: ${categories.find((c) => c.id === selectedCategoryId)?.name || 'Danh mục'} — Trang ${safeCurrentPage}/${totalPages} (Tổng: ${totalElements} món)`
                  : `Thực Đơn Món Ăn — Trang ${safeCurrentPage}/${totalPages} (Tổng: ${totalElements} món)`}
              </span>
            </h3>

            {isCategoryApiLoading && (
              <span className="inline-flex items-center gap-1.5 text-xs text-blue-600 font-bold bg-blue-50 px-3 py-1 rounded-full border border-blue-200 animate-pulse">
                <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                <span>Đang đồng bộ API...</span>
              </span>
            )}
          </div>

          {/* Skeleton Loader during API sync */}
          {isCategoryApiLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {Array.from({ length: pageSize }).map((_, idx) => (
                <div key={idx} className="bg-white rounded-2xl border border-slate-200 p-4 space-y-3 animate-pulse">
                  <div className="h-40 bg-slate-200 rounded-xl w-full" />
                  <div className="h-4 bg-slate-200 rounded w-3/4" />
                  <div className="h-3 bg-slate-100 rounded w-1/2" />
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <div className="h-5 bg-slate-200 rounded w-1/3" />
                    <div className="h-8 bg-blue-100 rounded-xl w-20" />
                  </div>
                </div>
              ))}
            </div>
          ) : paginatedFoods.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-12 text-center space-y-3">
              <Utensils className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="text-sm font-bold text-slate-700">
                {searchQuery.trim()
                  ? `Không tìm thấy món nào khớp với từ khóa "${searchQuery}" trong mục [${currentCategoryName}]`
                  : `Chưa có món ăn nào trong mục [${currentCategoryName}]`}
              </h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                {searchQuery.trim()
                  ? 'Hãy thử tìm kiếm với từ khóa khác hoặc chuyển sang danh mục món ăn khác.'
                  : 'Hãy thử chọn danh mục khác hoặc xóa bộ lọc để xem thực đơn.'}
              </p>
              {searchQuery.trim() ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setCurrentPage(1);
                  }}
                  className="px-4 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  Xóa từ khóa tìm kiếm
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery('');
                    setOnlyAvailable(false);
                    setSelectedCategoryId('ALL');
                    setCurrentPage(1);
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
                >
                  Đặt lại bộ lọc & Về trang 1
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {paginatedFoods.map((food) => {
                const qty = getItemQuantityInCart(food.id);
                const isAvailable = food.status === 'AVAILABLE';
                const catName = categories.find((c) => c.id === food.categoryId)?.name || '';

                return (
                  <div
                    key={food.id}
                    className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs hover:shadow-md hover:border-slate-300 transition-all flex flex-col justify-between overflow-hidden group"
                  >
                    {/* Top Image Box */}
                    <div className="relative h-44 bg-slate-100 overflow-hidden">
                      <img
                        src={food.url}
                        alt={food.name}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                        onError={(e) => {
                          (e.target as HTMLImageElement).src =
                            'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=600&q=80';
                        }}
                      />

                      {/* Quick Inspect Eye Button */}
                      <button
                        type="button"
                        onClick={() => setInspectFood(food)}
                        className="absolute top-2.5 right-2.5 w-8 h-8 rounded-full bg-slate-900/60 hover:bg-slate-900 text-white flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer shadow-xs"
                        title="Xem chi tiết món"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {/* Category Tag */}
                      {catName && (
                        <div className="absolute top-2.5 left-2.5 px-2.5 py-0.5 rounded-full bg-white/90 backdrop-blur-xs text-slate-800 text-[10px] font-bold shadow-2xs">
                          {catName}
                        </div>
                      )}

                      {/* Availability Tag */}
                      <div className="absolute bottom-2.5 left-2.5">
                        {!isAvailable ? (
                          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-500/90 text-white text-[10px] font-bold backdrop-blur-xs shadow-2xs">
                            <AlertCircle className="w-3 h-3" />
                            <span>Hết hàng</span>
                          </span>
                        ) : null}
                      </div>
                    </div>

                    {/* Information Body */}
                    <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
                      <div>
                        <h4 className="font-extrabold text-sm text-slate-900 line-clamp-2 leading-snug group-hover:text-blue-600 transition-colors">
                          {food.name}
                        </h4>
                        <p className="text-[11px] text-slate-400 mt-0.5">Mã món: #{food.id}</p>
                      </div>

                      {/* Price & Add Controls */}
                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="text-base font-extrabold text-blue-600 tracking-tight">
                          {formatVND(food.price)}
                        </span>

                        {!isAvailable ? (
                          <span className="text-xs font-bold text-rose-500 bg-rose-50 px-2.5 py-1 rounded-lg">
                            Tạm hết
                          </span>
                        ) : qty > 0 ? (
                          <div className="flex items-center bg-blue-50 border border-blue-200 rounded-xl p-0.5">
                            <button
                              type="button"
                              onClick={() => onUpdateCartQuantity(food.id, qty - 1)}
                              className="w-7 h-7 rounded-lg bg-white text-blue-700 hover:bg-blue-100 flex items-center justify-center font-bold text-xs shadow-2xs transition-all cursor-pointer"
                            >
                              <Minus className="w-3.5 h-3.5" />
                            </button>
                            <span className="w-7 text-center text-xs font-black text-blue-900">
                              {qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => onUpdateCartQuantity(food.id, qty + 1)}
                              className="w-7 h-7 rounded-lg bg-white text-blue-700 hover:bg-blue-100 flex items-center justify-center font-bold text-xs shadow-2xs transition-all cursor-pointer"
                            >
                              <Plus className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => onAddToCart(food)}
                            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-2xs transition-all cursor-pointer flex items-center gap-1 active:scale-95"
                          >
                            <Plus className="w-3.5 h-3.5" />
                            <span>Thêm món</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* UNIVERSAL FRONTEND PAGINATION BAR (FOR BOTH CATEGORIES & COMBOS) */}
      {totalElements > 0 && (
        <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex flex-col lg:flex-row items-center justify-between gap-4 mt-6">
          {/* Left: Size Selector & Page Info */}
          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
            <div className="flex items-center gap-2 bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-200">
              <span className="font-medium text-slate-500">Hiển thị / trang:</span>
              <select
                value={pageSize}
                onChange={(e) => {
                  setPageSize(Number(e.target.value));
                  setCurrentPage(1);
                }}
                className="bg-transparent font-bold text-slate-800 focus:outline-none cursor-pointer"
              >
                <option value={8}>8 {isCombosTab ? 'combo' : 'món'}</option>
                <option value={12}>12 {isCombosTab ? 'combo' : 'món'}</option>
                <option value={16}>16 {isCombosTab ? 'combo' : 'món'}</option>
                <option value={24}>24 {isCombosTab ? 'combo' : 'món'}</option>
              </select>
            </div>

            <span className="font-medium">
              Đang xem <strong className="text-slate-900">{startIndex + 1}</strong> -{' '}
              <strong className="text-slate-900">{endIndex}</strong> trên{' '}
              <strong className="text-blue-600">{totalElements}</strong> {isCombosTab ? 'combo' : 'món'}
            </span>

            <span className="hidden sm:inline-block text-slate-300">|</span>

            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold text-[11px]">
              Trang Frontend {safeCurrentPage} / {totalPages}
            </span>
          </div>

          {/* Right: Controls & Navigation */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCurrentPage(1)}
              disabled={safeCurrentPage === 1}
              className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
              title="Trang đầu"
            >
              <ChevronsLeft className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={safeCurrentPage === 1}
              className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
              title="Trang trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Numbers */}
            <div className="flex items-center gap-1">
              {getPageNumbers().map((num, idx) => {
                if (typeof num === 'string') {
                  return (
                    <span key={idx} className="px-2 py-1 text-slate-400 text-xs font-bold">
                      ...
                    </span>
                  );
                }
                const isCurrent = num === safeCurrentPage;
                return (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setCurrentPage(num)}
                    className={`min-w-[32px] h-8 px-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                      isCurrent
                        ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/30'
                        : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {num}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={() => setCurrentPage((prev) => Math.min(totalPages, prev + 1))}
              disabled={safeCurrentPage === totalPages}
              className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
              title="Trang tiếp"
            >
              <ChevronRight className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={() => setCurrentPage(totalPages)}
              disabled={safeCurrentPage === totalPages}
              className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed transition-all cursor-pointer shadow-2xs"
              title="Trang cuối"
            >
              <ChevronsRight className="w-4 h-4" />
            </button>

            {/* Jump page input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const p = Number(jumpPageInput);
                if (p >= 1 && p <= totalPages) {
                  setCurrentPage(p);
                  setJumpPageInput('');
                }
              }}
              className="flex items-center gap-1.5 ml-1 pl-2 border-l border-slate-200"
            >
              <span className="text-[11px] text-slate-400 font-medium">Đến:</span>
              <input
                type="number"
                min={1}
                max={totalPages}
                placeholder="#"
                value={jumpPageInput}
                onChange={(e) => setJumpPageInput(e.target.value)}
                className="w-12 px-2 py-1 bg-slate-50 border border-slate-200 rounded-lg text-xs font-bold text-center text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
              <button
                type="submit"
                disabled={!jumpPageInput}
                className="px-2 py-1 rounded-lg bg-blue-600 text-white font-bold text-[11px] hover:bg-blue-700 disabled:opacity-40 cursor-pointer"
              >
                <ArrowRight className="w-3 h-3" />
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Inspect Food Modal */}
      <FoodDetailModal
        isOpen={inspectFood !== null}
        onClose={() => setInspectFood(null)}
        food={inspectFood}
        categoryName={
          categories.find((c) => c.id === inspectFood?.categoryId)?.name
        }
        onAddToCart={(food, qty, notes) => onAddToCart(food, qty, notes)}
      />
    </div>
  );
};
