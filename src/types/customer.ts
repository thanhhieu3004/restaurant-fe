export type CustomerStatus = 'ACTIVE' | 'VIP' | 'INACTIVE' | 'BLOCKED';

export interface CustomerEntity {
  id: number;
  fullName: string;
  phone: string;
  status: CustomerStatus | string;
}

export interface CustomerCreateRequest {
  fullName: string;
  phone: string;
}

export interface CustomerUpdateRequest {
  fullName: string;
}

export interface ApiResponse<T> {
  message: string;
  body: T | null;
}

export interface Customer {
  id: number;
  fullName: string;
  phone: string;
  status: CustomerStatus | string;
  email?: string;
  address?: string;
  note?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface LoyaltyPoint {
  id: number;
  customerId: number;
  point: number;
  updatedAt?: string;
}

export interface LoyaltyTransaction {
  id: number;
  customerId: number;
  pointsDelta: number;
  reason: string;
  createdAt: string;
}

export type MembershipTier = 'Đồng' | 'Bạc' | 'Vàng' | 'Bạch Kim';

export interface TierInfo {
  tier: MembershipTier;
  color: string;
  bgColor: string;
  borderColor: string;
  badgeBg: string;
  minPoints: number;
  nextTierPoints?: number;
}

export function getMembershipTier(points: number): TierInfo {
  if (points >= 2000) {
    return {
      tier: 'Bạch Kim',
      color: 'text-indigo-700',
      bgColor: 'bg-indigo-50',
      borderColor: 'border-indigo-200',
      badgeBg: 'bg-gradient-to-r from-indigo-600 to-purple-600 text-white',
      minPoints: 2000,
    };
  }
  if (points >= 800) {
    return {
      tier: 'Vàng',
      color: 'text-amber-700',
      bgColor: 'bg-amber-50',
      borderColor: 'border-amber-200',
      badgeBg: 'bg-gradient-to-r from-amber-500 to-yellow-500 text-white',
      minPoints: 800,
      nextTierPoints: 2000,
    };
  }
  if (points >= 300) {
    return {
      tier: 'Bạc',
      color: 'text-slate-700',
      bgColor: 'bg-slate-100',
      borderColor: 'border-slate-300',
      badgeBg: 'bg-gradient-to-r from-slate-400 to-slate-500 text-white',
      minPoints: 300,
      nextTierPoints: 800,
    };
  }
  return {
    tier: 'Đồng',
    color: 'text-amber-800',
    bgColor: 'bg-amber-100/50',
    borderColor: 'border-amber-300',
    badgeBg: 'bg-amber-700 text-white',
    minPoints: 0,
    nextTierPoints: 300,
  };
}
