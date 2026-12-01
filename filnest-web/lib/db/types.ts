/* Database types, matching supabase/migrations. With the Supabase CLI installed you can
   regenerate them: `npx supabase gen types typescript --local > lib/db/types.ts`.
   Keep the row aliases at the bottom if you do. */

export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type PropertyStatus = "draft" | "coming-soon" | "for-sale" | "sold";
export type PropertyTypeEnum = "House & Lot" | "Lot" | "Condominium";
export type PhotoKind = "gallery" | "as-is";
export type LeadKind = "viewing" | "enquiry" | "contact";
export type LeadStatus = "new" | "contacted" | "viewing-booked" | "offer" | "closed" | "spam";
export type EmailStatus = "pending" | "sent" | "failed" | "skipped";

type PropertyRowT = {
  id: string;
  slug: string;
  status: PropertyStatus;
  featured: boolean;
  position: number;
  type: PropertyTypeEnum;
  title: string;
  short_title: string;
  headline: string;
  headline_em: string;
  address: string;
  area: string;
  city: string;
  crumbs: string[];
  price: number | null;
  pitch: string[];
  accepts_loi: boolean;
  reservation_fee: number | null;
  payment: string;
  negotiation: string;
  title_status: string;
  turnover: string;
  lot_area: number | null;
  orientation: string;
  floor_area: number | null;
  bedrooms: number | null;
  bathrooms: number | null;
  homes_count: number;
  homes: string;
  utilities: string;
  parking: number;
  pool: boolean;
  viewing_notice: string;
  summary: string;
  lede: string;
  description: string;
  note: string;
  features: string[];
  highlights: string[];
  location_highlights: string[];
  stats: Json;
  nearby: Json;
  map_query: string;
  concept_gallery: boolean;
  cover_photo_id: string | null;
  mosaic: string[];
  compare: string[];
  fact_sheet: string[];
  placeholder_image: string;
  seo_title: string;
  seo_description: string;
  og_title: string;
  og_description: string;
  og_image: string;
  sold_at: string | null;
  created_at: string;
  updated_at: string;
};

type RoomRowT = {
  id: string;
  property_id: string;
  slug: string;
  label: string;
  position: number;
  cover_photo_id: string | null;
  created_at: string;
};

type PhotoRowT = {
  id: string;
  property_id: string;
  room_id: string;
  kind: PhotoKind;
  storage_path: string;
  width: number | null;
  height: number | null;
  alt: string;
  caption: string;
  position: number;
  created_at: string;
};

type LeadRowT = {
  id: string;
  kind: LeadKind;
  status: LeadStatus;
  property_id: string | null;
  property_label: string;
  name: string;
  phone: string;
  email: string | null;
  buyer_type: string | null;
  preferred_date: string | null;
  preferred_time: string | null;
  message: string | null;
  page_url: string | null;
  notes: string;
  ip_hash: string | null;
  user_agent: string | null;
  email_status: EmailStatus;
  consented_at: string;
  created_at: string;
  updated_at: string;
};

/** Insert shape: required columns stay required, columns with a default become optional. */
type InsertOf<Row, Required extends keyof Row> = Pick<Row, Required> & Partial<Omit<Row, Required>>;

export type Database = {
  public: {
    Tables: {
      properties: {
        Row: PropertyRowT;
        Insert: InsertOf<PropertyRowT, "slug" | "short_title">;
        Update: Partial<PropertyRowT>;
        Relationships: [];
      };
      rooms: {
        Row: RoomRowT;
        Insert: InsertOf<RoomRowT, "property_id" | "slug" | "label">;
        Update: Partial<RoomRowT>;
        Relationships: [];
      };
      photos: {
        Row: PhotoRowT;
        Insert: InsertOf<PhotoRowT, "property_id" | "room_id" | "storage_path">;
        Update: Partial<PhotoRowT>;
        Relationships: [];
      };
      leads: {
        Row: LeadRowT;
        Insert: InsertOf<LeadRowT, "kind" | "name" | "phone">;
        Update: Partial<LeadRowT>;
        Relationships: [];
      };
    };
    Views: { [_ in never]: never };
    Functions: { is_admin: { Args: Record<string, never>; Returns: boolean } };
    Enums: {
      property_status: PropertyStatus;
      property_type: PropertyTypeEnum;
      photo_kind: PhotoKind;
      lead_kind: LeadKind;
      lead_status: LeadStatus;
    };
    CompositeTypes: { [_ in never]: never };
  };
};

export type PropertyRow = PropertyRowT;
export type RoomRow = RoomRowT;
export type PhotoRow = PhotoRowT;
export type LeadRow = LeadRowT;
export type PropertyUpdate = Database["public"]["Tables"]["properties"]["Update"];
export type LeadUpdate = Database["public"]["Tables"]["leads"]["Update"];
