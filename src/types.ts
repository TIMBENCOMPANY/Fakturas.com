export interface InvoiceItem {
  description: string;
  quantity: number;
  unitPrice: number;
  taxRate?: number; // percentage (e.g., 20)
}

export interface Invoice {
  id: string; // Internal state ID
  clientName: string;
  clientEmail: string;
  clientAddress?: string;
  clientCountry?: string;
  invoiceNumber: string;
  issueDate: string;
  dueDate: string;
  currency: string;
  vatRate: number; // percentage (e.g., 20)
  discountRate: number; // percentage (e.g., 5)
  items: InvoiceItem[];
  notes?: string;
  paymentNotes?: string;
  termsConditions?: string;
  status: 'paid' | 'pending' | 'draft' | 'overdue';
  template?: "Modern" | "Executive" | "Minimal"; // Factorized templates: Modern (Stripes/QuickBooks), Executive (Dark Navy/Gold), Minimal (Swiss Minimalist)
}

export interface MetricCardValue {
  label: string;
  value: string;
  change: string;
  trend: 'up' | 'down' | 'neutral';
}

export interface FeatureCard {
  id: string;
  title: string;
  description: string;
  iconName: string;
}

export interface Testimonial {
  name: string;
  role: string;
  company: string;
  avatarUrl: string;
  quote: string;
}
