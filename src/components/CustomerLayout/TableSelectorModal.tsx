import React, { useState } from 'react';
import { QrCode, Store, Layers, Utensils, Check, X, Search, Sparkles } from 'lucide-react';
import { useRestaurant } from '../../context/RestaurantContext';
import type { Table, Floor, Restaurant } from '../../types/restaurant';

interface TableSelectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedTableId: number | null;
  onSelectTable: (table: Table, floor: Floor, restaurant: Restaurant) => void;
}

export const TableSelectorModal: React.FC<TableSelectorModalProps> = ({
  isOpen,
  onClose,
  selectedTableId,
  onSelectTable,
}) => {
  const { restaurants, floors, tables } = useRestaurant();
  const [selectedRestId, setSelectedRestId] = useState<number>(
    restaurants[0]?.id || 1
  );
  const [selectedFloorId, setSelectedFloorId] = useState<number | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState<string>('');

  if (!isOpen) return null;

  const currentRestaurant = restaurants.find((r) => r.id === selectedRestId) || restaurants[0];
  const restaurantFloors = floors.filter((f) => f.restaurantId === selectedRestId);

  const filteredTables = tables.filter((t) => {
    if (t.restaurantId !== selectedRestId) return false;
    if (selectedFloorId !== 'ALL' && t.floorId !== selectedFloorId) return false;
    if (searchQuery.trim()) {
      return t.tableNumber.toLowerCase().includes(searchQuery.toLowerCase().trim());
    }
    return true;
  });

  const handleChoose = (table: Table) => {
    const floor = floors.find((f) => f.id === table.floorId) || floors[0];
    const rest = restaurants.find((r) => r.id === table.restaurantId) || restaurants[0];
    onSelectTable(table, floor, rest);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-xs p-4 animate-fadeIn">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-600 to-indigo-700 text-white">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-white/10 flex items-center justify-center backdrop-blur-md">
              <QrCode className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-lg leading-tight">Chọn Bàn Ăn / Quét Mã QR</h3>
              <p className="text-xs text-blue-100">
                Xác định vị trí bàn của bạn để gọi món trực tiếp tại bàn
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Filters Body */}
        <div className="p-5 space-y-4 overflow-y-auto flex-1 bg-slate-50">
          {/* Restaurant Selector */}
          <div>
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 flex items-center gap-1.5">
              <Store className="w-3.5 h-3.5 text-blue-600" />
              <span>Cơ sở nhà hàng</span>
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              {restaurants.map((rest) => (
                <button
                  key={rest.id}
                  type="button"
                  onClick={() => {
                    setSelectedRestId(rest.id);
                    setSelectedFloorId('ALL');
                  }}
                  className={`p-3 rounded-xl text-left border transition-all cursor-pointer ${
                    selectedRestId === rest.id
                      ? 'bg-blue-50 border-blue-600 ring-2 ring-blue-500/20 text-blue-900 font-bold'
                      : 'bg-white border-slate-200 text-slate-700 hover:border-slate-300'
                  }`}
                >
                  <p className="text-xs font-bold truncate">{rest.name}</p>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{rest.address}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Floor & Search Filter Bar */}
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2">
            {/* Floor Tabs */}
            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
              <button
                type="button"
                onClick={() => setSelectedFloorId('ALL')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                  selectedFloorId === 'ALL'
                    ? 'bg-slate-900 text-white shadow-xs'
                    : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                Tất cả tầng
              </button>
              {restaurantFloors.map((floor) => (
                <button
                  key={floor.id}
                  type="button"
                  onClick={() => setSelectedFloorId(floor.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    selectedFloorId === floor.id
                      ? 'bg-slate-900 text-white shadow-xs'
                      : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
                  }`}
                >
                  <span className="flex items-center gap-1">
                    <Layers className="w-3 h-3 text-slate-400" />
                    <span>{floor.name}</span>
                  </span>
                </button>
              ))}
            </div>

            {/* Search Box */}
            <div className="relative w-full sm:w-48">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Tìm số bàn..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Tables Grid */}
          <div className="pt-2">
            <p className="text-xs font-bold text-slate-500 mb-2 flex items-center justify-between">
              <span>Danh sách bàn ăn ({filteredTables.length} bàn)</span>
              <span className="text-[11px] text-emerald-600 font-semibold flex items-center gap-1">
                <Sparkles className="w-3 h-3" /> Chạm để chọn bàn gọi món
              </span>
            </p>

            {filteredTables.length === 0 ? (
              <div className="bg-white border border-dashed border-slate-200 rounded-xl p-8 text-center text-slate-500">
                <Utensils className="w-8 h-8 mx-auto text-slate-300 mb-2" />
                <p className="text-xs font-semibold">Không tìm thấy bàn phù hợp</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 max-h-64 overflow-y-auto pr-1">
                {filteredTables.map((table) => {
                  const isSelected = selectedTableId === table.id;
                  const isOccupied = table.status === 'OCCUPIED';

                  return (
                    <button
                      key={table.id}
                      type="button"
                      onClick={() => handleChoose(table)}
                      className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer relative group ${
                        isSelected
                          ? 'bg-blue-600 border-blue-600 text-white ring-2 ring-blue-500/30 shadow-md scale-[1.02]'
                          : isOccupied
                          ? 'bg-amber-50/60 border-amber-200 hover:border-amber-300 text-slate-800'
                          : 'bg-white border-slate-200 hover:border-blue-300 hover:shadow-xs text-slate-800'
                      }`}
                    >
                      {isSelected && (
                        <div className="absolute top-2 right-2 w-5 h-5 rounded-full bg-white text-blue-600 flex items-center justify-center">
                          <Check className="w-3.5 h-3.5 stroke-[3]" />
                        </div>
                      )}

                      <div className="flex items-center gap-2">
                        <span className={`text-base font-extrabold ${isSelected ? 'text-white' : 'text-slate-900'}`}>
                          Bàn {table.tableNumber}
                        </span>
                      </div>

                      <div className="mt-2 flex items-center justify-between text-[11px]">
                        <span className={isSelected ? 'text-blue-100' : 'text-slate-500'}>
                          Sức chứa: {table.maxPerson} khách
                        </span>
                      </div>

                      <div className="mt-2.5 pt-2 border-t border-slate-100/30 flex items-center justify-between">
                        <span
                          className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${
                            isSelected
                              ? 'bg-blue-700 text-white'
                              : isOccupied
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {isOccupied ? 'Có khách' : 'Trống'}
                        </span>
                        <span className={`text-[10px] ${isSelected ? 'text-blue-200' : 'text-slate-400'}`}>
                          {table.qrCode}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="p-4 bg-white border-t border-slate-100 flex items-center justify-between">
          <p className="text-xs text-slate-500">
            Hiện tại đang chọn: <span className="font-bold text-slate-900">{currentRestaurant.name}</span>
          </p>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
