import React, { useState, useMemo } from 'react';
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
} from 'lucide-react';
import type { Food, ComboWithDetails } from '../../types/food';
import { useMenu } from '../../context/MenuContext';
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
  const { categories, foods, combos, getComboWithDetails } = useMenu();

  const [selectedCategoryId, setSelectedCategoryId] = useState<number | 'ALL' | 'COMBOS'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<'POPULAR' | 'PRICE_ASC' | 'PRICE_DESC'>('POPULAR');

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

  // Filtered Foods
  const filteredFoods = useMemo(() => {
    let list = foods.filter((f) => f.status !== 'INACTIVE');

    if (selectedCategoryId === 'COMBOS') {
      return [];
    } else if (selectedCategoryId !== 'ALL') {
      list = list.filter((f) => f.categoryId === selectedCategoryId);
    }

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
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'PRICE_DESC') {
      list.sort((a, b) => b.price - a.price);
    }

    return list;
  }, [foods, selectedCategoryId, onlyAvailable, searchQuery, sortBy]);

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
      {/* Search & Sort Bar */}
      <div className="bg-white p-4 sm:p-5 rounded-2xl border border-slate-200 shadow-2xs space-y-3">
        <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
          {/* Search Box */}
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Tìm tên món ăn, lẩu, đồ uống..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-xs sm:text-sm bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all font-medium"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400 hover:text-slate-600 font-bold"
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
              onClick={() => setOnlyAvailable(!onlyAvailable)}
              className={`px-3 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer border flex items-center gap-1.5 shrink-0 ${
                onlyAvailable
                  ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <CheckCircle2 className={`w-3.5 h-3.5 ${onlyAvailable ? 'text-emerald-600' : 'text-slate-400'}`} />
              <span>Chỉ món còn hàng</span>
            </button>

            {/* Sort Dropdown */}
            <div className="relative shrink-0">
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as any)}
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
            onClick={() => setSelectedCategoryId('ALL')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer ${
              selectedCategoryId === 'ALL'
                ? 'bg-blue-600 text-white shadow-xs shadow-blue-500/20'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
            }`}
          >
            Tất cả ({foods.length})
          </button>

          <button
            type="button"
            onClick={() => setSelectedCategoryId('COMBOS')}
            className={`px-4 py-2 rounded-xl text-xs font-extrabold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
              selectedCategoryId === 'COMBOS'
                ? 'bg-amber-500 text-white shadow-xs shadow-amber-500/20'
                : 'bg-amber-50 text-amber-800 border border-amber-200/80 hover:bg-amber-100'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>Combo Ưu Đãi ({activeCombosWithDetails.length})</span>
          </button>

          {activeCategories.map((cat) => {
            const count = foods.filter((f) => f.categoryId === cat.id && f.status !== 'INACTIVE').length;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategoryId(cat.id)}
                className={`px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer flex items-center gap-1.5 ${
                  selectedCategoryId === cat.id
                    ? 'bg-blue-600 text-white shadow-xs shadow-blue-500/20'
                    : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                }`}
              >
                <span>{cat.name}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-md text-[10px] ${
                    selectedCategoryId === cat.id
                      ? 'bg-blue-700 text-white'
                      : 'bg-slate-200 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Featured Combos Showcase Section (if ALL or COMBOS selected) */}
      {(selectedCategoryId === 'ALL' || selectedCategoryId === 'COMBOS') &&
        activeCombosWithDetails.length > 0 && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
                <Flame className="w-5 h-5 text-amber-500 fill-amber-500" />
                <span>Combo Tiết Kiệm Dành Cho Nhóm & Gia Đình</span>
              </h3>
              <span className="text-xs text-amber-700 font-bold bg-amber-50 px-2.5 py-1 rounded-full border border-amber-200">
                Ưu đãi giảm tới 25%
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {activeCombosWithDetails.map((combo) => (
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
                        Tổng giá lẻ các món: {formatVND(combo.totalOriginalPrice)}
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
          </div>
        )}

      {/* Main Foods Grid */}
      {selectedCategoryId !== 'COMBOS' && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-extrabold text-slate-900 tracking-tight flex items-center gap-2">
              <Utensils className="w-4 h-4 text-blue-600" />
              <span>Thực Đơn Món Ăn ({filteredFoods.length})</span>
            </h3>
          </div>

          {filteredFoods.length === 0 ? (
            <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-12 text-center space-y-3">
              <Utensils className="w-10 h-10 text-slate-300 mx-auto" />
              <h4 className="text-sm font-bold text-slate-700">Không tìm thấy món ăn nào</h4>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Hãy thử đổi từ khóa tìm kiếm hoặc bỏ chọn các bộ lọc để xem đầy đủ thực đơn.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setOnlyAvailable(false);
                  setSelectedCategoryId('ALL');
                }}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl transition-colors cursor-pointer"
              >
                Đặt lại bộ lọc
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredFoods.map((food) => {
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
