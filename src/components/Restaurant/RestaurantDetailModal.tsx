import React, { useState, useEffect } from 'react';
import {
  X,
  Store,
  MapPin,
  Phone,
  Layers,
  Utensils,
  Clock,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Copy,
  Check,
  Edit2,
  ExternalLink,
  Code,
  Sparkles,
  Loader2,
  AlertCircle,
  Plus,
  Trash2,
  Users,
  RotateCw,
} from 'lucide-react';
import type { RestaurantStatus } from '../../types/restaurant';
import { useRestaurant } from '../../context/RestaurantContext';
import type { ApiResponse, RestaurantEntity } from '../../services/restaurantApi';

interface RestaurantDetailModalProps {
  restaurantId: number;
  isOpen: boolean;
  onClose: () => void;
  onEdit: (restaurant: RestaurantEntity) => void;
}

export const RestaurantDetailModal: React.FC<RestaurantDetailModalProps> = ({
  restaurantId,
  isOpen,
  onClose,
  onEdit,
}) => {
  const {
    restaurants,
    selectedRestaurantId,
    setSelectedRestaurantId,
    getRestaurantById,
    getFloorsByRestaurant,
    getTablesByRestaurant,
    createFloor,
    deleteFloor,
    reactivateRestaurant,
  } = useRestaurant();

  const [activeTab, setActiveTab] = useState<'info' | 'floors' | 'api'>('info');
  const [detailData, setDetailData] = useState<RestaurantEntity | null>(null);
  const [apiRawResponse, setApiRawResponse] = useState<ApiResponse<RestaurantEntity> | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isActivating, setIsActivating] = useState<boolean>(false);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  // Floor UI States
  const [floorError, setFloorError] = useState<string | null>(null);
  const [floorNotice, setFloorNotice] = useState<string | null>(null);
  const [selectedFloorId, setSelectedFloorId] = useState<number | null>(null);

  // Floor Modal Form States
  const [isAddFloorModalOpen, setIsAddFloorModalOpen] = useState<boolean>(false);
  const [newFloorIndex, setNewFloorIndex] = useState<number>(1);
  const [isSubmittingFloor, setIsSubmittingFloor] = useState<boolean>(false);
  const [deletingFloorId, setDeletingFloorId] = useState<number | null>(null);

  const localRes = restaurants.find((r) => r.id === restaurantId);
  const activeFloors = getFloorsByRestaurant(restaurantId);
  const tables = getTablesByRestaurant(restaurantId);
  const totalCapacity = tables.reduce((acc, t) => acc + (t.maxPerson || 0), 0);

  // Fetch restaurant details API
  useEffect(() => {
    if (!isOpen || !restaurantId) return;

    let isMounted = true;
    setIsLoading(true);
    setFetchError(null);

    const fetchDetail = async () => {
      try {
        const data = await getRestaurantById(restaurantId);
        if (isMounted) {
          setDetailData(data);
          setApiRawResponse(data ? { message: 'Thành công', body: data } : null);
        }
      } catch (err: any) {
        console.error(`Failed to fetch restaurant #${restaurantId} from API:`, err);
        if (isMounted) {
          setFetchError(err?.message || `Không thể tải chi tiết nhà hàng ID #${restaurantId}`);
          if (localRes) {
            setDetailData(localRes);
          }
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    };

    fetchDetail();

    return () => {
      isMounted = false;
    };
  }, [isOpen, restaurantId, localRes, getRestaurantById]);

  // Handle Reactivate Restaurant (PUT /restaurant/api/restaurant/active/{id})
  const handleReactivate = async () => {
    if (!current) return;
    setIsActivating(true);
    try {
      const res = await reactivateRestaurant(current.id);
      if (res.success) {
        setDetailData((prev) =>
          prev ? { ...prev, status: 'ACTIVE', updatedAt: new Date().toISOString() } : null
        );
      }
    } finally {
      setIsActivating(false);
    }
  };

  // Handle Create Floor
  const handleCreateFloorSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFloorIndex || newFloorIndex < 1) {
      setFloorError('Chỉ số tầng (index) phải lớn hơn hoặc bằng 1.');
      return;
    }

    setIsSubmittingFloor(true);
    setFloorError(null);
    try {
      const res = await createFloor({
        index: Number(newFloorIndex),
        restaurantId: Number(restaurantId),
      });
      if (res.success) {
        setFloorNotice(res.message || 'Tạo lầu thành công');
        setIsAddFloorModalOpen(false);
      } else {
        setFloorError(res.message || 'Lỗi khi tạo tầng');
      }
    } catch (err: any) {
      setFloorError(err?.message || 'Lỗi máy chủ khi tạo tầng');
    } finally {
      setIsSubmittingFloor(false);
    }
  };

  // Handle Delete Floor
  const handleDeleteFloorConfirm = async (floorId: number) => {
    setIsSubmittingFloor(true);
    setFloorError(null);
    try {
      const res = await deleteFloor(restaurantId, floorId);
      if (res.success) {
        setFloorNotice(res.message || 'Xóa lầu thành công');
        setDeletingFloorId(null);
      } else {
        setFloorError(res.message || 'Lỗi khi xóa tầng');
      }
    } catch (err: any) {
      setFloorError(err?.message || `Lỗi máy chủ khi xóa tầng ID #${floorId}`);
    } finally {
      setIsSubmittingFloor(false);
    }
  };

  if (!isOpen) return null;

  const current = detailData || localRes;
  const isSelected = selectedRestaurantId === restaurantId;

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const getStatusBadge = (status?: RestaurantStatus | string) => {
    switch (status) {
      case 'ACTIVE':
        return {
          label: 'Đang hoạt động',
          bg: 'bg-emerald-50 text-emerald-700 border-emerald-200',
          icon: CheckCircle2,
        };
      case 'INACTIVE':
        return {
          label: 'Tạm đóng cửa',
          bg: 'bg-rose-50 text-rose-700 border-rose-200',
          icon: XCircle,
        };
      case 'MAINTENANCE':
        return {
          label: 'Đang bảo trì',
          bg: 'bg-amber-50 text-amber-700 border-amber-200',
          icon: AlertTriangle,
        };
      default:
        return {
          label: status || 'Chưa xác định',
          bg: 'bg-slate-50 text-slate-700 border-slate-200',
          icon: AlertCircle,
        };
    }
  };

  const statusObj = getStatusBadge(current?.status);
  const StatusIcon = statusObj.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white w-full max-w-3xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center border border-blue-500/30 font-bold">
              <Store className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="font-bold text-base text-white">
                  {current?.name || 'Chi tiết nhà hàng'}
                </h3>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-slate-800 text-blue-300 border border-slate-700">
                  ID: #{restaurantId}
                </span>
              </div>
              <p className="text-xs text-slate-400">
                Thông tin API Backend: <code className="text-slate-300">GET /api/restaurant/{restaurantId}</code>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tab Navigation */}
        <div className="px-6 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0 overflow-x-auto">
          <div className="flex gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setActiveTab('info')}
              className={`py-3 px-3.5 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'info'
                  ? 'border-blue-600 text-blue-600 bg-white shadow-2xs rounded-t-lg'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Store className="w-3.5 h-3.5" />
              <span>Thông tin chi nhánh</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('floors')}
              className={`py-3 px-3.5 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'floors'
                  ? 'border-indigo-600 text-indigo-600 bg-white shadow-2xs rounded-t-lg'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Sơ đồ Tầng & Bàn ({activeFloors.length} tầng, {tables.length} bàn)</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('api')}
              className={`py-3 px-3.5 text-xs font-bold border-b-2 transition-all cursor-pointer flex items-center gap-2 ${
                activeTab === 'api'
                  ? 'border-blue-600 text-blue-600 bg-white shadow-2xs rounded-t-lg'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Code className="w-3.5 h-3.5" />
              <span>JSON Response</span>
            </button>
          </div>

          {current && (
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(current);
              }}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-blue-600 hover:border-blue-300 text-xs font-semibold shadow-2xs transition-colors cursor-pointer shrink-0 ml-2"
            >
              <Edit2 className="w-3.5 h-3.5 text-blue-600" />
              <span>Chỉnh sửa</span>
            </button>
          )}
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {fetchError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-800 px-4 py-3 rounded-xl flex items-center gap-2 text-xs font-semibold">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
              <span>{fetchError}</span>
            </div>
          )}

          {isLoading ? (
            <div className="py-16 text-center space-y-3">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin mx-auto" />
              <p className="text-xs font-medium text-slate-500">Đang tải thông tin chi nhánh từ Backend API...</p>
            </div>
          ) : !current ? (
            <div className="py-12 text-center text-slate-500 text-xs">
              Không tìm thấy thông tin chi nhánh này.
            </div>
          ) : activeTab === 'info' ? (
            <div className="space-y-5">
              {/* Status & Active Banner */}
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200">
                <div className="flex items-center gap-2.5">
                  <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${statusObj.bg}`}>
                    <StatusIcon className="w-3.5 h-3.5" />
                    <span>{statusObj.label}</span>
                  </span>

                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-blue-100 text-blue-800 text-[11px] font-bold">
                      <Sparkles className="w-3 h-3 text-blue-600" />
                      <span>Đang chọn quản lý</span>
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setSelectedRestaurantId(current.id)}
                      className="text-xs text-blue-600 font-bold hover:underline cursor-pointer"
                    >
                      Đặt làm chi nhánh quản lý
                    </button>
                  )}
                </div>

                <div className="flex items-center gap-3">
                  {current.status === 'INACTIVE' && (
                    <button
                      type="button"
                      onClick={handleReactivate}
                      disabled={isActivating}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold shadow-2xs transition-colors cursor-pointer disabled:opacity-60"
                      title="Kích hoạt lại nhà hàng (PUT /api/restaurant/active/{id})"
                    >
                      <RotateCw className={`w-3.5 h-3.5 ${isActivating ? 'animate-spin' : ''}`} />
                      <span>{isActivating ? 'Đang kích hoạt...' : 'Kích hoạt lại (Active)'}</span>
                    </button>
                  )}
                  <div className="text-[11px] text-slate-500 font-mono">
                    Trạng thái entity: <strong className="text-slate-800">{current.status}</strong>
                  </div>
                </div>
              </div>

              {/* Main Fields Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Address Box */}
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-rose-500" />
                      <span>Địa chỉ cơ sở</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(current.address, 'address')}
                      className="text-slate-400 hover:text-slate-700 transition-colors p-1"
                      title="Sao chép địa chỉ"
                    >
                      {copiedField === 'address' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <p className="text-sm font-semibold text-slate-800 leading-relaxed">
                    {current.address}
                  </p>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${current.name} ${current.address}`
                    )}`}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] text-blue-600 hover:text-blue-700 font-semibold pt-1"
                  >
                    <span>Xem vị trí Google Maps</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                </div>

                {/* Phone Hotline Box */}
                <div className="p-4 rounded-xl border border-slate-200 bg-white space-y-2">
                  <div className="flex items-center justify-between text-slate-400">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                      <Phone className="w-3.5 h-3.5 text-emerald-500" />
                      <span>Hotline liên hệ</span>
                    </span>
                    <button
                      type="button"
                      onClick={() => copyToClipboard(current.phone, 'phone')}
                      className="text-slate-400 hover:text-slate-700 transition-colors p-1"
                      title="Sao chép số điện thoại"
                    >
                      {copiedField === 'phone' ? (
                        <Check className="w-3.5 h-3.5 text-emerald-600" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                  <p className="text-base font-bold text-slate-900">
                    {current.phone}
                  </p>
                  <a
                    href={`tel:${current.phone.replace(/\s+/g, '')}`}
                    className="inline-flex items-center gap-1 text-[11px] text-emerald-600 hover:text-emerald-700 font-semibold pt-1"
                  >
                    <span>Gọi điện trực tiếp</span>
                    <Phone className="w-3 h-3" />
                  </a>
                </div>
              </div>

              {/* Statistics Overview */}
              <div className="grid grid-cols-3 gap-3">
                <div className="p-3.5 rounded-xl bg-indigo-50/70 border border-indigo-100 text-center">
                  <Layers className="w-5 h-5 text-indigo-600 mx-auto mb-1" />
                  <p className="text-[11px] text-slate-500 font-medium">Số tầng / khu vực</p>
                  <p className="text-lg font-bold text-slate-900 mt-0.5">{activeFloors.length} tầng</p>
                </div>

                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100 text-center">
                  <Utensils className="w-5 h-5 text-emerald-600 mx-auto mb-1" />
                  <p className="text-[11px] text-slate-500 font-medium">Tổng số bàn ăn</p>
                  <p className="text-lg font-bold text-slate-900 mt-0.5">{tables.length} bàn</p>
                </div>

                <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-100 text-center">
                  <Store className="w-5 h-5 text-blue-600 mx-auto mb-1" />
                  <p className="text-[11px] text-slate-500 font-medium">Sức chứa tối đa</p>
                  <p className="text-lg font-bold text-slate-900 mt-0.5">{totalCapacity} khách</p>
                </div>
              </div>

              {/* Timestamps */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-500 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Thời điểm tạo nhà hàng (createdAt):</span>
                  </span>
                  <strong className="text-slate-700 font-mono text-[11px]">
                    {new Date(current.createdAt).toLocaleString('vi-VN')}
                  </strong>
                </div>

                <div className="flex items-center justify-between border-t border-slate-200/60 pt-2">
                  <span className="flex items-center gap-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>Thời điểm cập nhật gần nhất (updatedAt):</span>
                  </span>
                  <strong className="text-slate-700 font-mono text-[11px]">
                    {new Date(current.updatedAt).toLocaleString('vi-VN')}
                  </strong>
                </div>
              </div>
            </div>
          ) : activeTab === 'floors' ? (
            /* FLOORS & TABLES DIAGRAM TAB MAPPED FROM GLOBAL CONTEXT */
            <div className="space-y-5">
              {/* Header Action Bar */}
              <div className="p-4 bg-indigo-50/80 rounded-2xl border border-indigo-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded bg-indigo-600 text-white font-mono font-bold text-[10px] uppercase">
                      FRONTEND MAP
                    </span>
                    <code className="text-xs font-mono font-bold text-indigo-900">
                      Sơ đồ tầng & bàn (Đã đồng bộ từ danh sách tầng global)
                    </code>
                  </div>
                  <p className="text-[11px] text-indigo-700 mt-1">
                    Dữ liệu tầng & bàn đã được tự động tải từ danh sách tất cả tầng sau khi đăng nhập (GET /restaurant/api/floor).
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      const nextIndex = activeFloors.length > 0 ? Math.max(...activeFloors.map((f) => f.index)) + 1 : 1;
                      setNewFloorIndex(nextIndex);
                      setIsAddFloorModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Thêm tầng mới</span>
                  </button>
                </div>
              </div>

              {/* Toast Notice */}
              {floorNotice && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-xl text-xs font-semibold flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{floorNotice}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFloorNotice(null)}
                    className="p-1 text-emerald-600 hover:text-emerald-800"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Error Notice */}
              {floorError && (
                <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs font-semibold flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{floorError}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setFloorError(null)}
                    className="p-1 text-rose-600 hover:text-rose-800"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {activeFloors.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-2xl border border-dashed border-slate-300 space-y-3">
                  <Layers className="w-10 h-10 text-slate-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">
                    Chưa có tầng nào cho chi nhánh này trong danh sách tầng đã tải.
                  </p>
                  <p className="text-[11px] text-slate-500">
                    Bấm "Thêm tầng mới" để tạo tầng cho nhà hàng này.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setNewFloorIndex(1);
                      setIsAddFloorModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold shadow-xs cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Tạo tầng đầu tiên</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-4">
                  {/* Interactive Floor Selection Pills */}
                  <div className="flex items-center gap-2 overflow-x-auto pb-1">
                    <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider shrink-0 mr-1">
                      Chọn tầng xem sơ đồ:
                    </span>
                    <button
                      type="button"
                      onClick={() => setSelectedFloorId(null)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer ${
                        selectedFloorId === null
                          ? 'bg-indigo-600 text-white shadow-xs'
                          : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                      }`}
                    >
                      Tất cả ({activeFloors.length} tầng)
                    </button>

                    {activeFloors.map((fl) => {
                      const isSelectedFloor = selectedFloorId === fl.id;
                      const floorTableCount = tables.filter((t) => t.floorId === fl.id).length;
                      return (
                        <button
                          key={fl.id}
                          type="button"
                          onClick={() => setSelectedFloorId(fl.id)}
                          className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all shrink-0 cursor-pointer flex items-center gap-1.5 ${
                            isSelectedFloor
                              ? 'bg-indigo-600 text-white shadow-xs'
                              : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-100'
                          }`}
                        >
                          <span>Tầng {fl.index}</span>
                          <span
                            className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                              isSelectedFloor ? 'bg-indigo-500 text-white' : 'bg-slate-100 text-slate-500'
                            }`}
                          >
                            {floorTableCount} bàn
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  {/* Floors List Cards */}
                  <div className="space-y-3">
                    {activeFloors
                      .filter((fl) => selectedFloorId === null || fl.id === selectedFloorId)
                      .map((fl) => {
                        const floorTables = tables.filter((t) => t.floorId === fl.id);
                        return (
                          <div
                            key={fl.id}
                            className="p-4 rounded-2xl border border-slate-200 bg-white hover:border-slate-300 transition-all space-y-3 shadow-2xs"
                          >
                            {/* Floor Card Top */}
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-3">
                                <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 font-black text-sm flex items-center justify-center border border-indigo-100 shadow-2xs">
                                  T{fl.index}
                                </div>
                                <div>
                                  <div className="flex items-center gap-2">
                                    <h5 className="text-sm font-bold text-slate-900">
                                      Tầng {fl.index}
                                    </h5>
                                    <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 border border-slate-200">
                                      floorId: #{fl.id}
                                    </span>
                                  </div>
                                  <p className="text-[11px] text-slate-400">
                                    Mã nhà hàng: <strong className="text-slate-600">#{fl.restaurantId}</strong> • Trạng thái: <strong className="text-slate-700">{fl.status || 'ACTIVE'}</strong>
                                  </p>
                                </div>
                              </div>

                              <div className="flex items-center gap-2">
                                <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                                  {floorTables.length} bàn ăn
                                </span>

                                <button
                                  type="button"
                                  onClick={() => setDeletingFloorId(fl.id)}
                                  className="p-1.5 rounded-lg text-rose-500 hover:text-rose-700 hover:bg-rose-50 transition-colors cursor-pointer border border-transparent hover:border-rose-200"
                                  title="Xóa lầu này (DELETE /restaurant/api/floor?id=...)"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>

                            {/* Tables Map on Floor */}
                            <div className="pt-2 border-t border-slate-100 space-y-2">
                              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                                <Utensils className="w-3.5 h-3.5 text-indigo-600" />
                                <span>Sơ đồ vị trí các bàn ăn ở Tầng {fl.index}:</span>
                              </p>

                              {floorTables.length === 0 ? (
                                <p className="text-xs text-slate-400 italic py-2">
                                  Chưa có bàn nào được gán cho Tầng {fl.index}.
                                </p>
                              ) : (
                                <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2">
                                  {floorTables.map((tbl) => {
                                    const isOccupied = tbl.status === 'OCCUPIED';
                                    const isEmpty = tbl.status === 'EMPTY';
                                    const isReserved = tbl.status === 'RESERVED';

                                    return (
                                      <div
                                        key={tbl.id}
                                        className={`p-2.5 rounded-xl border text-xs flex flex-col justify-between space-y-1 ${
                                          isOccupied
                                            ? 'bg-rose-50/70 border-rose-200 text-rose-900'
                                            : isEmpty
                                            ? 'bg-emerald-50/70 border-emerald-200 text-emerald-900'
                                            : isReserved
                                            ? 'bg-amber-50/70 border-amber-200 text-amber-900'
                                            : 'bg-slate-50 border-slate-200 text-slate-800'
                                        }`}
                                      >
                                        <div className="flex items-center justify-between">
                                          <span className="font-extrabold text-sm">
                                            {tbl.index !== undefined ? `Bàn ${tbl.index}` : (tbl.tableNumber || `Bàn #${tbl.id}`)}
                                          </span>
                                          <span className="text-[10px] font-mono text-slate-500">
                                            #{tbl.id}
                                          </span>
                                        </div>

                                        <div className="flex items-center justify-between text-[10px]">
                                          <span className="font-semibold">
                                            {isEmpty
                                              ? 'Bàn trống'
                                              : isOccupied
                                              ? 'Có khách'
                                              : isReserved
                                              ? 'Đã đặt'
                                              : tbl.status}
                                          </span>
                                          <span className="flex items-center gap-0.5 text-slate-500">
                                            <Users className="w-3 h-3" />
                                            <span>{tbl.maxPerson} chỗ</span>
                                          </span>
                                        </div>
                                      </div>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                  </div>
                </div>
              )}

              {/* Raw JSON Response Payload from Global Floor Context */}
              <div className="p-4 rounded-2xl bg-slate-900 text-slate-200 text-xs font-mono space-y-2 border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-400 flex items-center gap-1.5">
                    <Code className="w-4 h-4" />
                    <span>Danh sách Lầu của nhà hàng #{restaurantId} (Frontend Mapped JSON)</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => copyToClipboard(JSON.stringify(activeFloors, null, 2), 'floorJson')}
                    className="text-xs text-blue-300 hover:text-white font-semibold flex items-center gap-1"
                  >
                    {copiedField === 'floorJson' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Đã sao chép</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy JSON</span>
                      </>
                    )}
                  </button>
                </div>

                <pre className="p-3 bg-slate-950 rounded-xl overflow-x-auto max-h-48 text-[11px] leading-relaxed">
                  {JSON.stringify(
                    {
                      message: 'Danh sách lầu (Đồng bộ sau khi đăng nhập thành công)',
                      body: activeFloors,
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            </div>
          ) : (
            /* RAW RESTAURANT JSON TAB */
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                  <Code className="w-4 h-4 text-blue-600" />
                  <span>Spring Boot Backend ApiResponse payload</span>
                </span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(JSON.stringify(apiRawResponse, null, 2), 'rawJson')}
                  className="inline-flex items-center gap-1 text-xs text-blue-600 font-semibold hover:underline"
                >
                  {copiedField === 'rawJson' ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Đã sao chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Sao chép JSON</span>
                    </>
                  )}
                </button>
              </div>

              <div className="p-4 rounded-xl bg-slate-900 text-slate-200 text-xs font-mono overflow-x-auto max-h-72 border border-slate-800">
                <pre>{JSON.stringify(apiRawResponse || { message: 'Lấy thông tin nhà hàng thành công', body: current }, null, 2)}</pre>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <span className="text-xs text-slate-500 font-medium">
            Mã định danh hệ thống: <code className="text-slate-700 font-bold">restaurantId: {restaurantId}</code>
          </span>

          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-xl bg-slate-200 hover:bg-slate-300 text-slate-800 font-semibold text-xs transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>

      {/* MODAL: ADD FLOOR (POST /restaurant/api/floor matching floor-api.md) */}
      {isAddFloorModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden">
            <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-indigo-400" />
                <div>
                  <h3 className="font-bold text-sm">Thêm Tầng Mới (Floor API)</h3>
                  <p className="text-[10px] text-slate-400 font-mono">POST /restaurant/api/floor</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAddFloorModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-white transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateFloorSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Mã chi nhánh nhà hàng (restaurantId)
                </label>
                <input
                  type="text"
                  disabled
                  value={`${current?.name || 'Nhà hàng'} (ID: #${restaurantId})`}
                  className="w-full px-3.5 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-xs font-bold text-slate-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Chỉ số tầng (index) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  required
                  value={newFloorIndex}
                  onChange={(e) => setNewFloorIndex(parseInt(e.target.value, 10) || 1)}
                  className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-300 rounded-xl text-xs font-bold text-slate-800 focus:ring-2 focus:ring-indigo-500 focus:bg-white focus:outline-none"
                  placeholder="Ví dụ: 1, 2, 3..."
                />
                <p className="text-[11px] text-slate-400 mt-1">
                  JSON payload gửi tới Spring Boot: <code className="font-mono text-slate-700 font-semibold">{`{ "index": ${newFloorIndex}, "restaurantId": ${restaurantId} }`}</code>
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsAddFloorModalOpen(false)}
                  disabled={isSubmittingFloor}
                  className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer disabled:opacity-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingFloor}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-semibold text-xs shadow-xs cursor-pointer disabled:opacity-50"
                >
                  {isSubmittingFloor ? (
                    <>
                      <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      <span>Đang tạo...</span>
                    </>
                  ) : (
                    <span>Tạo tầng</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL: DELETE FLOOR CONFIRMATION (DELETE /restaurant/api/floor?restaurantId={restaurantId}&floorId={floorId}) */}
      {deletingFloorId !== null && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white w-full max-w-sm rounded-2xl shadow-2xl border border-slate-200 overflow-hidden p-6 space-y-4 text-center">
            <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">
                Xác nhận xóa Tầng ID #{deletingFloorId}?
              </h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Thao tác này sẽ gửi yêu cầu <code className="font-mono text-rose-600 bg-rose-50 px-1 py-0.5 rounded">DELETE /restaurant/api/floor?restaurantId={restaurantId}&floorId={deletingFloorId}</code> tới Backend API Gateway.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingFloorId(null)}
                disabled={isSubmittingFloor}
                className="px-4 py-2 rounded-xl border border-slate-300 text-slate-700 font-semibold text-xs hover:bg-slate-100 cursor-pointer disabled:opacity-50"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={() => handleDeleteFloorConfirm(deletingFloorId)}
                disabled={isSubmittingFloor}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-xs shadow-xs cursor-pointer disabled:opacity-50"
              >
                {isSubmittingFloor ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  <span>Xóa tầng</span>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

