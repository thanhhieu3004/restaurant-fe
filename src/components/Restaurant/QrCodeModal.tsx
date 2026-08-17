import React, { useState, useEffect } from 'react';
import { QrCode, X, Copy, Check, Download, Printer, RefreshCw, AlertCircle, Sparkles } from 'lucide-react';
import type { TableEntity, Restaurant, Floor, RestaurantEntity } from '../../types/restaurant';
import { useRestaurant } from '../../context/RestaurantContext';

interface QrCodeModalProps {
  table: TableEntity;
  restaurant?: Restaurant | RestaurantEntity | { name?: string; [key: string]: any };
  floor?: Floor;
  isOpen: boolean;
  onClose: () => void;
}

export const QrCodeModal: React.FC<QrCodeModalProps> = ({
  table,
  restaurant,
  floor,
  isOpen,
  onClose,
}) => {
  const { getTableQrBlob } = useRestaurant();
  const [copied, setCopied] = useState(false);
  const [qrImageUrl, setQrImageUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let objectUrl: string | null = null;
    let isCancelled = false;

    if (isOpen && table?.id) {
      setIsLoading(true);
      setError(null);
      setQrImageUrl(null);

      getTableQrBlob(table.id)
        .then((blob) => {
          if (!isCancelled) {
            objectUrl = URL.createObjectURL(blob);
            setQrImageUrl(objectUrl);
            setIsLoading(false);
          }
        })
        .catch((err: any) => {
          if (!isCancelled) {
            console.error(`Lỗi khi tải ảnh QR cho bàn #${table.id}:`, err);
            setError(err?.message || 'Không thể tải ảnh mã QR từ máy chủ.');
            setIsLoading(false);
          }
        });
    }

    return () => {
      isCancelled = true;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [isOpen, table?.id, getTableQrBlob]);

  if (!isOpen) return null;

  const qrCodeValue = table.qrCode || `table-${table.floorId}-${table.tableNumber}`;
  const orderUrl = `${window.location.origin}/customer/table/${encodeURIComponent(qrCodeValue)}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(orderUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQR = () => {
    if (!qrImageUrl) return;
    const link = document.createElement('a');
    link.href = qrImageUrl;
    link.download = `QR_Code_Ban_${table.tableNumber || table.id}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleRetry = () => {
    if (!table?.id) return;
    setIsLoading(true);
    setError(null);
    getTableQrImageBlobApi(table.id)
      .then((blob) => {
        const objectUrl = URL.createObjectURL(blob);
        setQrImageUrl(objectUrl);
        setIsLoading(false);
      })
      .catch((err: any) => {
        setError(err?.message || 'Không thể tải ảnh mã QR.');
        setIsLoading(false);
      });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white w-full max-w-md rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-blue-600/30 text-blue-400 flex items-center justify-center">
              <QrCode className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-base leading-tight">Mã QR Gọi Món Bàn</h3>
              <p className="text-xs text-slate-400">Dữ liệu mã QR trực tiếp từ Backend Service</p>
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

        {/* Printable Card Stand Canvas */}
        <div className="p-6 text-center space-y-5 bg-gradient-to-b from-slate-50 to-white">
          <div
            id="printable-card"
            className="p-6 bg-white border-2 border-slate-900 rounded-2xl shadow-md max-w-xs mx-auto space-y-4 relative"
          >
            <div className="inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 rounded-full text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Quét mã đặt món tại bàn</span>
            </div>

            <div>
              <h4 className="text-xl font-extrabold text-slate-900 tracking-tight">
                {restaurant?.name || 'Restaurant OS'}
              </h4>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {floor?.name || `Tầng ${floor?.index || ''} (ID #${table.floorId})`}
              </p>
            </div>

            {/* Real Backend QR Code Image */}
            <div className="w-48 h-48 mx-auto p-2 bg-white border border-slate-200 rounded-xl shadow-inner flex flex-col items-center justify-center relative group">
              {isLoading ? (
                <div className="flex flex-col items-center justify-center gap-2 text-slate-500">
                  <RefreshCw className="w-8 h-8 animate-spin text-blue-600" />
                  <span className="text-xs font-medium">Đang tải ảnh QR...</span>
                </div>
              ) : error ? (
                <div className="flex flex-col items-center justify-center gap-2 p-2 text-red-600 text-center">
                  <AlertCircle className="w-8 h-8" />
                  <span className="text-xs font-medium leading-tight">{error}</span>
                  <button
                    type="button"
                    onClick={handleRetry}
                    className="mt-1 px-2.5 py-1 text-xs bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md font-semibold cursor-pointer"
                  >
                    Thử lại
                  </button>
                </div>
              ) : qrImageUrl ? (
                <img
                  src={qrImageUrl}
                  alt={`Mã QR Bàn ${table.tableNumber}`}
                  className="w-full h-full object-contain rounded-lg"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <div className="flex flex-col items-center justify-center text-slate-400 text-xs">
                  <QrCode className="w-8 h-8 opacity-40 mb-1" />
                  <span>Không có ảnh QR</span>
                </div>
              )}
            </div>

            <div className="pt-2 border-t border-slate-100">
              <span className="text-2xl font-black text-blue-600 tracking-wider">
                BÀN: {table.tableNumber}
              </span>
              <p className="text-[11px] text-slate-500 font-medium">
                Sức chứa: {table.maxPerson} khách
              </p>
            </div>
          </div>

          {/* Direct URL display */}
          <div className="bg-slate-100 p-2.5 rounded-xl flex items-center justify-between text-xs text-slate-600 border border-slate-200">
            <span className="truncate max-w-[240px] font-mono text-[11px]">
              {orderUrl}
            </span>
            <button
              type="button"
              onClick={handleCopyLink}
              className="inline-flex items-center gap-1 text-blue-600 font-bold hover:underline shrink-0 ml-2 cursor-pointer"
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-600" />
                  <span className="text-emerald-600">Đã chép!</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Sao chép</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            disabled={!qrImageUrl || isLoading}
            onClick={handleDownloadQR}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 disabled:opacity-50 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Tải file PNG</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-colors shadow-sm cursor-pointer"
          >
            <Printer className="w-4 h-4" />
            <span>In thẻ bàn</span>
          </button>
        </div>
      </div>
    </div>
  );
};

