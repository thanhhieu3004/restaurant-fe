import type { CartItem } from '../components/CustomerLayout/CustomerCartDrawer';

const CART_STORAGE_KEY = 'restaurant_customer_cart';
const ONE_DAY_MS = 24 * 60 * 60 * 1000; // 24 hours in milliseconds (1 day)

export interface StoredCartData {
  items: CartItem[];
  updatedAt: number; // Timestamp in milliseconds
}

/**
 * Loads cart items from localStorage.
 * Returns empty array and sets wasExpired flag if data is missing, invalid, or older than 1 day.
 */
export function loadCartFromLocalStorage(): { items: CartItem[]; wasExpired: boolean } {
  try {
    const rawData = localStorage.getItem(CART_STORAGE_KEY);
    if (!rawData) {
      return { items: [], wasExpired: false };
    }

    const parsed: StoredCartData = JSON.parse(rawData);
    if (!parsed || !Array.isArray(parsed.items) || typeof parsed.updatedAt !== 'number') {
      localStorage.removeItem(CART_STORAGE_KEY);
      return { items: [], wasExpired: false };
    }

    const now = Date.now();
    const age = now - parsed.updatedAt;

    // Check if saved cart is older than 1 day (24 hours)
    if (age > ONE_DAY_MS) {
      localStorage.removeItem(CART_STORAGE_KEY);
      return { items: [], wasExpired: true };
    }

    return { items: parsed.items, wasExpired: false };
  } catch (err) {
    console.error('Error parsing cart from localStorage:', err);
    localStorage.removeItem(CART_STORAGE_KEY);
    return { items: [], wasExpired: false };
  }
}

/**
 * Saves cart items to localStorage with current timestamp.
 * Clears localStorage key if items array is empty.
 */
export function saveCartToLocalStorage(items: CartItem[]): void {
  try {
    if (items.length === 0) {
      localStorage.removeItem(CART_STORAGE_KEY);
      return;
    }

    const payload: StoredCartData = {
      items,
      updatedAt: Date.now(),
    };

    localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(payload));
  } catch (err) {
    console.error('Error saving cart to localStorage:', err);
  }
}

/**
 * Explicitly clears customer cart data from localStorage.
 */
export function clearCartFromLocalStorage(): void {
  try {
    localStorage.removeItem(CART_STORAGE_KEY);
  } catch (err) {
    console.error('Error clearing cart from localStorage:', err);
  }
}
