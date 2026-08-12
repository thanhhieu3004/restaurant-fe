import React, { useState } from 'react';
import {
  Crown,
  Gift,
  Phone,
  Award,
  History,
  User,
  CheckCircle2,
} from 'lucide-react';
import { useCustomer } from '../../context/CustomerContext';

export const CustomerLoyaltyPortal: React.FC = () => {
  const { customers, getLoyaltyPoints, getTransactions } = useCustomer();
  const [searchPhone, setSearchPhone] = useState<string>('0988123456');
  const [searchedCustomer, setSearchedCustomer] = useState<any>(
    customers.find((c) => c.phone === '0988123456') || customers[0] || null
  );

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchPhone.trim()) return;

    const matched = customers.find(
      (c) => c.phone.trim() === searchPhone.trim() || c.fullName.toLowerCase().includes(searchPhone.toLowerCase().trim())
    );
    setSearchedCustomer(matched || null);
  };

  const points = searchedCustomer ? getLoyaltyPoints(searchedCustomer.id) : 0;
  const history = searchedCustomer ? getTransactions(searchedCustomer.id) : [];

  const getTier = (pts: number) => {
    if (pts >= 1000) return { name: 'Thành viên Kim Cương', color: 'from-purple-600 to-indigo-800', bg: 'bg-purple-100 text-purple-800 border-purple-200' };
    if (pts >= 300) return { name: 'Thành viên Vàng VIP', color: 'from-amber-500 to-amber-700', bg: 'bg-amber-100 text-amber-800 border-amber-200' };
    return { name: 'Thành viên Bạc', color: 'from-slate-700 to-slate-900', bg: 'bg-slate-100 text-slate-800 border-slate-200' };
  };

  const currentTier = getTier(points);

  const formatDate = (isoString?: string) => {
    if (!isoString) return '';
    const date = new Date(isoString);
    return date.toLocaleDateString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-24">
      {/* Top Search Card */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-purple-50 text-purple-700 text-xs font-semibold">
              <Gift className="w-3.5 h-3.5" />
              <span>Chương trình khách hàng thân thiết</span>
            </span>
            <h2 className="text-xl font-black text-slate-900 tracking-tight mt-1">
              Tra Cứu Thẻ Thành Viên & Tích Điểm
            </h2>
            <p className="text-xs text-slate-500">
              Nhập số điện thoại đăng ký để xem hạng thẻ, điểm thưởng tích lũy và quà tặng.
            </p>
          </div>
        </div>

        <form onSubmit={handleSearch} className="flex items-center gap-2 max-w-md">
          <div className="relative flex-1">
            <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="tel"
              placeholder="Nhập số điện thoại (VD: 0988123456)..."
              value={searchPhone}
              onChange={(e) => setSearchPhone(e.target.value)}
              className="w-full pl-10 pr-4 py-2.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-purple-500 font-semibold"
            />
          </div>
          <button
            type="submit"
            className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs transition-all cursor-pointer shrink-0"
          >
            Tra Cứu
          </button>
        </form>
      </div>

      {/* Customer Profile Result */}
      {!searchedCustomer ? (
        <div className="bg-white border border-dashed border-slate-200 rounded-2xl p-12 text-center space-y-3">
          <User className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-bold text-slate-800">Không tìm thấy thông tin thành viên</h3>
          <p className="text-xs text-slate-500 max-w-sm mx-auto">
            Số điện thoại này chưa đăng ký tài khoản thành viên. Hãy hỏi nhân viên phục vụ khi thanh toán để tích điểm ngay lần đầu dùng bữa!
          </p>
        </div>
      ) : (
        <div className="space-y-6">
          {/* Member Card Component */}
          <div
            className={`p-6 sm:p-8 rounded-3xl bg-gradient-to-r ${currentTier.color} text-white shadow-xl relative overflow-hidden space-y-6`}
          >
            <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full -mr-20 -mt-20 blur-2xl pointer-events-none" />

            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-white/10 backdrop-blur-md flex items-center justify-center font-bold text-lg">
                  <Crown className="w-6 h-6 text-amber-300" />
                </div>
                <div>
                  <span className="text-xs text-white/80 font-semibold">Thẻ Thành Viên RestaurantOS</span>
                  <h3 className="text-xl font-black">{searchedCustomer.fullName}</h3>
                </div>
              </div>

              <span className="px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-bold border border-white/30">
                {currentTier.name}
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pt-4 border-t border-white/20 relative z-10">
              <div>
                <p className="text-xs text-white/70">Số điện thoại:</p>
                <p className="text-sm font-extrabold tracking-wide mt-0.5">{searchedCustomer.phone}</p>
              </div>

              <div>
                <p className="text-xs text-white/70">Điểm thưởng hiện có:</p>
                <p className="text-2xl font-black text-amber-300 tracking-tight mt-0.5">
                  {points} <span className="text-xs font-semibold text-white/80">điểm</span>
                </p>
              </div>

              <div className="col-span-2 sm:col-span-1">
                <p className="text-xs text-white/70">Quyền lợi tích điểm:</p>
                <p className="text-xs font-bold text-white/90 mt-0.5">
                  10.000₫ = +1 Điểm thưởng
                </p>
              </div>
            </div>
          </div>

          {/* Perks & Vouchers Grid */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <Award className="w-4 h-4 text-purple-600" />
              <span>Đặc Quyền Thành Viên Theo Hạng Thẻ</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-xs text-slate-800">Thẻ Bạc (0 - 299 điểm)</span>
                  <CheckCircle2 className="w-4 h-4 text-slate-400" />
                </div>
                <p className="text-xs text-slate-600">Tích 1% giá trị hóa đơn. Nhận quà sinh nhật tặng món tráng miệng đặc biệt.</p>
              </div>

              <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-xs text-amber-900">Thẻ Vàng VIP (300 - 999 điểm)</span>
                  <Award className="w-4 h-4 text-amber-600" />
                </div>
                <p className="text-xs text-slate-600">Giảm trực tiếp 5% hóa đơn. Đặt trước bàn VIP không mất phí đặt cọc.</p>
              </div>

              <div className="p-4 rounded-xl border border-purple-200 bg-purple-50/60 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-xs text-purple-900">Thẻ Kim Cương (1000+ điểm)</span>
                  <Crown className="w-4 h-4 text-purple-600" />
                </div>
                <p className="text-xs text-slate-600">Giảm trực tiếp 10% toàn bộ thực đơn. Ưu tiên phục vụ món nhanh nhất từ bếp.</p>
              </div>
            </div>
          </div>

          {/* Points Transaction History Table */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-2xs space-y-4">
            <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
              <History className="w-4 h-4 text-blue-600" />
              <span>Lịch Sử Tích & Sử Dụng Điểm ({history.length} giao dịch)</span>
            </h3>

            {history.length === 0 ? (
              <p className="text-xs text-slate-500 py-4 text-center">Chưa có lịch sử giao dịch điểm.</p>
            ) : (
              <div className="divide-y divide-slate-100">
                {history.map((tx) => (
                  <div key={tx.id} className="py-3 flex items-center justify-between gap-3 text-xs">
                    <div>
                      <p className="font-bold text-slate-800">{tx.reason}</p>
                      <p className="text-[11px] text-slate-400">{formatDate(tx.createdAt)}</p>
                    </div>

                    <span
                      className={`font-black text-sm px-2.5 py-1 rounded-lg ${
                        tx.pointsDelta > 0
                          ? 'bg-emerald-50 text-emerald-700'
                          : 'bg-rose-50 text-rose-700'
                      }`}
                    >
                      {tx.pointsDelta > 0 ? `+${tx.pointsDelta}` : tx.pointsDelta} điểm
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
