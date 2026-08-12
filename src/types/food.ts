export type CategoryStatus = 'ACTIVE' | 'INACTIVE';

export type FoodStatus = 'AVAILABLE' | 'OUT_OF_STOCK' | 'INACTIVE';

export type ComboStatus = 'ACTIVE' | 'INACTIVE';

export interface Category {
  id: number;
  name: string;
  status: CategoryStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Food {
  id: number;
  name: string;
  price: number; // BigDecimal in backend context
  url: string; // image url or visual representation
  categoryId: number;
  status: FoodStatus;
  createdAt: string;
  updatedAt: string;
}

export interface Combo {
  id: number;
  name: string;
  status: ComboStatus;
  createdAt: string;
  updatedAt: string;
}

export interface ComboDetail {
  foodId: number;
  comboId: number;
  createdAt: string;
}

export interface ComboWithDetails extends Combo {
  foods: Food[];
  totalOriginalPrice: number;
}
