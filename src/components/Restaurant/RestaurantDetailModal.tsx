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
} from 'lucide-react';
import type { RestaurantStatus } from '../../types/restaurant';
import { useRestaurant } from '../../context/RestaurantContext';
import { getRestaurantByIdApi, type ApiResponse, type RestaurantEntity } from '../../services/restaurantApi';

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
    getFloorsByRestaurant,
    getTablesByRestaurant,
  } = useRestaurant();

  const [activeTab, setActiveTab] = useState<'info' | 'floors' | 'api'>('info');
  const [detailData, setDetailData] = useState<RestaurantEntity | null>(null);
  const [apiRawResponse, setApiRawResponse] = useState<ApiResponse<RestaurantEntity> | null>(null);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [copiedField, setCopiedField] = useState<string | null>(null);

  const localRes = restaurants.find((r) => r.id === restaurantId);
  const floors = getFloorsByRestaurant(restaurantId);
  const tables = getTablesByRestaurant(restaurantId);
  const totalCapacity = tables.reduce((acc, t) => acc + (t.maxPerson || 0), 0);

  useEffect(() => {
    if (!isOpen || !restaurantId) return;

    let isMounted = true;
    setIsLoading(true);
    setFetchError(null);

    const fetchDetail = async () => {
      try {
        const res = await getRestaurantByIdApi(restaurantId);
        if (isMounted) {
          setDetailData(res.body);
          setApiRawResponse(res);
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
  }, [isOpen, restaurantId, localRes]);

  if (!isOpen) return null;

  const current = detailData || localRes;
  const isSelected = selectedRestaurantId === restaurantId;

  const copyToClipboard = (text: string, fieldName: string) => {
    navigator.clipboard.writeText(text);
    setCopiedField(fieldName);
    setTimeout(() => setCopiedField(null), 2000);
  };

  const getStatusBadge = (status: RestaurantStatus = 'ACTIVE') => {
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
    }
  };

  const statusObj = getStatusBadge(current?.status);
  const StatusIcon = statusObj.icon;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[90vh]">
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
                Thông tin API Spring Boot: <code className="text-slate-300">GET /api/restaurant/{restaurantId}</code>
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
        <div className="px-6 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex gap-2">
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
                  ? 'border-blue-600 text-blue-600 bg-white shadow-2xs rounded-t-lg'
                  : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Sơ đồ Tầng & Bàn ({floors.length} tầng, {tables.length} bàn)</span>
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
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-blue-600 hover:border-blue-300 text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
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

                <div className="text-[11px] text-slate-500 font-mono">
                  Trạng thái entity: <strong className="text-slate-800">{current.status}</strong>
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
                  <p className="text-lg font-bold text-slate-900 mt-0.5">{floors.length} tầng</p>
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
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Danh sách tầng tại {current.name}
                </h4>
                <span className="text-xs text-slate-500">{floors.length} tầng được thiết lập</span>
              </div>

              {floors.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-xs text-slate-500">
                  Chưa có tầng nào được cấu hình cho chi nhánh này.
                </div>
              ) : (
                <div className="space-y-3">
                  {floors.map((fl) => {
                    const floorTables = tables.filter((t) => t.floorId === fl.id);
                    return (
                      <div
                        key={fl.id}
                        className="p-4 rounded-xl border border-slate-200 bg-white hover:border-slate-300 transition-all space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="w-7 h-7 rounded-lg bg-indigo-50 text-indigo-700 font-black text-xs flex items-center justify-center">
                              T{fl.index}
                            </span>
                            <div>
                              <p className="text-xs font-bold text-slate-900">{fl.name || `Tầng ${fl.index}`}</p>
                              <p className="text-[10px] text-slate-400">Trạng thái: {fl.status}</p>
                            </div>
                          </div>
                          <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700">
                            {floorTables.length} bàn
                          </span>
                        </div>

                        {floorTables.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 pt-2 border-t border-slate-100">
                            {floorTables.map((tbl) => (
                              <span
                                key={tbl.id}
                                className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                  tbl.status === 'OCCUPIED'
                                    ? 'bg-rose-50 text-rose-700 border-rose-200'
                                    : tbl.status === 'EMPTY'
                                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                    : tbl.status === 'RESERVED'
                                    ? 'bg-amber-50 text-amber-700 border-amber-200'
                                    : 'bg-slate-100 text-slate-700 border-slate-200'
                                }`}
                              >
                                {tbl.tableNumber} ({tbl.maxPerson} chỗ)
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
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
    </div>
  );
};
