import React, { useState, useEffect } from 'react';
import { X, User, Phone, Mail, MapPin, Tag, ShieldAlert, Award, FileText, Loader2 } from 'lucide-react';
import { useCustomer } from '../../context/CustomerContext';
import type { Customer, CustomerStatus } from '../../types/customer';

interface CreateCustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  customerToEdit?: Customer | null;
}

export const CreateCustomerModal: React.FC<CreateCustomerModalProps> = ({
  isOpen,
  onClose,
  customerToEdit,
}) => {
  const { addCustomer, updateCustomer, customers, getLoyaltyPoints } = useCustomer();

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [status, setStatus] = useState<CustomerStatus>('ACTIVE');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [note, setNote] = useState('');
  const [initialPoints, setInitialPoints] = useState<number>(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (customerToEdit) {
      setFullName(customerToEdit.fullName || '');
      setPhone(customerToEdit.phone || '');
      setStatus((customerToEdit.status as CustomerStatus) || 'ACTIVE');
      setEmail(customerToEdit.email || '');
      setAddress(customerToEdit.address || '');
      setNote(customerToEdit.note || '');
      setInitialPoints(getLoyaltyPoints(customerToEdit.id));
      setErrorMsg('');
    } else {
      setFullName('');
      setPhone('');
      setStatus('ACTIVE');
      setEmail('');
      setAddress('');
      setNote('');
      setInitialPoints(0);
      setErrorMsg('');
    }
  }, [customerToEdit, isOpen, getLoyaltyPoints]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    if (!fullName.trim()) {
      setErrorMsg('Vui lòng nhập họ và tên khách hàng.');
      return;
    }

    if (!customerToEdit && !phone.trim()) {
      setErrorMsg('Vui lòng nhập số điện thoại khách hàng.');
      return;
    }

    const cleanedPhone = phone.trim();

    // Check duplicate phone locally if customer list is present
    if (!customerToEdit && cleanedPhone) {
      const existing = customers.find(
        (c) => c.phone.replace(/\s+/g, '') === cleanedPhone.replace(/\s+/g, '')
      );
      if (existing) {
        setErrorMsg(`Số điện thoại "${cleanedPhone}" đã thuộc về khách hàng "${existing.fullName}".`);
        return;
      }
    }

    setIsSubmitting(true);
    try {
      if (customerToEdit) {
        // Backend CustomerUpdateRequest accepts { fullName }
        await updateCustomer(customerToEdit.id, {
          fullName: fullName.trim(),
          phone: cleanedPhone || customerToEdit.phone,
          status,
          email: email.trim(),
          address: address.trim(),
          note: note.trim(),
        });
      } else {
        // Backend CustomerCreateRequest accepts { fullName, phone }
        await addCustomer(
          {
            fullName: fullName.trim(),
            phone: cleanedPhone,
          },
          initialPoints
        );
      }

      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Có lỗi xảy ra khi xử lý yêu cầu khách hàng.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div
        className="fixed inset-0"
        onClick={isSubmitting ? undefined : onClose}
      />

      <div className="relative w-full max-w-lg bg-white rounded-2xl shadow-xl border border-slate-200 overflow-hidden z-10 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center font-bold">
              <User className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-slate-900">
                {customerToEdit ? 'Chỉnh Sửa Thông Tin Khách Hàng' : 'Thêm Khách Hàng Mới'}
              </h3>
              <p className="text-xs text-slate-500 font-mono">
                {customerToEdit ? `PUT /customer/api/customer/${customerToEdit.id}` : 'POST /customer/api/customer'}
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto flex-1">
          {errorMsg && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-700 text-xs flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Full Name & Phone */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <User className="w-3.5 h-3.5 text-blue-600" />
                <span>Họ và tên (fullName) <span className="text-rose-500">*</span></span>
              </label>
              <input
                type="text"
                placeholder="VD: Nguyễn Văn A"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                disabled={isSubmitting}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all font-medium disabled:opacity-60"
                required
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Phone className="w-3.5 h-3.5 text-blue-600" />
                <span>Số điện thoại (phone) {!customerToEdit && <span className="text-rose-500">*</span>}</span>
              </label>
              <input
                type="text"
                placeholder="VD: 0988123456"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                disabled={isSubmitting || !!customerToEdit}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all font-mono disabled:opacity-60"
                required={!customerToEdit}
              />
              {customerToEdit && (
                <p className="text-[10px] text-slate-400 mt-1">SĐT là duy nhất trên hệ thống</p>
              )}
            </div>
          </div>

          {/* Status & Initial Points */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                <Tag className="w-3.5 h-3.5 text-blue-600" />
                <span>Trạng thái tài khoản (status)</span>
              </label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as CustomerStatus)}
                disabled={isSubmitting}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 cursor-pointer disabled:opacity-60"
              >
                <option value="ACTIVE">ACTIVE (Hoạt động)</option>
                <option value="INACTIVE">INACTIVE (Tạm ngưng)</option>
                <option value="BLOCKED">BLOCKED (Bị khóa)</option>
              </select>
            </div>

            {!customerToEdit && (
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                  <Award className="w-3.5 h-3.5 text-amber-500" />
                  <span>Điểm thưởng khởi tạo (Loyalty)</span>
                </label>
                <input
                  type="number"
                  min="0"
                  step="10"
                  placeholder="0"
                  value={initialPoints}
                  onChange={(e) => setInitialPoints(Number(e.target.value))}
                  disabled={isSubmitting}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono font-bold disabled:opacity-60"
                />
              </div>
            )}
          </div>

          {/* Email */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <Mail className="w-3.5 h-3.5 text-blue-600" />
              <span>Địa chỉ Email</span>
            </label>
            <input
              type="email"
              placeholder="VD: example@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              disabled={isSubmitting}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all disabled:opacity-60"
            />
          </div>

          {/* Address */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <MapPin className="w-3.5 h-3.5 text-blue-600" />
              <span>Địa chỉ</span>
            </label>
            <input
              type="text"
              placeholder="VD: Số 123 Phố Huế, Hai Bà Trưng, Hà Nội"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              disabled={isSubmitting}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all disabled:opacity-60"
            />
          </div>

          {/* Note */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
              <FileText className="w-3.5 h-3.5 text-blue-600" />
              <span>Ghi chú sở thích / Dị ứng</span>
            </label>
            <textarea
              rows={2}
              placeholder="VD: Hay đặt tiệc sinh nhật, dị ứng hải sản, thích bàn cửa sổ..."
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={isSubmitting}
              className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all disabled:opacity-60"
            />
          </div>

          {/* Action Buttons */}
          <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer disabled:opacity-50"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-xs transition-all shadow-sm shadow-blue-500/20 cursor-pointer flex items-center gap-2 disabled:opacity-50"
            >
              {isSubmitting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              <span>{customerToEdit ? 'Lưu Thay Đổi (Cập Nhật)' : 'Tạo Khách Hàng'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
