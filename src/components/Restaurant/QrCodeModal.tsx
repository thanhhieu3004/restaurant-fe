import React, { useState, useEffect, useRef } from 'react';
import { QRCodeCanvas } from 'qrcode.react';
import { QrCode, X, Copy, Check, Download, Printer, Sparkles, ExternalLink } from 'lucide-react';
import type { TableEntity, Restaurant, Floor, RestaurantEntity } from '../../types/restaurant';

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
  const [copied, setCopied] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  // Default table identifier (e.g. TABLE-5-1 or table.qrCode)
  const defaultTableCode = table?.qrCode || `TABLE-${table?.floorId || 1}-${table?.index ?? table?.tableNumber ?? table?.id}`;
  
  // Base origin (e.g. http://localhost:3000)
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:3000';

  // Editable URL state for maximum flexibility
  const [targetUrl, setTargetUrl] = useState<string>(
    `${origin}/customer/table/${encodeURIComponent(defaultTableCode)}`
  );

  // Sync state when table changes or modal opens
  useEffect(() => {
    if (isOpen && table) {
      const code = table.qrCode || `TABLE-${table.floorId || 1}-${table.index ?? table.tableNumber ?? table.id}`;
      setTargetUrl(`${origin}/customer/table/${encodeURIComponent(code)}`);
    }
  }, [isOpen, table, origin]);

  if (!isOpen) return null;

  const tableNumText = table.index !== undefined ? `${table.index}` : (table.tableNumber || `${table.id}`);

  const handleCopyLink = () => {
    navigator.clipboard.writeText(targetUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQR = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    // Convert canvas to image PNG and download
    const image = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = image;
    link.download = `QR_Ban_${tableNumText}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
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
              <p className="text-xs text-slate-400">Sinh mã QR trực tiếp tại Frontend theo liên kết</p>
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

            {/* Frontend Generated Canvas QR Code */}
            <div className="w-48 h-48 mx-auto p-2.5 bg-white border border-slate-200 rounded-xl shadow-inner flex items-center justify-center relative">
              <QRCodeCanvas
                ref={canvasRef}
                value={targetUrl}
                size={180}
                level="H"
                includeMargin={true}
                bgColor="#FFFFFF"
                fgColor="#0F172A"
              />
            </div>

            <div className="pt-2 border-t border-slate-100">
              <span className="text-2xl font-black text-blue-600 tracking-wider">
                BÀN: {tableNumText}
              </span>
              <p className="text-[11px] text-slate-500 font-medium">
                Sức chứa: {table.maxPerson} khách
              </p>
            </div>
          </div>

          {/* Direct URL input display */}
          <div className="space-y-1.5 text-left">
            <label className="text-[11px] font-bold text-slate-600 uppercase tracking-wider block">
              Đường dẫn khi quét mã QR:
            </label>
            <div className="bg-slate-100 p-2.5 rounded-xl flex items-center justify-between text-xs text-slate-700 border border-slate-200 gap-2">
              <input
                type="text"
                value={targetUrl}
                onChange={(e) => setTargetUrl(e.target.value)}
                className="flex-1 font-mono text-[11px] bg-transparent focus:outline-none text-slate-800 truncate"
                title="Sửa đường dẫn mã QR nếu cần"
              />
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="inline-flex items-center gap-1 text-blue-600 font-bold hover:underline cursor-pointer text-xs"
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
                <a
                  href={targetUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="p-1 text-slate-500 hover:text-blue-600 transition-colors"
                  title="Mở liên kết trong tab mới"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={handleDownloadQR}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors cursor-pointer shadow-2xs"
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

