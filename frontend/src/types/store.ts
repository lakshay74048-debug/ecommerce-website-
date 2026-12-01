export interface CategoryDTO {
  id: string;
  name: string;
  slug: string;
  description: string;
  image: string;
  displayOrder: number;
  isActive: boolean;
  _count?: { products: number };
}

export interface ProductColor {
  name: string;
  hex: string;
}

export interface ProductVariants {
  sizes: string[];
  colors: ProductColor[];
}

export interface ProductDTO {
  id: string;
  name: string;
  slug: string;
  sku: string;
  brand: string;
  shortDescription: string;
  description: string;
  price: number;
  mrp: number;
  discountPercent: number;
  stock: number;
  lowStockThreshold: number;
  images: string;
  variants: string;
  highlights: string;
  isFeatured: boolean;
  isTrending: boolean;
  isBestSeller: boolean;
  isNewArrival: boolean;
  isActive: boolean;
  ratingAvg: number;
  reviewCount: number;
  soldCount: number;
  categoryId: string;
  category?: {
    id: string;
    name: string;
    slug: string;
  };
  createdAt?: string | Date;
}

export interface CartItem {
  productId: string;
  name: string;
  slug: string;
  image: string;
  brand: string;
  price: number;
  mrp: number;
  quantity: number;
  variantSummary: string;
  maxStock: number;
}

export interface UserSessionDTO {
  id: string;
  name: string;
  email: string | null;
  mobile: string | null;
  role: string;
}

export interface AddressDTO {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  line1: string;
  line2: string | null;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
}
