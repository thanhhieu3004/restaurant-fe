import React, { useState } from 'react';
import { QrCode, X, Copy, Check, Download, Printer, Sparkles } from 'lucide-react';
import type { Table, Restaurant, Floor } from '../../types/restaurant';

interface QrCodeModalProps {
  table: Table;
  restaurant?: Restaurant;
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

  if (!isOpen) return null;

  const qrCodeValue = table.qrCode.startsWith('table-')
    ? table.qrCode
    : `table-${table.restaurantId}-${table.floorId % 100 || 1}-${table.id % 10 || 1}`;

  const orderUrl = `${window.location.origin}/customer/table/${qrCodeValue}`;

  const handleCopyLink = () => {
    navigator.clipboard.writeText(orderUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownloadQR = () => {
    const svgElement = document.getElementById(`qr-svg-${table.id}`);
    if (!svgElement) return;

    const svgData = new XMLSerializer().serializeToString(svgElement);
    const blob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `QR_Code_Ban_${table.tableNumber}.svg`;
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
              <h3 className="font-bold text-base leading-tight">Mã QR Gọi Món</h3>
              <p className="text-xs text-slate-400">Dành cho khách hàng quét bàn</p>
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
                {restaurant?.name || 'RestaurantOS'}
              </h4>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                {floor?.name || `Tầng ID #${table.floorId}`}
              </p>
            </div>

            {/* Simulated Clean QR Code Pattern */}
            <div className="w-44 h-44 mx-auto p-3 bg-white border border-slate-200 rounded-xl shadow-inner flex flex-col items-center justify-center relative group">
              <svg
                id={`qr-svg-${table.id}`}
                viewBox="0 0 100 100"
                className="w-full h-full text-slate-900"
                fill="currentColor"
              >
                {/* Simulated QR Modules */}
                <rect x="5" y="5" width="25" height="25" fill="black" />
                <rect x="10" y="10" width="15" height="15" fill="white" />
                <rect x="13" y="13" width="9" height="9" fill="black" />

                <rect x="70" y="5" width="25" height="25" fill="black" />
                <rect x="75" y="10" width="15" height="15" fill="white" />
                <rect x="78" y="13" width="9" height="9" fill="black" />

                <rect x="5" y="70" width="25" height="25" fill="black" />
                <rect x="10" y="75" width="15" height="15" fill="white" />
                <rect x="13" y="78" width="9" height="9" fill="black" />

                <rect x="35" y="10" width="10" height="10" fill="black" />
                <rect x="50" y="10" width="15" height="5" fill="black" />
                <rect x="35" y="25" width="25" height="5" fill="black" />

                <rect x="10" y="35" width="10" height="15" fill="black" />
                <rect x="25" y="35" width="10" height="25" fill="black" />

                <rect x="40" y="40" width="20" height="20" fill="black" />
                <rect x="65" y="40" width="10" height="10" fill="black" />
                <rect x="80" y="35" width="15" height="20" fill="black" />

                <rect x="35" y="65" width="15" height="15" fill="black" />
                <rect x="55" y="65" width="15" height="10" fill="black" />
                <rect x="75" y="70" width="20" height="20" fill="black" />
                <rect x="35" y="85" width="30" height="10" fill="black" />
              </svg>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-9 h-9 rounded-lg bg-blue-600 text-white flex items-center justify-center font-black text-xs shadow-md border-2 border-white">
                  POS
                </div>
              </div>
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
            onClick={handleDownloadQR}
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-100 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>Tải file SVG</span>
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
