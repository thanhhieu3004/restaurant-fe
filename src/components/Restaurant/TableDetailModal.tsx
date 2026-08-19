import React, { useState, useEffect } from 'react';
import { X, Table2, Layers, Users, Calendar, Clock, QrCode, AlertCircle, RefreshCw, CheckCircle2, Lock, Sparkles } from 'lucide-react';
import type { TableEntity, Restaurant, Floor, RestaurantEntity } from '../../types/restaurant';
import { useRestaurant } from '../../context/RestaurantContext';

interface TableDetailModalProps {
  tableId: number;
  restaurant?: Restaurant | RestaurantEntity | { name?: string; [key: string]: any };
  floor?: Floor;
  isOpen: boolean;
  onClose: () => void;
  onOpenQr: (table: TableEntity) => void;
}

export const TableDetailModal: React.FC<TableDetailModalProps> = ({
  tableId,
  restaurant,
  floor,
  isOpen,
  onClose,
  onOpenQr,
}) => {
  const { getTableById, emptyTable, blockTable, selectedRestaurantId, refreshTables } = useRestaurant();
  const [table, setTable] = useState<TableEntity | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isActionLoading, setIsActionLoading] = useState<boolean>(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isCancelled = false;

    if (isOpen && tableId) {
      setIsLoading(true);
      setError(null);
      setActionNotice(null);

      getTableById(tableId)
        .then((data) => {
          if (!isCancelled) {
            setTable(data);
            setIsLoading(false);
          }
        })
        .catch((err: any) => {
          if (!isCancelled) {
            console.error(`Lỗi khi lấy chi tiết bàn ID #${tableId}:`, err);
            setError(err?.message || `Không thể tải chi tiết bàn ID #${tableId}`);
            setIsLoading(false);
          }
        });
    }

    return () => {
      isCancelled = true;
    };
  }, [isOpen, tableId, getTableById]);

  if (!isOpen) return null;

  const handleEmptyTable = async () => {
    if (!table) return;
    const resId = table.restaurantId || (restaurant as any)?.id || selectedRestaurantId || 1;
    setIsActionLoading(true);
    setError(null);
    setActionNotice(null);

    const res = await emptyTable(resId, table.floorId, table.id);
    setIsActionLoading(false);

    if (res.success) {
      setTable((prev) => (prev ? { ...prev, status: 'EMPTY' } : prev));
      setActionNotice(res.message || 'Chuyển bàn về trạng thái EMPTY thành công');
      refreshTables();
    } else {
      setError(res.message || 'Chuyển trạng thái bàn về EMPTY thất bại');
    }
  };

  const handleBlockTable = async () => {
    if (!table) return;
    setIsActionLoading(true);
    setError(null);
    setActionNotice(null);

    const res = await blockTable(table.id);
    setIsActionLoading(false);

    if (res.success) {
      setTable((prev) => (prev ? { ...prev, status: 'BLOCKED' } : prev));
      setActionNotice(res.message || 'Khóa bàn (BLOCKED) thành công');
      refreshTables();
    } else {
      setError(res.message || 'Khóa bàn thất bại');
    }
  };

  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'EMPTY':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">Trống</span>;
      case 'OCCUPIED':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-amber-50 text-amber-700 border border-amber-200">Đang dùng</span>;
      case 'RESERVED':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-blue-50 text-blue-700 border border-blue-200">Đã đặt</span>;
      case 'DIRTY':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-rose-50 text-rose-700 border border-rose-200">Cần dọn</span>;
      case 'BLOCKED':
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-100 text-slate-700 border border-slate-300">Đang khóa</span>;
      default:
        return <span className="px-2.5 py-1 text-xs font-semibold rounded-full bg-slate-100 text-slate-600">{status || 'Không xác định'}</span>;
    }
  };

  const formatDate = (isoStr?: string) => {
    if (!isoStr) return '—';
    try {
      return new Date(isoStr).toLocaleString('vi-VN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoStr;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600/30 text-blue-400 flex items-center justify-center">
              <Table2 className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base leading-tight">
                Chi Tiết {table?.index !== undefined ? `Bàn ${table.index}` : (table?.tableNumber ? `#${table.tableNumber}` : `ID #${tableId}`)}
              </h3>
              <p className="text-xs text-slate-400">Dữ liệu từ API Backend (GET /restaurant/api/table/{tableId})</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 space-y-5 overflow-y-auto max-h-[80vh]">
          {isLoading ? (
            <div className="py-12 flex flex-col items-center justify-center gap-3 text-slate-500">
              <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
              <span className="text-sm font-medium">Đang tải thông tin bàn từ Backend...</span>
            </div>
          ) : error ? (
            <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
              <div className="text-sm">
                <p className="font-semibold">Không thể tải thông tin bàn</p>
                <p className="text-xs mt-1 text-red-600">{error}</p>
              </div>
            </div>
          ) : table ? (
            <div className="space-y-4">
              {/* Primary Info Card */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                <div>
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Số bàn (index)</span>
                  <h4 className="text-2xl font-extrabold text-slate-900 mt-0.5">
                    {table.index !== undefined ? `Bàn ${table.index}` : (table.tableNumber || `#${table.id}`)}
                  </h4>
                  <p className="text-xs text-slate-500 mt-0.5">Mã định danh hệ thống ID: #{table.id}</p>
                </div>
                <div className="text-right">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider block mb-1">Trạng thái</span>
                  {getStatusBadge(table.status)}
                </div>
              </div>

              {/* Grid Properties */}
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
                    <Users className="w-4 h-4 text-blue-600" />
                    <span>Sức chứa tối đa</span>
                  </div>
                  <p className="text-base font-bold text-slate-900">
                    {table.maxPerson || 4} khách
                  </p>
                </div>

                <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-1">
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 font-semibold">
                    <Layers className="w-4 h-4 text-blue-600" />
                    <span>Vị trí tầng / lầu</span>
                  </div>
                  <p className="text-base font-bold text-slate-900">
                    {floor?.name || `Tầng ${floor?.index || ''} (ID #${table.floorId})`}
                  </p>
                </div>
              </div>

              {/* Location info */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
                <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Chi nhánh nhà hàng</span>
                <p className="text-sm font-bold text-slate-900">
                  {restaurant?.name || `Nhà hàng ID #${table.restaurantId || '—'}`}
                </p>
                {restaurant?.address && (
                  <p className="text-xs text-slate-500">{restaurant.address}</p>
                )}
              </div>

              {/* QR Code Payload */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-white space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Mã định danh QR</span>
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenQr(table);
                    }}
                    className="inline-flex items-center gap-1 text-xs text-blue-600 font-bold hover:underline cursor-pointer"
                  >
                    <QrCode className="w-3.5 h-3.5" />
                    <span>Xem ảnh mã QR</span>
                  </button>
                </div>
                <p className="text-xs font-mono bg-slate-100 p-2 rounded-lg text-slate-700 break-all">
                  {table.qrCode || `table-${table.floorId}-${table.tableNumber}`}
                </p>
              </div>

              {actionNotice && (
                <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{actionNotice}</span>
                </div>
              )}

              {/* API Action Operations: empty & block */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2.5">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Thao Tác Trạng Thái Bàn
                </span>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={handleEmptyTable}
                    disabled={isActionLoading || table.status === 'EMPTY'}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-200 text-white disabled:text-slate-500 font-semibold text-xs rounded-xl transition-all shadow-2xs cursor-pointer disabled:cursor-not-allowed"
                    title="Chuyển trạng thái bàn về EMPTY (POST /restaurant/api/table/empty)"
                  >
                    {isActionLoading ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Sparkles className="w-3.5 h-3.5" />
                    )}
                    <span>Làm trống bàn (EMPTY)</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleBlockTable}
                    disabled={isActionLoading || table.status === 'BLOCKED'}
                    className="inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-900 disabled:bg-slate-200 text-white disabled:text-slate-500 font-semibold text-xs rounded-xl transition-all shadow-2xs cursor-pointer disabled:cursor-not-allowed"
                    title="Khóa bàn ăn tạm ngưng phục vụ (POST /restaurant/api/table/block)"
                  >
                    {isActionLoading ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Lock className="w-3.5 h-3.5" />
                    )}
                    <span>Khóa bàn (BLOCK)</span>
                  </button>
                </div>
              </div>

              {/* Timestamps */}
              <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50 text-xs text-slate-500 space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    Ngày tạo:
                  </span>
                  <span className="font-medium text-slate-700">{formatDate(table.createdAt)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    Cập nhật lần cuối:
                  </span>
                  <span className="font-medium text-slate-700">{formatDate(table.updatedAt)}</span>
                </div>
              </div>
            </div>
          ) : null}
        </div>

        {/* Footer */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          {table && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenQr(table);
              }}
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-colors shadow-sm cursor-pointer"
            >
              <QrCode className="w-4 h-4" />
              <span>Xem & In Mã QR</span>
            </button>
          )}
          <button
            type="button"
            onClick={onClose}
            className="ml-auto px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
