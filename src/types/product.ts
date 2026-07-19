export interface Product {
  id: string;
  name: string;
  brand: string;
  price: number;
  originalPrice?: number;
  discountPercentage?: number;
  imageUrl: string;
  category: string;
  rating?: number;
}

export interface ViewedProduct extends Product {
  viewedAt: number; // Unix timestamp in milliseconds
}

export interface UserActivity {
  productId: string;
  activityType: 'VIEW' | 'WISHLIST' | 'CART' | 'PURCHASE';
  timestamp: number;
}
