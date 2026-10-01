export type Profile = {
  id: string;
  business_name: string;
  created_at: string;
};

export type Product = {
  id: string;
  user_id: string;
  name: string;
  sku: string | null;
  category: string | null;
  unit: string;
  cost_price: number;
  sell_price: number;
  stock_qty: number;
  low_stock_threshold: number;
  created_at: string;
};

export type StockMovement = {
  id: string;
  user_id: string;
  product_id: string;
  change_qty: number;
  reason: string;
  ref_invoice_id: string | null;
  created_at: string;
  product?: { name: string };
};

export type Customer = {
  id: string;
  user_id: string;
  name: string;
  phone: string | null;
  email: string | null;
  notes: string | null;
  created_at: string;
};

export type InvoiceStatus = "unpaid" | "paid" | "void";

export type Invoice = {
  id: string;
  user_id: string;
  number: string;
  customer_id: string | null;
  status: InvoiceStatus;
  subtotal: number;
  discount: number;
  tax_percent: number;
  tax_amount: number;
  total: number;
  issued_at: string;
  created_at: string;
  customer?: { id: string; name: string; phone: string | null } | null;
  items?: InvoiceItem[];
};

export type InvoiceItem = {
  id: string;
  user_id: string;
  invoice_id: string;
  product_id: string | null;
  product_name: string;
  qty: number;
  unit_price: number;
  line_total: number;
};
