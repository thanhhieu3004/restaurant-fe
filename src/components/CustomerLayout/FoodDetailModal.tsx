import React, { useState } from 'react';
import { X, Plus, Minus, ShoppingBag, Sparkles, Tag, CheckCircle2, AlertCircle } from 'lucide-react';
import type { Food } from '../../types/food';

interface FoodDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  food: Food | null;
  categoryName?: string;
  onAddToCart: (food: Food, quantity: number, notes: string) => void;
}

export const FoodDetailModal: React.FC<FoodDetailModalProps> = ({
  isOpen,
  onClose,
  food,
  categoryName,
  onAddToCart,
}) => {
  const [quantity, setQuantity] = useState<number>(1);
  const [notes, setNotes] = useState<string>('');

  if (!isOpen || !food) return null;

  const formatVND = (price: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(price);
  };

  const isAvailable = food.status === 'AVAILABLE';

  const handleAdd = () => {
    if (!isAvailable) return;
    onAddToCart(food, quantity, notes);
    setQuantity(1);
    setNotes('');
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Top Image Banner */}
        <div className="relative h-64 bg-slate-900 overflow-hidden shrink-0">
          <img
            src={food.url || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80'}
            alt={food.name}
            className="w-full h-full object-cover"
            onError={(e) => {
              (e.target as HTMLImageElement).src =
                'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80';
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/80 via-transparent to-slate-900/30" />

          {/* Close Button */}
          <button
            type="button"
            onClick={onClose}
            className="absolute top-3 right-3 w-9 h-9 rounded-full bg-slate-900/60 hover:bg-slate-900 text-white flex items-center justify-center backdrop-blur-md transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {/* Category Tag */}
          {categoryName && (
            <div className="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/90 backdrop-blur-md text-slate-800 text-xs font-bold shadow-xs flex items-center gap-1.5">
              <Tag className="w-3 h-3 text-blue-600" />
              <span>{categoryName}</span>
            </div>
          )}

          {/* Status Badge */}
          <div className="absolute bottom-3 left-3">
            {isAvailable ? (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-emerald-500/90 text-white text-xs font-bold backdrop-blur-md shadow-xs">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Sẵn sàng phục vụ</span>
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-rose-500/90 text-white text-xs font-bold backdrop-blur-md shadow-xs">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Tạm hết hàng</span>
              </span>
            )}
          </div>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Title & Price */}
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold text-slate-900 tracking-tight leading-snug">
                {food.name}
              </h2>
              <p className="text-xs text-slate-500 mt-1">Mã món: #{food.id}</p>
            </div>
            <div className="text-right shrink-0">
              <span className="text-2xl font-extrabold text-blue-600 tracking-tight">
                {formatVND(food.price)}
              </span>
            </div>
          </div>

          {/* Description */}
          <div className="bg-slate-50 rounded-xl p-4 border border-slate-100 space-y-1">
            <p className="text-xs font-bold text-slate-700 flex items-center gap-1">
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Thành phần & Hương vị chế biến</span>
            </p>
            <p className="text-xs text-slate-600 leading-relaxed">
              Món ăn được chế biến từ nguyên liệu tươi ngon chọn lọc trong ngày, nêm nếm theo công thức độc quyền của nhà hàng, đảm bảo trọn vẹn dinh dưỡng và hương vị đặc trưng.
            </p>
          </div>

          {/* Custom Notes Input */}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
              <span>Ghi chú thêm cho đầu bếp (Tùy chọn)</span>
              <span className="text-[10px] text-slate-400 font-normal">Tối đa 100 ký tự</span>
            </label>
            <textarea
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ví dụ: Không cay, ít đường, nhiều hành, mang ra cùng món chính..."
              maxLength={100}
              rows={2}
              className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all resize-none"
            />
          </div>

          {/* Quantity Controls */}
          <div className="flex items-center justify-between pt-2 border-t border-slate-100">
            <span className="text-xs font-bold text-slate-700">Số lượng phần món:</span>
            <div className="flex items-center gap-3 bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                disabled={quantity <= 1 || !isAvailable}
                className="w-8 h-8 rounded-lg bg-white text-slate-700 hover:bg-slate-200 disabled:opacity-40 flex items-center justify-center font-bold text-sm shadow-2xs transition-all cursor-pointer"
              >
                <Minus className="w-4 h-4" />
              </button>
              <span className="w-8 text-center text-sm font-extrabold text-slate-900">
                {quantity}
              </span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                disabled={!isAvailable}
                className="w-8 h-8 rounded-lg bg-white text-slate-700 hover:bg-slate-200 disabled:opacity-40 flex items-center justify-center font-bold text-sm shadow-2xs transition-all cursor-pointer"
              >
                <Plus className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Footer Action Button */}
        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-4">
          <div className="flex flex-col">
            <span className="text-[11px] text-slate-500 font-medium">Tạm tính ({quantity} phần)</span>
            <span className="text-lg font-bold text-slate-900">
              {formatVND(food.price * quantity)}
            </span>
          </div>

          <button
            type="button"
            onClick={handleAdd}
            disabled={!isAvailable}
            className={`px-6 py-3 rounded-xl font-bold text-xs flex items-center gap-2 transition-all cursor-pointer shadow-md ${
              isAvailable
                ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-blue-500/20 active:scale-95'
                : 'bg-slate-200 text-slate-400 cursor-not-allowed'
            }`}
          >
            <ShoppingBag className="w-4 h-4" />
            <span>{isAvailable ? 'Thêm Vào Giỏ Hàng' : 'Tạm Hết Hàng'}</span>
          </button>
        </div>
      </div>
    </div>
  );
};
