export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type MerchCategory = 'Accessory' | 'Apparel';
export type CustomerRole = 'customer' | 'admin';
export type OrderStatus =
  | 'Awaiting Shipping Fee'
  | 'Pending Payment'
  | 'Queued'
  | 'In Production'
  | 'Ready'
  | 'Shipped'
  | 'Completed'
  | 'Cancelled';
export type PaymentMethod = 'GCash' | 'Bank Transfer';
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';
export type CourierType = 'J&T Express' | 'GrabExpress' | 'Lalamove';
export type InquiryStatus = 'New' | 'Read' | 'Replied' | 'Archived';

export interface Database {
  public: {
    Tables: {
      catalogues: {
        Row: {
          catalogue_id: number;
          catalogue_code: string;
          catalogue_name: string;
          catalogue_description: string | null;
          banner_image: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          catalogue_id?: number;
          catalogue_code: string;
          catalogue_name: string;
          catalogue_description?: string | null;
          banner_image?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          catalogue_id?: number;
          catalogue_code?: string;
          catalogue_name?: string;
          catalogue_description?: string | null;
          banner_image?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      selections: {
        Row: {
          selection_id: number;
          catalogue_id: number;
          selection_code: string;
          selection_name: string;
          selection_description: string | null;
          display_image: string | null;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          selection_id?: number;
          catalogue_id: number;
          selection_code: string;
          selection_name: string;
          selection_description?: string | null;
          display_image?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          selection_id?: number;
          catalogue_id?: number;
          selection_code?: string;
          selection_name?: string;
          selection_description?: string | null;
          display_image?: string | null;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'selections_catalogue_id_fkey';
            columns: ['catalogue_id'];
            isOneToOne: false;
            referencedRelation: 'catalogues';
            referencedColumns: ['catalogue_id'];
          },
        ];
      };
      design_slots: {
        Row: {
          slot_id: number;
          slot_name: string;
        };
        Insert: {
          slot_id?: number;
          slot_name: string;
        };
        Update: {
          slot_id?: number;
          slot_name?: string;
        };
        Relationships: [];
      };
      designs: {
        Row: {
          design_id: number;
          catalogue_id: number;
          selection_id: number | null;
          slot_id: number | null;
          design_code: string;
          design_name: string;
          display_image: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          design_id?: number;
          catalogue_id: number;
          selection_id?: number | null;
          slot_id?: number | null;
          design_code: string;
          design_name: string;
          display_image: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          design_id?: number;
          catalogue_id?: number;
          selection_id?: number | null;
          slot_id?: number | null;
          design_code?: string;
          design_name?: string;
          display_image?: string;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'designs_catalogue_id_fkey';
            columns: ['catalogue_id'];
            isOneToOne: false;
            referencedRelation: 'catalogues';
            referencedColumns: ['catalogue_id'];
          },
          {
            foreignKeyName: 'fk_designs_selection_catalogue';
            columns: ['selection_id', 'catalogue_id'];
            isOneToOne: false;
            referencedRelation: 'selections';
            referencedColumns: ['selection_id', 'catalogue_id'];
          },
          {
            foreignKeyName: 'designs_slot_id_fkey';
            columns: ['slot_id'];
            isOneToOne: false;
            referencedRelation: 'design_slots';
            referencedColumns: ['slot_id'];
          },
        ];
      };
      merch_types: {
        Row: {
          merch_type_id: number;
          merch_code: string;
          merch_name: string;
          category: MerchCategory;
          base_price: number;
          requires_size_color: boolean;
          allows_back_design: boolean;
          back_design_fee: number;
          is_active: boolean;
        };
        Insert: {
          merch_type_id?: number;
          merch_code: string;
          merch_name: string;
          category: MerchCategory;
          base_price?: number;
          requires_size_color?: boolean;
          allows_back_design?: boolean;
          back_design_fee?: number;
          is_active?: boolean;
        };
        Update: {
          merch_type_id?: number;
          merch_code?: string;
          merch_name?: string;
          category?: MerchCategory;
          base_price?: number;
          requires_size_color?: boolean;
          allows_back_design?: boolean;
          back_design_fee?: number;
          is_active?: boolean;
        };
        Relationships: [];
      };
      materials: {
        Row: {
          material_id: number;
          merch_type_id: number;
          material_name: string;
          size: string;
          color: string;
          additional_price: number;
          stock: number;
          is_active: boolean;
        };
        Insert: {
          material_id?: number;
          merch_type_id: number;
          material_name: string;
          size?: string;
          color?: string;
          additional_price?: number;
          stock?: number;
          is_active?: boolean;
        };
        Update: {
          material_id?: number;
          merch_type_id?: number;
          material_name?: string;
          size?: string;
          color?: string;
          additional_price?: number;
          stock?: number;
          is_active?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'materials_merch_type_id_fkey';
            columns: ['merch_type_id'];
            isOneToOne: false;
            referencedRelation: 'merch_types';
            referencedColumns: ['merch_type_id'];
          },
        ];
      };
      variations: {
        Row: {
          variation_id: number;
          design_id: number;
          merch_type_id: number;
          price_override: number | null;
          is_active: boolean;
        };
        Insert: {
          variation_id?: number;
          design_id: number;
          merch_type_id: number;
          price_override?: number | null;
          is_active?: boolean;
        };
        Update: {
          variation_id?: number;
          design_id?: number;
          merch_type_id?: number;
          price_override?: number | null;
          is_active?: boolean;
        };
        Relationships: [
          {
            foreignKeyName: 'variations_design_id_fkey';
            columns: ['design_id'];
            isOneToOne: false;
            referencedRelation: 'designs';
            referencedColumns: ['design_id'];
          },
          {
            foreignKeyName: 'variations_merch_type_id_fkey';
            columns: ['merch_type_id'];
            isOneToOne: false;
            referencedRelation: 'merch_types';
            referencedColumns: ['merch_type_id'];
          },
        ];
      };
      customers: {
        Row: {
          customer_id: number;
          auth_user_id: string | null;
          google_id: string | null;
          role: CustomerRole;
          full_name: string;
          email: string;
          phone_number: string | null;
          default_address: string | null;
          created_at: string;
        };
        Insert: {
          customer_id?: number;
          auth_user_id?: string | null;
          google_id?: string | null;
          role?: CustomerRole;
          full_name: string;
          email: string;
          phone_number?: string | null;
          default_address?: string | null;
          created_at?: string;
        };
        Update: {
          customer_id?: number;
          auth_user_id?: string | null;
          google_id?: string | null;
          role?: CustomerRole;
          full_name?: string;
          email?: string;
          phone_number?: string | null;
          default_address?: string | null;
          created_at?: string;
        };
        Relationships: [];
      };
      cart_items: {
        Row: {
          cart_item_id: number;
          customer_id: number;
          material_id: number;
          front_design_id: number;
          back_design_id: number | null;
          quantity: number;
          added_at: string;
        };
        Insert: {
          cart_item_id?: number;
          customer_id: number;
          material_id: number;
          front_design_id: number;
          back_design_id?: number | null;
          quantity?: number;
          added_at?: string;
        };
        Update: {
          cart_item_id?: number;
          customer_id?: number;
          material_id?: number;
          front_design_id?: number;
          back_design_id?: number | null;
          quantity?: number;
          added_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'cart_items_customer_id_fkey';
            columns: ['customer_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['customer_id'];
          },
          {
            foreignKeyName: 'cart_items_material_id_fkey';
            columns: ['material_id'];
            isOneToOne: false;
            referencedRelation: 'materials';
            referencedColumns: ['material_id'];
          },
          {
            foreignKeyName: 'cart_items_front_design_id_fkey';
            columns: ['front_design_id'];
            isOneToOne: false;
            referencedRelation: 'designs';
            referencedColumns: ['design_id'];
          },
          {
            foreignKeyName: 'cart_items_back_design_id_fkey';
            columns: ['back_design_id'];
            isOneToOne: false;
            referencedRelation: 'designs';
            referencedColumns: ['design_id'];
          },
        ];
      };
      payment_qr_codes: {
        Row: {
          qr_id: number;
          label: string;
          payment_method: PaymentMethod;
          qr_image_url: string;
          is_active: boolean;
          created_at: string;
        };
        Insert: {
          qr_id?: number;
          label: string;
          payment_method: PaymentMethod;
          qr_image_url: string;
          is_active?: boolean;
          created_at?: string;
        };
        Update: {
          qr_id?: number;
          label?: string;
          payment_method?: PaymentMethod;
          qr_image_url?: string;
          is_active?: boolean;
          created_at?: string;
        };
        Relationships: [];
      };
      orders: {
        Row: {
          order_id: number;
          order_number: string;
          customer_id: number;
          order_status: OrderStatus;
          discount_amount: number;
          total_amount: number;
          payment_due_at: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          order_id?: number;
          order_number: string;
          customer_id: number;
          order_status?: OrderStatus;
          discount_amount?: number;
          total_amount?: number;
          payment_due_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          order_id?: number;
          order_number?: string;
          customer_id?: number;
          order_status?: OrderStatus;
          discount_amount?: number;
          total_amount?: number;
          payment_due_at?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'orders_customer_id_fkey';
            columns: ['customer_id'];
            isOneToOne: false;
            referencedRelation: 'customers';
            referencedColumns: ['customer_id'];
          },
        ];
      };
      order_items: {
        Row: {
          order_item_id: number;
          order_id: number;
          material_id: number;
          front_design_id: number;
          back_design_id: number | null;
          quantity: number;
          unit_price: number;
          back_design_fee: number;
          subtotal: number;
        };
        Insert: {
          order_item_id?: number;
          order_id: number;
          material_id: number;
          front_design_id: number;
          back_design_id?: number | null;
          quantity?: number;
          unit_price?: number;
          back_design_fee?: number;
        };
        Update: {
          order_item_id?: number;
          order_id?: number;
          material_id?: number;
          front_design_id?: number;
          back_design_id?: number | null;
          quantity?: number;
          unit_price?: number;
          back_design_fee?: number;
        };
        Relationships: [
          {
            foreignKeyName: 'order_items_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['order_id'];
          },
          {
            foreignKeyName: 'order_items_material_id_fkey';
            columns: ['material_id'];
            isOneToOne: false;
            referencedRelation: 'materials';
            referencedColumns: ['material_id'];
          },
          {
            foreignKeyName: 'order_items_front_design_id_fkey';
            columns: ['front_design_id'];
            isOneToOne: false;
            referencedRelation: 'designs';
            referencedColumns: ['design_id'];
          },
          {
            foreignKeyName: 'order_items_back_design_id_fkey';
            columns: ['back_design_id'];
            isOneToOne: false;
            referencedRelation: 'designs';
            referencedColumns: ['design_id'];
          },
        ];
      };
      payments: {
        Row: {
          payment_id: number;
          order_id: number;
          payment_method: PaymentMethod;
          amount_paid: number;
          reference_number: string;
          receipt_image_url: string | null;
          payment_status: PaymentStatus;
          paid_at: string | null;
        };
        Insert: {
          payment_id?: number;
          order_id: number;
          payment_method?: PaymentMethod;
          amount_paid: number;
          reference_number: string;
          receipt_image_url?: string | null;
          payment_status?: PaymentStatus;
          paid_at?: string | null;
        };
        Update: {
          payment_id?: number;
          order_id?: number;
          payment_method?: PaymentMethod;
          amount_paid?: number;
          reference_number?: string;
          receipt_image_url?: string | null;
          payment_status?: PaymentStatus;
          paid_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'payments_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: false;
            referencedRelation: 'orders';
            referencedColumns: ['order_id'];
          },
        ];
      };
      shipments: {
        Row: {
          shipment_id: number;
          order_id: number;
          recipient_name: string;
          recipient_phone: string;
          shipping_address: string;
          map_pin_or_notes: string | null;
          courier: CourierType;
          tracking_code: string | null;
          tracking_url: string | null;
          shipping_fee: number;
          shipped_at: string | null;
        };
        Insert: {
          shipment_id?: number;
          order_id: number;
          recipient_name: string;
          recipient_phone: string;
          shipping_address: string;
          map_pin_or_notes?: string | null;
          courier: CourierType;
          tracking_code?: string | null;
          tracking_url?: string | null;
          shipping_fee?: number;
          shipped_at?: string | null;
        };
        Update: {
          shipment_id?: number;
          order_id?: number;
          recipient_name?: string;
          recipient_phone?: string;
          shipping_address?: string;
          map_pin_or_notes?: string | null;
          courier?: CourierType;
          tracking_code?: string | null;
          tracking_url?: string | null;
          shipping_fee?: number;
          shipped_at?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'shipments_order_id_fkey';
            columns: ['order_id'];
            isOneToOne: true;
            referencedRelation: 'orders';
            referencedColumns: ['order_id'];
          },
        ];
      };
      contact_inquiries: {
        Row: {
          inquiry_id: number;
          name: string;
          email: string;
          subject: string;
          message: string;
          status: InquiryStatus;
          created_at: string;
        };
        Insert: {
          inquiry_id?: number;
          name: string;
          email: string;
          subject: string;
          message: string;
          status?: InquiryStatus;
          created_at?: string;
        };
        Update: {
          inquiry_id?: number;
          name?: string;
          email?: string;
          subject?: string;
          message?: string;
          status?: InquiryStatus;
          created_at?: string;
        };
        Relationships: [];
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      checkout_cart: {
        Args: {
          p_recipient_name: string;
          p_recipient_phone: string;
          p_shipping_address: string;
          p_courier: CourierType;
          p_map_pin_or_notes?: string | null;
        };
        Returns: {
          order_id: number;
          order_number: string;
          total_amount: number;
        }[];
      };
      cancel_order: {
        Args: {
          p_order_id: number;
        };
        Returns: {
          order_id: number;
          order_status: string;
        }[];
      };
      is_admin: {
        Args: Record<PropertyKey, never>;
        Returns: boolean;
      };
      current_customer_id: {
        Args: Record<PropertyKey, never>;
        Returns: number | null;
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
}
