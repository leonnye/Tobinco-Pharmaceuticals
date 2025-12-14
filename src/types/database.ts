export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string;
          email: string;
          full_name: string;
          role: 'admin' | 'inventory_manager';
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id: string;
          email: string;
          full_name: string;
          role?: 'admin' | 'inventory_manager';
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string;
          role?: 'admin' | 'inventory_manager';
          created_at?: string;
          updated_at?: string;
        };
      };
      products: {
        Row: {
          id: string;
          name: string;
          category: string;
          batch_number: string;
          expiry_date: string;
          unit_price: number;
          reorder_level: number;
          created_at: string;
          updated_at: string;
          created_by: string | null;
        };
        Insert: {
          id?: string;
          name: string;
          category: string;
          batch_number: string;
          expiry_date: string;
          unit_price: number;
          reorder_level?: number;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
        };
        Update: {
          id?: string;
          name?: string;
          category?: string;
          batch_number?: string;
          expiry_date?: string;
          unit_price?: number;
          reorder_level?: number;
          created_at?: string;
          updated_at?: string;
          created_by?: string | null;
        };
      };
      inventory: {
        Row: {
          id: string;
          product_id: string;
          quantity: number;
          warehouse_location: string;
          last_updated: string;
          updated_by: string | null;
        };
        Insert: {
          id?: string;
          product_id: string;
          quantity?: number;
          warehouse_location: string;
          last_updated?: string;
          updated_by?: string | null;
        };
        Update: {
          id?: string;
          product_id?: string;
          quantity?: number;
          warehouse_location?: string;
          last_updated?: string;
          updated_by?: string | null;
        };
      };
    };
  };
}

export type Profile = Database['public']['Tables']['profiles']['Row'];
export type Product = Database['public']['Tables']['products']['Row'];
export type Inventory = Database['public']['Tables']['inventory']['Row'];

export type ProductWithInventory = Product & {
  inventory: Inventory | null;
};
