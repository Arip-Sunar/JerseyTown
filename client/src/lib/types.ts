export interface Ref { _id: string; name: string; slug: string }
export interface Country extends Ref { code?: string; confederation?: string }
export interface Club extends Ref { league: string; country?: Country }
export interface Season extends Ref { startYear: number; isCurrent: boolean }
export interface Category extends Ref { description: string; rank: number }

export type Pattern = 'solid' | 'stripes' | 'hoops' | 'sash' | 'halves' | 'pinstripes' | 'chevron' | 'gradient';
export interface Color { name: string; hex: string }

export interface Product {
  _id: string; name: string; slug: string;
  club: Club | null; country: Country | null; season: Season; category: Category;
  jerseyType: 'Home' | 'Away' | 'Third' | 'Special';
  gender: 'Men' | 'Women' | 'Kids' | 'Unisex';
  collectionName: string; releaseYear: number;
  description: string; material: string; authenticity: string;
  price: number; originalPrice: number | null;
  sizes: { size: string; stock: number }[]; stock: number;
  colors: Color[]; pattern: Pattern; images: string[]; model3DUrl: string;
  patches: { name: string; price: number }[]; namePrice: number; numberPrice: number;
  isFeatured: boolean; isTrending: boolean; isRetro: boolean; isNewArrival: boolean;
  isBestSeller: boolean; isLimited: boolean; isActive: boolean;
}

export interface Meta {
  clubs: Club[]; countries: Country[]; seasons: Season[]; categories: Category[]; leagues: string[];
  shipping: { valley: number; outside: number; freeAbove: number };
  payments: { cod: boolean; stripe: boolean };
}

export interface Personalisation { playerName: string; playerNumber: string; patch: string }
export interface CartLine extends Personalisation { product: string; size: string; quantity: number }
export interface Quote {
  items: (CartLine & { name: string; slug: string; image: string; unitPrice: number })[];
  subtotal: number; discount: number; shipping: number; total: number; coupon: string; couponError: string;
}

export interface Address { fullName: string; phone: string; line1: string; city: string; district: string; region: 'valley' | 'outside' }
export interface User { id: string; name: string; email: string; role: 'customer' | 'admin'; addresses: Address[] }
export interface Order {
  _id: string; number: string; createdAt: string; address: Address;
  items: (CartLine & { name: string; image: string; unitPrice: number })[];
  subtotal: number; shipping: number; discount: number; total: number; couponCode: string;
  paymentMethod: 'cod' | 'stripe'; paymentStatus: 'unpaid' | 'paid';
  status: 'pending' | 'confirmed' | 'processing' | 'shipped' | 'delivered' | 'cancelled';
  history: { status: string; note: string; at: string }[];
  user?: { name: string; email: string };
}
