import React, { useState, useEffect } from "react";
import { 
  Users, FileText, CreditCard, LayoutTemplate, HelpCircle, 
  Plus, Search, Download, Sparkles, Trash2, CheckCircle, Clock, 
  Settings, LogOut, ChevronDown, Check, Globe, Copy, Pencil
} from "lucide-react";
import { FakturasLogo } from "./FakturasLogo";
import { Invoice, InvoiceItem } from "../types";
import TemplatesSection from "./TemplatesSection";
import { supabase } from "../lib/supabase";
import { jsPDF } from "jspdf";

export interface InvoiceTotals {
  subtotal: number;
  taxAmount: number;
  total: number;
}

export function calculateInvoiceTotals(inv: Invoice): InvoiceTotals {
  let subtotal = 0;
  let taxAmount = 0;
  if (inv.items && inv.items.length > 0) {
    inv.items.forEach(item => {
      const qty = item.quantity ?? 1;
      const price = item.unitPrice ?? 0;
      const taxRate = item.taxRate ?? 0;
      const lineSub = qty * price;
      subtotal += lineSub;
      taxAmount += lineSub * (taxRate / 100);
    });
  } else {
    // Legacy support
    const legacyPrice = (inv as any).amount ?? 0;
    subtotal = legacyPrice;
  }
  return {
    subtotal,
    taxAmount,
    total: subtotal + taxAmount
  };
}

export function getCurrencySymbol(curr?: string): string {
  switch (curr) {
    case "EUR": return "€";
    case "GBP": return "£";
    case "JPY": return "¥";
    case "USD":
    default: return "$";
  }
}


interface Client {
  id: string;
  name: string;
  email: string;
  location: string;
  currency: string;
  createdAt: string;
}

interface Payment {
  id: string;
  invoiceId: string;
  clientName: string;
  amount: number;
  currency: string;
  method: string;
  date: string;
  status: "settled" | "escrow" | "releasing";
}

interface DashboardViewProps {
  user: any;
  onLogout: () => void;
  isDarkMode: boolean;
}

export default function DashboardView({ user, onLogout, isDarkMode }: DashboardViewProps) {
  // Sidebar items: Dashboard, Invoices, Clients, Payments, Templates, Settings, Logout
  const [activeTab, setActiveTab] = useState<"overview" | "invoices" | "clients" | "payments" | "templates" | "settings">("overview");

  // State arrays for user-managed actual items
  const [clients, setClients] = useState<Client[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);

  // Search & Filters
  const [clientSearch, setClientSearch] = useState("");
  const [invoiceSearch, setInvoiceSearch] = useState("");
  const [invoiceFilterStatus, setInvoiceFilterStatus] = useState<string>("all");

  // Modals state
  const [showAddClient, setShowAddClient] = useState(false);
  const [showAddInvoice, setShowAddInvoice] = useState(false);
  const [editingInvoiceId, setEditingInvoiceId] = useState<string | null>(null);

  // Client form states
  const [clientName, setClientName] = useState("");
  const [clientEmail, setClientEmail] = useState("");
  const [clientLocation, setClientLocation] = useState("");
  const [clientCurrency, setClientCurrency] = useState("USD");

  // Enhanced invoice form states
  const [invClientName, setInvClientName] = useState("");
  const [invClientEmail, setInvClientEmail] = useState("");
  const [invClientAddress, setInvClientAddress] = useState("");
  const [invClientCountry, setInvClientCountry] = useState("");
  const [invNum, setInvNum] = useState("");
  const [invStatus, setInvStatus] = useState<"paid" | "pending" | "overdue" | "draft">("pending");
  const [invCurrency, setInvCurrency] = useState("USD");
  const [invIssueDate, setInvIssueDate] = useState("");
  const [invDueDate, setInvDueDate] = useState("");
  const [invTemplate, setInvTemplate] = useState("Modern");
  const [invItems, setInvItems] = useState<InvoiceItem[]>([
    { description: "", quantity: 1, unitPrice: 0, taxRate: 0 }
  ]);
  const [invPaymentNotes, setInvPaymentNotes] = useState("Bank Transfer:\nFakturas Corp AG DB\nIBAN: DE89 3704 0044 0532 1234 00\nBIC: DEUTDEDBXXX\nReference: [Invoice ID]");
  const [invTerms, setInvTerms] = useState("Payment is due within 14 days of invoice issue. Late balances incur 1.5% weekly lateness fee.");

  const userName = user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Administrator";
  const userInitials = userName.substring(0, 2).toUpperCase();

  // Populate actual storage-backed data with zero default placeholders and live Supabase fetch
  useEffect(() => {
    const storedClients = localStorage.getItem(`fakturas_clients_${user?.id}`);
    const storedInvoices = localStorage.getItem(`fakturas_invoices_${user?.id}`);
    const storedPayments = localStorage.getItem(`fakturas_payments_${user?.id}`);

    if (storedClients) {
      setClients(JSON.parse(storedClients));
    } else {
      setClients([]);
    }

    if (storedInvoices) {
      setInvoices(JSON.parse(storedInvoices));
    } else {
      setInvoices([]);
    }

    if (storedPayments) {
      setPayments(JSON.parse(storedPayments));
    } else {
      setPayments([]);
    }

    const loadSupabaseData = async () => {
      if (!user) return;
      try {
        console.log("Syncing database queries securely with live Supabase project client...");
        
        // Load Invoices
        const { data: dbInvoices, error: invErr } = await supabase
          .from("invoices")
          .select("*")
          .order("created_at", { ascending: false });
        
        if (!invErr && dbInvoices && dbInvoices.length > 0) {
          const mappedInvoices: Invoice[] = dbInvoices.map((inv: any) => ({
            id: inv.id,
            clientName: inv.client_name || inv.clientName || "",
            clientEmail: inv.client_email || inv.clientEmail || "",
            clientAddress: inv.client_address || inv.clientAddress || "",
            clientCountry: inv.client_country || inv.clientCountry || "",
            invoiceNumber: inv.invoice_number || inv.invoiceNumber || "",
            issueDate: inv.issue_date || inv.issueDate || "",
            dueDate: inv.due_date || inv.dueDate || "",
            currency: inv.currency || "USD",
            vatRate: inv.vat_rate || inv.vatRate || 0,
            discountRate: inv.discount_rate || inv.discountRate || 0,
            items: Array.isArray(inv.items) ? inv.items : [{ description: inv.notes || "Invoicing Line Service", quantity: 1, unitPrice: inv.amount || 0, taxRate: 0 }],
            paymentNotes: inv.payment_notes || inv.paymentNotes || "",
            termsConditions: inv.terms_conditions || inv.termsConditions || "",
            status: inv.status || "pending",
            template: inv.template || "Modern"
          }));
          setInvoices(mappedInvoices);
          localStorage.setItem(`fakturas_invoices_${user.id}`, JSON.stringify(mappedInvoices));
        }

        // Load Clients
        const { data: dbClients, error: cliErr } = await supabase
          .from("clients")
          .select("*")
          .order("created_at", { ascending: false });
        
        if (!cliErr && dbClients && dbClients.length > 0) {
          const mappedClients = dbClients.map((cli: any) => ({
            id: cli.id,
            name: cli.name,
            email: cli.email,
            location: cli.location,
            currency: cli.currency || "USD",
            createdAt: cli.created_at || cli.createdAt || ""
          }));
          setClients(mappedClients);
          localStorage.setItem(`fakturas_clients_${user.id}`, JSON.stringify(mappedClients));
        }
      } catch (err) {
        console.warn("Real database access notice (relying on ultra-resilient localStorage fallback):", err);
      }
    };

    loadSupabaseData();
  }, [user]);

  // General persistence sync helper
  const syncStorage = (key: string, data: any) => {
    localStorage.setItem(`${key}_${user?.id}`, JSON.stringify(data));
  };

  // Client addition handler
  const handleAddClientSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!clientName.trim() || !clientEmail.trim()) return;

    const newClient: Client = {
      id: `c-${Date.now()}`,
      name: clientName,
      email: clientEmail,
      location: clientLocation || "International Office",
      currency: clientCurrency,
      createdAt: new Date().toISOString().split("T")[0],
    };

    const updated = [newClient, ...clients];
    setClients(updated);
    syncStorage("fakturas_clients", updated);

    // Save client to Supabase
    try {
      await supabase.from("clients").insert([{
        id: newClient.id,
        user_id: user?.id,
        name: newClient.name,
        email: newClient.email,
        location: newClient.location,
        currency: newClient.currency,
        created_at: new Date().toISOString()
      }]);
    } catch (dbErr) {
      console.warn("Supabase client insertion backup warning:", dbErr);
    }

    // Reset Form
    setClientName("");
    setClientEmail("");
    setClientLocation("");
    setClientCurrency("USD");
    setShowAddClient(false);
  };

  // Upgraded professional state handlers
  const openInvoiceForm = () => {
    const dateToday = new Date().toISOString().split("T")[0];
    const dateDue = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0];
    const generatedNum = `FAK-${new Date().getFullYear()}-${Math.floor(Math.random() * 800) + 100}`;
    
    setEditingInvoiceId(null);
    setInvNum(generatedNum);
    setInvClientName("");
    setInvClientEmail("");
    setInvClientAddress("");
    setInvClientCountry("");
    setInvIssueDate(dateToday);
    setInvDueDate(dateDue);
    setInvTemplate("Modern");
    setInvItems([{ description: "", quantity: 1, unitPrice: 0, taxRate: 0 }]);
    setInvCurrency("USD");
    setInvStatus("pending");
    setInvPaymentNotes("Bank Transfer:\nFakturas Corp AG DB\nIBAN: DE89 3704 0044 0532 1234 00\nBIC: DEUTDEDBXXX\nReference: " + generatedNum);
    setInvTerms("Payment is due within 14 days of invoice issue. Late balances incur 1.5% weekly lateness fee.");
    setShowAddInvoice(true);
  };

  const startEditingInvoice = (inv: Invoice) => {
    setEditingInvoiceId(inv.id);
    setInvClientName(inv.clientName);
    setInvClientEmail(inv.clientEmail || "");
    setInvClientAddress(inv.clientAddress || "");
    setInvClientCountry(inv.clientCountry || "");
    setInvNum(inv.invoiceNumber);
    setInvStatus(inv.status);
    setInvCurrency(inv.currency);
    setInvIssueDate(inv.issueDate);
    setInvDueDate(inv.dueDate);
    setInvTemplate((inv.template === "Modern" || inv.template === "Executive" || inv.template === "Minimal") ? inv.template : "Modern");
    setInvItems(inv.items && inv.items.length > 0 ? inv.items.map(item => ({ ...item })) : [{ description: "", quantity: 1, unitPrice: 0, taxRate: 0 }]);
    setInvPaymentNotes(inv.paymentNotes || "");
    setInvTerms(inv.termsConditions || "");
    setShowAddInvoice(true);
  };

  const handleClientSelectionChange = (name: string) => {
    setInvClientName(name);
    const matched = clients.find(c => c.name === name);
    if (matched) {
      setInvClientEmail(matched.email);
      setInvClientAddress(matched.location);
      setInvCurrency(matched.currency || "USD");
    }
  };

  const handleAddLineItemRow = () => {
    setInvItems([...invItems, { description: "", quantity: 1, unitPrice: 0, taxRate: 0 }]);
  };

  const handleRemoveLineItemRow = (idx: number) => {
    if (invItems.length <= 1) return;
    setInvItems(invItems.filter((_, i) => i !== idx));
  };

  const handleLineItemFieldChange = (idx: number, field: keyof InvoiceItem, value: any) => {
    const nextItems = [...invItems];
    nextItems[idx] = {
      ...nextItems[idx],
      [field]: value
    };
    setInvItems(nextItems);
  };

  // Master controller to save invoice in Supabase and cache locally
  const saveInvoiceToStore = async (status: 'paid' | 'pending' | 'draft' | 'overdue', triggerPDF: boolean) => {
    if (!invClientName.trim()) {
      alert("Please specify a registered customer or insert manual company name.");
      return;
    }

    const compiledItems = invItems.map(item => ({
      description: item.description || "Invoicing Line Svc",
      quantity: Number(item.quantity) || 1,
      unitPrice: Number(item.unitPrice) || 0,
      taxRate: Number(item.taxRate) || 0
    }));

    const checkId = editingInvoiceId || `inv-${Date.now()}`;
    const isEditing = !!editingInvoiceId;

    const newInvoice: Invoice = {
      id: checkId,
      clientName: invClientName,
      clientEmail: invClientEmail || `${invClientName.toLowerCase().replace(/[^a-z0-9]/g, "") || "partner"}@finance.com`,
      clientAddress: invClientAddress || "International Billing Office",
      clientCountry: invClientCountry || "International Hub",
      invoiceNumber: invNum || `FAK-${new Date().getFullYear()}-${Math.floor(Math.random() * 800) + 100}`,
      issueDate: invIssueDate || new Date().toISOString().split("T")[0],
      dueDate: invDueDate || new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
      currency: invCurrency,
      vatRate: 0,
      discountRate: 0,
      items: compiledItems,
      paymentNotes: invPaymentNotes,
      termsConditions: invTerms,
      status: status,
      template: invTemplate as "Modern" | "Executive" | "Minimal"
    };

    // Calculate totals on the fly
    const totals = calculateInvoiceTotals(newInvoice);

    // Save to local hooks state first
    let updatedInvoices: Invoice[];
    if (isEditing) {
      updatedInvoices = invoices.map(inv => inv.id === checkId ? newInvoice : inv);
    } else {
      updatedInvoices = [newInvoice, ...invoices];
    }
    setInvoices(updatedInvoices);
    syncStorage("fakturas_invoices", updatedInvoices);

    // Handle instant payment creation if marked as Paid
    if (status === "paid") {
      const alreadyPaid = payments.some(p => p.invoiceId === newInvoice.invoiceNumber);
      if (!alreadyPaid) {
        const newPay: Payment = {
          id: `p-${Date.now()}`,
          invoiceId: newInvoice.invoiceNumber,
          clientName: newInvoice.clientName,
          amount: totals.total,
          currency: newInvoice.currency,
          method: "Settled Balance Credit",
          date: newInvoice.issueDate,
          status: "settled"
        };
        const updatedPays = [newPay, ...payments];
        setPayments(updatedPays);
        syncStorage("fakturas_payments", updatedPays);

        // Async write to Supabase payments table
        try {
          await supabase.from("payments").insert([{
            id: newPay.id,
            user_id: user?.id,
            invoice_id: newPay.invoiceId,
            client_name: newPay.clientName,
            amount: newPay.amount,
            currency: newPay.currency,
            method: newPay.method,
            date: newPay.date,
            status: newPay.status,
            created_at: new Date().toISOString()
          }]);
        } catch (payDbErr) {
          console.warn("Backing up payments sync state dynamically:", payDbErr);
        }
      }
    }

    // Direct insert to real Supabase
    try {
      if (isEditing) {
        const { error } = await supabase.from("invoices").update({
          client_name: newInvoice.clientName,
          client_email: newInvoice.clientEmail,
          client_address: newInvoice.clientAddress,
          client_country: newInvoice.clientCountry,
          invoice_number: newInvoice.invoiceNumber,
          issue_date: newInvoice.issueDate,
          due_date: newInvoice.dueDate,
          currency: newInvoice.currency,
          items: newInvoice.items,
          payment_notes: newInvoice.paymentNotes,
          terms_conditions: newInvoice.termsConditions,
          status: newInvoice.status,
          template: newInvoice.template || "Modern"
        }).eq("id", checkId);

        if (error) {
          console.warn("Supabase real database update alert (cached locally):", error.message);
        } else {
          console.log("Real Supabase invoice update accomplished successfully.");
        }
      } else {
        const { error } = await supabase.from("invoices").insert([{
          id: newInvoice.id,
          user_id: user?.id,
          client_name: newInvoice.clientName,
          client_email: newInvoice.clientEmail,
          client_address: newInvoice.clientAddress,
          client_country: newInvoice.clientCountry,
          invoice_number: newInvoice.invoiceNumber,
          issue_date: newInvoice.issueDate,
          due_date: newInvoice.dueDate,
          currency: newInvoice.currency,
          items: newInvoice.items,
          payment_notes: newInvoice.paymentNotes,
          terms_conditions: newInvoice.termsConditions,
          status: newInvoice.status,
          template: newInvoice.template || "Modern",
          created_at: new Date().toISOString()
        }]);
        if (error) {
          console.warn("Supabase real database insert alert (cached locally):", error.message);
        } else {
          console.log("Real Supabase invoice persistence accomplished successfully.");
        }
      }
    } catch (err) {
      console.warn("Live database persistence offline (running full-featured in-memory cached session):", err);
    }

    if (triggerPDF) {
      // Draw and download premium vector PDF
      downloadPDFInvoice(newInvoice);
      alert(isEditing ? `Invoice updated successfully! Invoice ${newInvoice.invoiceNumber} has been re-compiled and downloaded.` : `Invoice created successfully! Invoice ${newInvoice.invoiceNumber} has been compiled and downloaded.`);
    } else {
      alert(isEditing ? `Success! Invoice ${newInvoice.invoiceNumber} has been updated.` : `Success! Invoice ${newInvoice.invoiceNumber} has been logged as [${status.toUpperCase()}].`);
    }

    setEditingInvoiceId(null);
    setShowAddInvoice(false);
  };

  const downloadPDFInvoice = (inv: Invoice) => {
    try {
      const doc = new jsPDF({
        orientation: "portrait",
        unit: "mm",
        format: "a4"
      });

      const totals = calculateInvoiceTotals(inv);
      const symbol = getCurrencySymbol(inv.currency);
      const style = inv.template || "Modern";

      // Palette definition constants
      const goldColor = { r: 245, g: 185, b: 66 };    // #F5B942 Premium Gold
      const darkNavy = { r: 10, g: 16, b: 32 };       // #0A1020 Deep Royal Navy
      const darkGray = { r: 30, g: 41, b: 59 };       // Slate-800
      const lightGray = { r: 248, g: 250, b: 252 };   // Slate-50
      const borderSlate = { r: 226, g: 232, b: 240 }; // Slate-200
      const mutedText = { r: 100, g: 116, b: 139 };   // Slate-500

      // Premium visual layout helpers for background watermarks & footer Redesign
      const preparePdfPageForStyle = (pdf: any, activeStyle: string) => {
        if (activeStyle === "Agency") {
          pdf.setFillColor(15, 20, 30);
          pdf.rect(0, 0, 210, 297, "F");
        } else if (activeStyle === "Executive") {
          pdf.setFillColor(0, 0, 0);
          pdf.rect(0, 0, 210, 297, "F");
          pdf.setDrawColor(245, 185, 66);
          pdf.setLineWidth(0.65);
          pdf.rect(5, 5, 200, 287, "S");
          pdf.rect(7, 7, 196, 283, "S");
        } else if (activeStyle === "Freelancer") {
          pdf.setFillColor(16, 185, 129);
          pdf.rect(0, 0, 8, 297, "F");
        }
      };

      const drawBackgroundWatermark = (pdf: any, activeStyle: string) => {
        const prevFont = pdf.getFont()?.name || "Helvetica";
        const prevType = pdf.getFont()?.style || "normal";
        const prevSize = pdf.getFontSize() || 10;
        
        let logoColor = [250, 249, 247]; // Extremely faint watermark (2% opacity)
        let ringColor = [247, 245, 242];
        
        if (activeStyle === "Agency") {
          logoColor = [17, 23, 35];
          ringColor = [20, 26, 39];
        } else if (activeStyle === "Executive") {
          logoColor = [8, 8, 8];
          ringColor = [13, 13, 13];
        }

        // Concentric geometric alignment rings
        pdf.setFillColor(logoColor[0], logoColor[1], logoColor[2]);
        pdf.setDrawColor(ringColor[0], ringColor[1], ringColor[2]);
        pdf.setLineWidth(0.4);
        pdf.circle(105, 145, 18, "S");
        pdf.circle(105, 145, 15, "S");

        // F emblem shape
        pdf.triangle(105, 137, 101, 142, 105, 147, "S");
        pdf.triangle(105, 137, 109, 142, 105, 147, "S");

        pdf.setFont("Helvetica", "bold");
        pdf.setFontSize(6.5);
        pdf.setTextColor(ringColor[0], ringColor[1], ringColor[2]);
        pdf.text("VERIFIED BY FAKTURAS", 105, 152, { align: "center" });

        pdf.setFont(prevFont, prevType);
        pdf.setFontSize(prevSize);
      };

      const drawFakturasHeader = (pdf: any, invoice: Invoice, activeStyle: string) => {
        const isDark = activeStyle === "Agency" || activeStyle === "Executive";
        
        // 1. Decorative top headers
        if (activeStyle === "Modern") {
          pdf.setFillColor(245, 185, 66); // Golden edge
          pdf.rect(0, 0, 210, 4.5, "F");
          pdf.setFillColor(10, 16, 32); // Dark Navy block background
          pdf.rect(0, 4.5, 210, 38.5, "F");
        } else if (activeStyle === "Corporate") {
          pdf.setFillColor(30, 58, 138); // Royal blue accent line at top
          pdf.rect(0, 0, 210, 3.5, "F");
          pdf.setFillColor(245, 185, 66); // Gold separator trace
          pdf.rect(0, 3.5, 210, 1, "F");
        } else if (activeStyle === "Freelancer") {
          pdf.setFillColor(16, 185, 129); // Emerald ribbon top
          pdf.rect(0, 0, 210, 4.5, "F");
        } else if (activeStyle === "Minimal") {
          pdf.setFillColor(0, 0, 0); // Apple minimalist black line at top
          pdf.rect(0, 0, 210, 2.5, "F");
        } else if (activeStyle === "Agency") {
          pdf.setFillColor(25, 30, 45); // Dark slate block
          pdf.rect(0, 0, 210, 44, "F");
        }

        // 2. Left side logo block (uniform coordinates for premium structure)
        const logoX = 14;
        const logoY = activeStyle === "Agency" ? 16 : 12;

        pdf.setFillColor(245, 185, 66); // Beautiful gold visual emblem
        pdf.triangle(logoX + 4.5, logoY, logoX, logoY + 4.5, logoX + 4.5, logoY + 9, "F");
        pdf.triangle(logoX + 4.5, logoY, logoX + 9, logoY + 4.5, logoX + 4.5, logoY + 9, "F");

        if (isDark) {
          pdf.setFillColor(activeStyle === "Agency" ? 25 : 0, activeStyle === "Agency" ? 30 : 0, activeStyle === "Agency" ? 45 : 0);
        } else {
          pdf.setFillColor(255, 255, 255);
        }
        pdf.circle(logoX + 4.5, logoY + 4.5, 1.25, "F");

        pdf.setFont("Helvetica", "bold");
        pdf.setFontSize(14.5);
        if (isDark) {
          pdf.setTextColor(255, 255, 255);
        } else {
          pdf.setTextColor(10, 16, 32);
        }
        pdf.text("FAKTURAS", logoX + 12.5, logoY + 4.2);

        pdf.setFont("Helvetica", "normal");
        pdf.setFontSize(7.5);
        if (isDark) {
          pdf.setTextColor(180, 180, 200);
        } else {
          pdf.setTextColor(100, 116, 139);
        }
        pdf.text("Smart Invoicing Platform", logoX + 12.5, logoY + 8.2);

        // 3. Right side billing metadata & status badge
        const metaX = 142;
        const metaY = activeStyle === "Agency" ? 14 : 11;

        pdf.setFont("Helvetica", "bold");
        pdf.setFontSize(9);
        if (isDark) {
          pdf.setTextColor(255, 255, 255);
        } else {
          pdf.setTextColor(20, 24, 33);
        }
        pdf.text(`INVOICE: ${invoice.invoiceNumber}`, metaX, metaY);

        pdf.setFont("Helvetica", "normal");
        pdf.setFontSize(7.5);
        if (isDark) {
          pdf.setTextColor(180, 180, 200);
        } else {
          pdf.setTextColor(100, 116, 139);
        }
        pdf.text(`ISSUE DATE: ${invoice.issueDate}`, metaX, metaY + 4.5);
        pdf.text(`DUE DATE: ${invoice.dueDate}`, metaX, metaY + 9);

        // Status Badge Pill
        const status = (invoice.status || "pending").toUpperCase();
        let badgeBg = [240, 253, 250]; // Teal for PAID
        let badgeText = [13, 148, 136];
        
        if (status === "PENDING" || status === "UNPAID" || status === "DRAFT") {
          badgeBg = [254, 243, 199]; // Amber
          badgeText = [217, 119, 6];
        } else if (status === "OVERDUE") {
          badgeBg = [254, 226, 226]; // Red
          badgeText = [220, 38, 38];
        }

        const pillX = metaX;
        const pillY = metaY + 11.5;
        const pillW = 22;
        const pillH = 4.2;

        pdf.setFillColor(badgeBg[0], badgeBg[1], badgeBg[2]);
        pdf.rect(pillX, pillY, pillW, pillH, "F");
        
        pdf.setFont("Helvetica", "bold");
        pdf.setFontSize(5.8);
        pdf.setTextColor(badgeText[0], badgeText[1], badgeText[2]);
        pdf.text(status, pillX + pillW / 2, pillY + 3, { align: "center" });

        // Thin decorative gold line separator below the header
        const separatorY = activeStyle === "Agency" ? 48 : 46;
        pdf.setDrawColor(245, 185, 66); // Golden separator line
        pdf.setLineWidth(0.35);
        pdf.line(14, separatorY, 196, separatorY);
      };

      const renderPremiumFooterAndNotes = (pdf: any, invoice: Invoice, totals: any, activeStyle: string, currentY: number) => {
        let activePageY = currentY;
        if (activePageY > 195) {
          pdf.addPage();
          preparePdfPageForStyle(pdf, activeStyle);
          activePageY = 20;
        }

        drawBackgroundWatermark(pdf, activeStyle);

        let brandColor = { r: 245, g: 185, b: 66 }; 
        let cardBg = [250, 251, 253];
        let cardBorder = [226, 232, 240];
        let primaryText = [10, 16, 32];      
        let secondaryText = [100, 116, 139]; 
        let separatorColor = { r: 245, g: 185, b: 66 };

        if (activeStyle === "Corporate") {
          brandColor = { r: 30, g: 58, b: 138 }; 
          cardBg = [248, 250, 252];
          cardBorder = [203, 213, 225];
          primaryText = [15, 23, 42];
          secondaryText = [71, 85, 105];
          separatorColor = { r: 30, g: 58, b: 138 };
        } else if (activeStyle === "Freelancer") {
          brandColor = { r: 16, g: 185, b: 129 }; 
          cardBg = [240, 253, 250];
          cardBorder = [167, 243, 208];
          primaryText = [6, 78, 59];
          secondaryText = [4, 120, 87];
          separatorColor = { r: 16, g: 185, b: 129 };
        } else if (activeStyle === "Agency") {
          brandColor = { r: 168, g: 85, b: 247 }; 
          cardBg = [25, 30, 45];
          cardBorder = [107, 33, 168];
          primaryText = [255, 255, 255];
          secondaryText = [148, 163, 184];
          separatorColor = { r: 168, g: 85, b: 247 };
        } else if (activeStyle === "Minimal") {
          brandColor = { r: 0, g: 0, b: 0 };
          cardBg = [255, 255, 255];
          cardBorder = [229, 229, 229];
          primaryText = [0, 0, 0];
          secondaryText = [82, 82, 82];
          separatorColor = { r: 115, g: 115, b: 115 };
        } else if (activeStyle === "Executive") {
          brandColor = { r: 245, g: 185, b: 66 }; 
          cardBg = [13, 14, 16];
          cardBorder = [180, 140, 69];
          primaryText = [245, 185, 66];
          secondaryText = [180, 180, 180];
          separatorColor = { r: 245, g: 185, b: 66 };
        }

        // 1. Notes & Terms card above the footer
        pdf.setFillColor(cardBg[0], cardBg[1], cardBg[2]);
        pdf.rect(14, 204, 182, 28, "F");
        pdf.setDrawColor(cardBorder[0], cardBorder[1], cardBorder[2]);
        pdf.setLineWidth(0.3);
        pdf.rect(14, 204, 182, 28, "S");

        pdf.setFont("Helvetica", "bold");
        pdf.setFontSize(8);
        pdf.setTextColor(primaryText[0], primaryText[1], primaryText[2]);
        pdf.text("TERMS & CONDITIONS // CUSTOMER BILLING COMPLIANCE", 18, 210);

        pdf.setFont("Helvetica", "normal");
        pdf.setFontSize(7.5);
        pdf.setTextColor(secondaryText[0], secondaryText[1], secondaryText[2]);
        pdf.text("• Payment is due strictly within 14 days. Unsettled invoices are subject to standard billing cycles.", 18, 215.5);
        pdf.text("• This secure invoice statement is generated and logged within the Fakturas smart invoicing platform.", 18, 220);
        pdf.text("• Billing parameters correspond directly to verified client registries. For inquiries, reach out to help Desk.", 18, 224.5);
        pdf.text("• Settlement routing can be executed quickly by dispatching wire remittance to IBAN specs detailed below.", 18, 229);

        // 2. Beautiful Brand line separator
        pdf.setDrawColor(separatorColor.r, separatorColor.g, separatorColor.b);
        pdf.setLineWidth(0.4);
        pdf.line(14, 238, 196, 238);

        // 3. Three-Column Premium Corporate Footer section
        const footerY = 244;

        // --- COLUMN 1: LEFT BRAND FOOTER ---
        pdf.setFillColor(brandColor.r, brandColor.g, brandColor.b);
        pdf.rect(14, footerY, 4, 4, "F");
        pdf.setFont("Helvetica", "bold");
        pdf.setFontSize(9);
        pdf.setTextColor(primaryText[0], primaryText[1], primaryText[2]);
        pdf.text("FAKTURAS", 20, footerY + 3.2);

        pdf.setFont("Helvetica", "normal");
        pdf.setFontSize(7.5);
        pdf.setTextColor(secondaryText[0], secondaryText[1], secondaryText[2]);
        pdf.text("Amsterdam, Netherlands", 14, footerY + 9.5);
        pdf.text("Email: support@fakturas.com", 14, footerY + 14);
        pdf.text("Web: www.fakturas.com", 14, footerY + 18.5);
        pdf.text("© 2026 Fakturas. All rights reserved.", 14, footerY + 27);

        // --- COLUMN 2: CENTER PAYMENT DETAILS ---
        pdf.setFont("Helvetica", "bold");
        pdf.setFontSize(8);
        pdf.setTextColor(primaryText[0], primaryText[1], primaryText[2]);
        pdf.text("PAYMENT DETAILS", 78, footerY + 3.2);

        pdf.setFont("Helvetica", "normal");
        pdf.setFontSize(7.5);
        pdf.setTextColor(secondaryText[0], secondaryText[1], secondaryText[2]);
        pdf.text("Treasury: Fakturas Clearing Bank", 78, footerY + 9.5);
        pdf.text("IBAN: NL89 FAKT 0400 1200 4821 98", 78, footerY + 14);
        pdf.text("BIC/SWIFT: FAKTNL2AXXX", 78, footerY + 18.5);
        pdf.text("VAT Registration: NL827364522B01", 78, footerY + 23);

        // --- COLUMN 3: RIGHT INVOICE VERIFICATION ---
        pdf.setFont("Helvetica", "bold");
        pdf.setFontSize(8);
        pdf.setTextColor(primaryText[0], primaryText[1], primaryText[2]);
        pdf.text("INVOICE VERIFICATION", 136, footerY + 3.2);

        let badgeBgCol = [240, 253, 250];
        let badgeTextCol = [5, 150, 105];
        if (activeStyle === "Corporate") {
          badgeBgCol = [239, 246, 255];
          badgeTextCol = [30, 58, 138];
        } else if (activeStyle === "Agency") {
          badgeBgCol = [88, 28, 135];
          badgeTextCol = [216, 180, 254];
        } else if (activeStyle === "Executive") {
          badgeBgCol = [25, 20, 10];
          badgeTextCol = [245, 185, 66];
        } else if (activeStyle === "Minimal") {
          badgeBgCol = [244, 244, 245];
          badgeTextCol = [63, 63, 70];
        }

        pdf.setFillColor(badgeBgCol[0], badgeBgCol[1], badgeBgCol[2]);
        pdf.rect(136, footerY + 6.5, 43, 4.5, "F");
        pdf.setFont("Helvetica", "bold");
        pdf.setFontSize(5.5);
        pdf.setTextColor(badgeTextCol[0], badgeTextCol[1], badgeTextCol[2]);
        pdf.text("[ VERIFIED SECURE BILLING DOC ]", 138, footerY + 9.7);

        const verificationId = "VERIFY-" + invoice.id.substring(4, 12).toUpperCase() + "-" + invoice.invoiceNumber.replace(/[^0-9]/g, "");
        pdf.setFont("Helvetica", "normal");
        pdf.setFontSize(7);
        pdf.setTextColor(secondaryText[0], secondaryText[1], secondaryText[2]);
        pdf.text("DocID: " + verificationId, 136, footerY + 15);
        
        pdf.text("Legal Notice:", 136, footerY + 19.5);
        pdf.setFont("Helvetica", "oblique");
        pdf.setFontSize(6.5);
        pdf.text("Secure digital invoice generated", 136, footerY + 23.5);
        pdf.text("and verified by Fakturas.", 136, footerY + 27);

        // Page Numbering
        pdf.setFont("Helvetica", "normal");
        pdf.setFontSize(7.5);
        pdf.setTextColor(secondaryText[0], secondaryText[1], secondaryText[2]);
        pdf.text("Page 1 of 1", 182, 276);
      };

      const drawCompactTotalsBox = (pdf: any, activeStyle: string, subtotal: number, taxAmount: number, total: number, currencySymbol: string, yPos: number) => {
        const boxX = 114;
        const boxY = yPos - 3;
        const boxW = 82;
        const boxH = 35;

        let calcBg = [248, 250, 252];
        let calcBorder = [226, 232, 240];
        let textPriColor = [15, 23, 42];
        let textMutedColor = [100, 116, 139];
        let goldAccentColor = { r: 245, g: 185, b: 66 };

        if (activeStyle === "Agency") {
          calcBg = [20, 25, 38];
          calcBorder = [40, 45, 65];
          textPriColor = [255, 255, 255];
          textMutedColor = [180, 180, 200];
        } else if (activeStyle === "Executive") {
          calcBg = [15, 15, 15];
          calcBorder = [180, 140, 69];
          textPriColor = [255, 255, 255];
          textMutedColor = [180, 180, 180];
        } else if (activeStyle === "Freelancer") {
          calcBg = [240, 253, 250];
          calcBorder = [167, 243, 208];
          textPriColor = [6, 78, 59];
          textMutedColor = [4, 120, 87];
          goldAccentColor = { r: 16, g: 185, b: 129 };
        } else if (activeStyle === "Minimal") {
          calcBg = [255, 255, 255];
          calcBorder = [229, 229, 229];
          textPriColor = [0, 0, 0];
          textMutedColor = [115, 115, 115];
          goldAccentColor = { r: 0, g: 0, b: 0 };
        } else if (activeStyle === "Corporate") {
          calcBg = [248, 250, 252];
          calcBorder = [203, 213, 225];
          textPriColor = [15, 23, 42];
          textMutedColor = [71, 85, 105];
          goldAccentColor = { r: 30, g: 58, b: 138 };
        }

        // Draw box card
        pdf.setFillColor(calcBg[0], calcBg[1], calcBg[2]);
        pdf.rect(boxX, boxY, boxW, boxH, "F");
        pdf.setDrawColor(calcBorder[0], calcBorder[1], calcBorder[2]);
        pdf.setLineWidth(0.35);
        pdf.rect(boxX, boxY, boxW, boxH, "S");

        // Premium left status tag in gold or brand accent
        pdf.setFillColor(goldAccentColor.r, goldAccentColor.g, goldAccentColor.b);
        pdf.rect(boxX, boxY + 19, 1.5, 12, "F");

        // Text labels inside the totals card
        pdf.setFont("Helvetica", "bold");
        pdf.setFontSize(7.5);
        pdf.setTextColor(textMutedColor[0], textMutedColor[1], textMutedColor[2]);
        pdf.text("SUBTOTAL EXCLUDING TAX", boxX + 5, boxY + 6.5);
        pdf.text("TAX REGISTERED VAT VALUE", boxX + 5, boxY + 13.5);
        
        pdf.setFont("Helvetica", "bold");
        pdf.setFontSize(9);
        pdf.setTextColor(textPriColor[0], textPriColor[1], textPriColor[2]);
        pdf.text("TOTAL AMOUNT DUE", boxX + 5, boxY + 26.5);

        // Numeric Values (Aligned to the Right side of totals card)
        pdf.setFont("Helvetica", "normal");
        pdf.setFontSize(8.5);
        pdf.setTextColor(textPriColor[0], textPriColor[1], textPriColor[2]);

        const valSub = `${currencySymbol}${subtotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
        const valTax = `${currencySymbol}${taxAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;
        const valTot = `${currencySymbol}${total.toLocaleString("en-US", { minimumFractionDigits: 2 })}`;

        pdf.text(valSub, boxX + 76, boxY + 6.5, { align: "right" });
        pdf.text(valTax, boxX + 76, boxY + 13.5, { align: "right" });

        pdf.setFont("Helvetica", "bold");
        pdf.setFontSize(10.5);
        pdf.setTextColor(goldAccentColor.r, goldAccentColor.g, goldAccentColor.b);
        pdf.text(valTot, boxX + 76, boxY + 26.5, { align: "right" });
      };

      // ==========================================
      // TEMPLATE 1: CORPORATE EXECUTIVE ("Corporate")
      // ==========================================
      if (style === "Corporate") {
        const corpBlue = { r: 30, g: 58, b: 138 };
        
        preparePdfPageForStyle(doc, style);
        drawFakturasHeader(doc, inv, style);

        // Billing details column starting at Y = 56
        let currentY = 56;
        doc.setFontSize(8);
        doc.setTextColor(mutedText.r, mutedText.g, mutedText.b);
        doc.setFont("Helvetica", "bold");
        doc.text("SENDER / FROM", 14, currentY);
        doc.text("BILL TO (CLIENT Information)", 110, currentY);

        currentY += 5;
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(20, 20, 20);
        doc.text("Fakturas Operations Inc.", 14, currentY);
        doc.text(inv.clientName, 110, currentY);

        currentY += 4.5;
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(80, 80, 80);
        doc.text("Professional Advisory Services Group", 14, currentY);
        doc.text(inv.clientEmail, 110, currentY);

        currentY += 4.5;
        doc.text("Amsterdam, Netherlands", 14, currentY);
        doc.text(inv.clientAddress || "Authorized Client Billing Address", 110, currentY);

        currentY += 4.5;
        doc.text("finance@fakturas.com", 14, currentY);
        doc.text(inv.clientCountry || "Global Business Node", 110, currentY);

        // Grid lines header
        currentY += 15;
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(corpBlue.r, corpBlue.g, corpBlue.b);
        doc.text("TAX INFORMATION & ITEM CHARGES", 14, currentY);

        currentY += 4;
        // Draw deep royal blue corporate header stripe
        doc.setFillColor(corpBlue.r, corpBlue.g, corpBlue.b);
        doc.rect(14, currentY, 182, 7.5, "F");

        doc.setFontSize(8.2);
        doc.setTextColor(255, 255, 255);
        doc.text("LINE ITEM SERVICE SPECIFICATIONS", 17, currentY + 5);
        doc.text("QTY", 110, currentY + 5);
        doc.text("UNIT PRICE", 130, currentY + 5);
        doc.text("TAX %", 154, currentY + 5);
        doc.text("LINE TOTAL", 175, currentY + 5);

        currentY += 7.5;
        doc.setTextColor(30, 30, 30);
        doc.setFont("Helvetica", "normal");

        inv.items.forEach((item, index) => {
          if (index % 2 === 1) {
            doc.setFillColor(lightGray.r, lightGray.g, lightGray.b);
            doc.rect(14, currentY, 182, 8.5, "F");
          }
          doc.text(item.description || "General Advisor Service", 17, currentY + 5.5);
          doc.text(String(item.quantity), 112, currentY + 5.5);
          doc.text(`${symbol}${item.unitPrice.toFixed(2)}`, 131, currentY + 5.5);
          doc.text(`${item.taxRate ?? 0}%`, 155, currentY + 5.5);

          const totalLine = (item.quantity * item.unitPrice) * (1 + (item.taxRate ?? 0) / 100);
          doc.text(`${symbol}${totalLine.toFixed(2)}`, 176, currentY + 5.5);

          doc.setDrawColor(borderSlate.r, borderSlate.g, borderSlate.b);
          doc.line(14, currentY + 8.5, 196, currentY + 8.5);
          currentY += 8.5;
        });

        currentY += 10;
        if (currentY > 195) { doc.addPage(); currentY = 20; }

        // Notes and terms left
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(corpBlue.r, corpBlue.g, corpBlue.b);
        doc.text("TERMS & CONDITIONS SPEC-GUIDE", 14, currentY);
        doc.setFont("Helvetica", "normal");
        doc.setTextColor(100, 100, 100);
        const refNotes = doc.splitTextToSize(inv.paymentNotes || "Direct electronic transfer. Please clear invoices utilizing Net-14 cycles.", 82);
        doc.text(refNotes, 14, currentY + 4.5);

        // Draw premium totals card
        drawCompactTotalsBox(doc, style, totals.subtotal, totals.taxAmount, totals.total, symbol, currentY);

        renderPremiumFooterAndNotes(doc, inv, totals, style, currentY);
      }

      // ==========================================
      // TEMPLATE 2: MODERN STARTUP ("Modern")
      // ==========================================
      else if (style === "Modern") {
        preparePdfPageForStyle(doc, style);
        drawFakturasHeader(doc, inv, style);

        // Details columns starting at Y = 56
        let currentY = 56;
        doc.setFontSize(8);
        doc.setTextColor(mutedText.r, mutedText.g, mutedText.b);
        doc.setFont("Helvetica", "bold");
        doc.text("SENDER / FROM", 14, currentY);
        doc.text("BILL TO (CLIENT)", 110, currentY);

        currentY += 5;
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(darkNavy.r, darkNavy.g, darkNavy.b);
        doc.text("Fakturas Operations Inc.", 14, currentY);
        doc.text(inv.clientName, 110, currentY);

        currentY += 4.5;
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(8.5);
        doc.setTextColor(darkGray.r, darkGray.g, darkGray.b);
        doc.text("Accounts Receivable & Client Operations", 14, currentY);
        doc.text(inv.clientEmail, 110, currentY);

        currentY += 4.5;
        doc.text("Amsterdam, Netherlands", 14, currentY);
        doc.text(inv.clientAddress || "Corporate Client Address", 110, currentY);

        currentY += 4.5;
        doc.text("finance@fakturas.com", 14, currentY);
        doc.text(inv.clientCountry || "Global Partnership Region", 110, currentY);

        // Table
        currentY += 15;
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(darkNavy.r, darkNavy.g, darkNavy.b);
        doc.text("ITEMIZED STATEMENTS & COMPLETED TASKS", 14, currentY);

        currentY += 4;
        doc.setFillColor(darkNavy.r, darkNavy.g, darkNavy.b);
        doc.rect(14, currentY, 182, 7.5, "F");

        doc.setFontSize(8.5);
        doc.setTextColor(255, 255, 255);
        doc.text("ITEM DESCRIPTION", 17, currentY + 5);
        doc.text("QTY", 110, currentY + 5);
        doc.text("UNIT PRICE", 130, currentY + 5);
        doc.text("TAX %", 154, currentY + 5);
        doc.text("LINE TOTAL", 175, currentY + 5);

        currentY += 7.5;
        doc.setTextColor(darkGray.r, darkGray.g, darkGray.b);
        doc.setFont("Helvetica", "normal");

        inv.items.forEach((item, index) => {
          if (index % 2 === 1) {
            doc.setFillColor(lightGray.r, lightGray.g, lightGray.b);
            doc.rect(14, currentY, 182, 8.5, "F");
          }
          doc.text(item.description || "Invoiced Line Service", 17, currentY + 5.5);
          doc.text(String(item.quantity), 111, currentY + 5.5);
          doc.text(`${symbol}${item.unitPrice.toFixed(2)}`, 131, currentY + 5.5);
          doc.text(`${item.taxRate ?? 0}%`, 156, currentY + 5.5);

          const totalLine = (item.quantity * item.unitPrice) * (1 + (item.taxRate ?? 0) / 100);
          doc.text(`${symbol}${totalLine.toFixed(2)}`, 176, currentY + 5.5);

          doc.setDrawColor(borderSlate.r, borderSlate.g, borderSlate.b);
          doc.line(14, currentY + 8.5, 196, currentY + 8.5);
          currentY += 8.5;
        });

        currentY += 10;
        if (currentY > 195) { doc.addPage(); currentY = 20; }

        doc.setFont("Helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(darkNavy.r, darkNavy.g, darkNavy.b);
        doc.text("REMITTANCE & WIRE PAYMENT INFRA", 14, currentY);
        doc.setFont("Helvetica", "normal");
        const remitLines = doc.splitTextToSize(inv.paymentNotes || "Send payment remittance under standard business billing terms.", 85);
        doc.text(remitLines, 14, currentY + 4.5);

        // Centered totals box layout
        drawCompactTotalsBox(doc, style, totals.subtotal, totals.taxAmount, totals.total, symbol, currentY);

        renderPremiumFooterAndNotes(doc, inv, totals, style, currentY);
      }

      // ==========================================
      // TEMPLATE 3: FREELANCER MINIMAL ("Freelancer")
      // ==========================================
      else if (style === "Freelancer") {
        const friendlyGreen = { r: 16, g: 185, b: 129 };
        
        preparePdfPageForStyle(doc, style);
        // Header
        drawFakturasHeader(doc, inv, style);

        // Sidebar Stripe coordinates adjust slightly for header offset
        let currentY = 56;
        doc.setFontSize(8);
        doc.setTextColor(mutedText.r, mutedText.g, mutedText.b);
        doc.setFont("Helvetica", "bold");
        doc.text("SENDER / FROM", 22, currentY);
        doc.text("BILL TO (CLIENT)", 110, currentY);

        currentY += 5;
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(15, 23, 42);
        doc.text("Fakturas Creative Studio", 22, currentY);
        doc.text(inv.clientName, 110, currentY);

        currentY += 4.5;
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(60, 60, 60);
        doc.text("Bespoke Design & Development", 22, currentY);
        doc.text(inv.clientEmail, 110, currentY);

        currentY += 4.5;
        doc.text("Amsterdam, Netherlands", 22, currentY);
        doc.text(inv.clientAddress || "Remote Client Office Address", 110, currentY);

        currentY += 4.5;
        doc.text("hello@fakturas.com", 22, currentY);
        doc.text(inv.clientCountry || "Global Partnership Registry", 110, currentY);

        // Table
        currentY += 15;
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(friendlyGreen.r, friendlyGreen.g, friendlyGreen.b);
        doc.text("ITEM STATEMENT SPECIFICATIONS", 22, currentY);

        currentY += 4;
        doc.setFillColor(friendlyGreen.r, friendlyGreen.g, friendlyGreen.b);
        doc.rect(22, currentY, 174, 1.5, "F");

        doc.setFontSize(8);
        doc.setTextColor(mutedText.r, mutedText.g, mutedText.b);
        doc.text("SERVICE DELIVERABLE DESCRIPTION", 24, currentY + 6);
        doc.text("QTY", 110, currentY + 6);
        doc.text("UNIT PRICE", 130, currentY + 6);
        doc.text("TAX %", 154, currentY + 6);
        doc.text("LINE TOTAL", 175, currentY + 6);

        currentY += 8;
        doc.setDrawColor(240, 240, 240);
        doc.line(22, currentY, 196, currentY);

        doc.setFont("Helvetica", "normal");
        doc.setTextColor(50, 50, 50);

        inv.items.forEach((item) => {
          doc.text(item.description || "Creative Asset Construction", 24, currentY + 5.5);
          doc.text(String(item.quantity), 112, currentY + 5.5);
          doc.text(`${symbol}${item.unitPrice.toFixed(2)}`, 131, currentY + 5.5);
          doc.text(`${item.taxRate ?? 0}%`, 155, currentY + 5.5);

          const totalLine = (item.quantity * item.unitPrice) * (1 + (item.taxRate ?? 0) / 100);
          doc.text(`${symbol}${totalLine.toFixed(2)}`, 176, currentY + 5.5);

          doc.line(22, currentY + 8.5, 196, currentY + 8.5);
          currentY += 8.5;
        });

        currentY += 10;
        if (currentY > 195) { doc.addPage(); currentY = 20; }

        doc.setFont("Helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(friendlyGreen.r, friendlyGreen.g, friendlyGreen.b);
        doc.text("PAYMENT GUIDELINES & REMITTANCE", 22, currentY);
        doc.setFont("Helvetica", "normal");
        doc.setTextColor(110, 110, 110);
        const steerLines = doc.splitTextToSize(inv.paymentNotes || "Direct bank transfer to listed NL bank specs.", 80);
        doc.text(steerLines, 22, currentY + 4.5);

        // Premium Redesigned Totals Box on right
        drawCompactTotalsBox(doc, style, totals.subtotal, totals.taxAmount, totals.total, symbol, currentY);

        renderPremiumFooterAndNotes(doc, inv, totals, style, currentY);
      }

      // ==========================================
      // TEMPLATE 4: AGENCY CREATIVE ("Agency")
      // ==========================================
      else if (style === "Agency") {
        const brandPurple = { r: 168, g: 85, b: 247 };
        const goldAcc = { r: 245, g: 185, b: 66 };

        preparePdfPageForStyle(doc, style);
        drawFakturasHeader(doc, inv, style);

        let currentY = 58;
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(8.5);
        doc.setTextColor(brandPurple.r, brandPurple.g, brandPurple.b);
        doc.text("SENDER / FROM", 14, currentY);
        doc.text("BILL TO (CLIENT)", 110, currentY);

        currentY += 4.5;
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(255, 255, 255);
        doc.text("Fakturas Operations Inc.", 14, currentY);
        doc.text(inv.clientName, 110, currentY);

        currentY += 4.5;
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(190, 190, 210);
        doc.text("Interactive Brand & Growth Design Studio", 14, currentY);
        doc.text(inv.clientEmail, 110, currentY);

        currentY += 4.5;
        doc.text("Amsterdam, Netherlands", 14, currentY);
        doc.text(inv.clientAddress || "Authorized Client Billing Address", 110, currentY);

        // Items table
        currentY += 15;
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(10);
        doc.setTextColor(255, 255, 255);
        doc.text("ITEMIZED SERVICES & ASSETS REPORT", 14, currentY);

        currentY += 4;
        doc.setFillColor(25, 30, 45);
        doc.rect(14, currentY, 182, 7.5, "F");

        doc.setFontSize(8.2);
        doc.setTextColor(210, 210, 230);
        doc.text("PROJECT SERVICE DESCRIPTION", 17, currentY + 5);
        doc.text("QTY", 111, currentY + 5);
        doc.text("RATE / PRICE", 131, currentY + 5);
        doc.text("TAX STATUS", 154, currentY + 5);
        doc.text("LINE TOTAL", 174, currentY + 5);

        currentY += 7.5;
        doc.setFont("Helvetica", "normal");
        doc.setTextColor(240, 240, 255);

        inv.items.forEach((item) => {
          doc.text(item.description || "Custom Creative Consultancy", 17, currentY + 5.5);
          doc.text(String(item.quantity), 113, currentY + 5.5);
          doc.text(`${symbol}${item.unitPrice.toFixed(2)}`, 132, currentY + 5.5);
          doc.text(`${item.taxRate ?? 0}%`, 156, currentY + 5.5);

          const totalLine = (item.quantity * item.unitPrice) * (1 + (item.taxRate ?? 0) / 100);
          doc.text(`${symbol}${totalLine.toFixed(2)}`, 175, currentY + 5.5);

          doc.setDrawColor(40, 45, 65);
          doc.line(14, currentY + 8.5, 196, currentY + 8.5);
          currentY += 8.5;
        });

        currentY += 10;
        if (currentY > 195) { doc.addPage(); currentY = 20; }

        doc.setFont("Helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(brandPurple.r, brandPurple.g, brandPurple.b);
        doc.text("REMITTANCE ROUTING SPECS", 14, currentY);
        doc.setFont("Helvetica", "normal");
        doc.setTextColor(190, 190, 210);
        const routeLines = doc.splitTextToSize(inv.paymentNotes || "Swift-guided Bank operations. Clear Net-15.", 85);
        doc.text(routeLines, 14, currentY + 4.5);

        // Premium Dark Totals Box for Agency
        drawCompactTotalsBox(doc, style, totals.subtotal, totals.taxAmount, totals.total, symbol, currentY);

        renderPremiumFooterAndNotes(doc, inv, totals, style, currentY);
      }

      // ==========================================
      // TEMPLATE 5: SWISS MINIMAL ("Minimal")
      // ==========================================
      else if (style === "Minimal") {
        preparePdfPageForStyle(doc, style);
        drawFakturasHeader(doc, inv, style);

        let currentY = 56;
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(120, 120, 120);
        doc.text("SENDER / FROM", 14, currentY);
        doc.text("BILL TO (CLIENT)", 110, currentY);

        currentY += 4.5;
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(0, 0, 0);
        doc.text("Fakturas Operations Inc.", 14, currentY);
        doc.text(inv.clientName, 110, currentY);

        currentY += 4;
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(8);
        doc.text("Amsterdam, Netherlands", 14, currentY);
        doc.text(inv.clientEmail, 110, currentY);
        doc.text(inv.clientAddress || "Client Billing Address", 110, currentY + 4);

        currentY += 15;
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(9);
        doc.setTextColor(0, 0, 0);
        doc.text("Service Details & Line Items", 14, currentY);

        currentY += 4;
        doc.setDrawColor(0, 0, 0);
        doc.setLineWidth(0.35);
        doc.line(14, currentY, 196, currentY);

        doc.setFontSize(8);
        doc.setFont("Helvetica", "bold");
        doc.text("Service Line Item Description", 16, currentY + 5);
        doc.text("Qty", 110, currentY + 5);
        doc.text("Unit Price", 130, currentY + 5);
        doc.text("Tax %", 152, currentY + 5);
        doc.text("Line Total", 175, currentY + 5);

        currentY += 7.5;
        doc.line(14, currentY, 196, currentY);

        doc.setFont("Helvetica", "normal");

        inv.items.forEach((item) => {
          doc.text(item.description || "Consulting Services", 16, currentY + 5.5);
          doc.text(String(item.quantity), 111, currentY + 5.5);
          doc.text(`${symbol}${item.unitPrice.toFixed(2)}`, 131, currentY + 5.5);
          doc.text(`${item.taxRate ?? 0}%`, 153, currentY + 5.5);

          const totalLine = (item.quantity * item.unitPrice) * (1 + (item.taxRate ?? 0) / 100);
          doc.text(`${symbol}${totalLine.toFixed(2)}`, 176, currentY + 5.5);

          doc.setDrawColor(240, 240, 240);
          doc.line(14, currentY + 8.5, 196, currentY + 8.5);
          currentY += 8.5;
        });

        currentY += 10;
        if (currentY > 195) { doc.addPage(); currentY = 20; }

        doc.setDrawColor(0, 0, 0);
        doc.line(14, currentY, 196, currentY);

        doc.setFont("Helvetica", "bold");
        doc.setFontSize(8);
        doc.text("Payment Guidelines", 14, currentY + 6);
        doc.setFont("Helvetica", "normal");
        doc.setTextColor(115, 115, 115);
        const guidelinesText = doc.splitTextToSize(inv.paymentNotes || "Direct bank transfer. Standard Net-14 terms apply.", 85);
        doc.text(guidelinesText, 14, currentY + 11);

        // Premium Swiss Totals Box
        drawCompactTotalsBox(doc, style, totals.subtotal, totals.taxAmount, totals.total, symbol, currentY);

        renderPremiumFooterAndNotes(doc, inv, totals , style, currentY);
      }

      // ==========================================
      // TEMPLATE 6: LUXURY PREMIUM ("Executive")
      // ==========================================
      else {
        // Deep pure black visual theme
        const goldLine = { r: 245, g: 185, b: 66 };

        preparePdfPageForStyle(doc, style);
        drawFakturasHeader(doc, inv, style);

        // Sovereign luxury border on page margins (redrawn on top layers)
        doc.setDrawColor(goldLine.r, goldLine.g, goldLine.b);
        doc.setLineWidth(0.65);
        doc.rect(5, 5, 200, 287, "S");
        doc.rect(7, 7, 196, 283, "S");

        // Sovereign luxury ribbon
        doc.setFillColor(goldLine.r, goldLine.g, goldLine.b);
        doc.rect(98, 7, 14, 18, "F");
        doc.setFillColor(0, 0, 0);
        doc.triangle(98, 25, 112, 25, 105, 21, "F");

        let currentY = 58;
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(8);
        doc.setTextColor(goldLine.r, goldLine.g, goldLine.b);
        doc.text("SENDER / FROM", 14, currentY);
        doc.text("BILL TO (CLIENT INFORMATION)", 110, currentY);

        currentY += 5;
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(255, 255, 255);
        doc.text("Fakturas Operations Inc.", 14, currentY);
        doc.text(inv.clientName, 110, currentY);

        currentY += 4.5;
        doc.setFont("Helvetica", "normal");
        doc.setFontSize(8);
        doc.setTextColor(190, 190, 190);
        doc.text("Elite Business Advisory Services Group", 14, currentY);
        doc.text(inv.clientEmail, 110, currentY);
        doc.text("Amsterdam, Netherlands", 14, currentY + 4.5);
        doc.text(inv.clientAddress || "Authorized Client Billing Address", 110, currentY + 4.5);

        // Grid
        currentY += 17;
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(9.5);
        doc.setTextColor(goldLine.r, goldLine.g, goldLine.b);
        doc.text("TAX INFORMATION & ITEM CHARGES", 14, currentY);

        currentY += 4;
        doc.setFillColor(goldLine.r, goldLine.g, goldLine.b);
        doc.rect(14, currentY, 182, 0.8, "F");

        doc.setFontSize(8);
        doc.text("LINE ITEM SERVICE SPECIFICATIONS", 16, currentY + 5);
        doc.text("QTY", 110, currentY + 5);
        doc.text("UNIT PRICE", 130, currentY + 5);
        doc.text("TAX STATUS", 152, currentY + 5);
        doc.text("LINE TOTAL", 174, currentY + 5);

        currentY += 7;
        doc.setDrawColor(goldLine.r, goldLine.g, goldLine.b);
        doc.line(14, currentY, 196, currentY);

        doc.setFont("Helvetica", "normal");
        doc.setTextColor(255, 255, 255);

        inv.items.forEach((item) => {
          doc.text(item.description || "Portfolio Underwriting Consult", 16, currentY + 5.5);
          doc.text(String(item.quantity), 112, currentY + 5.5);
          doc.text(`${symbol}${item.unitPrice.toFixed(2)}`, 131, currentY + 5.5);
          doc.text(`${item.taxRate ?? 0}%`, 154, currentY + 5.5);

          const totalLine = (item.quantity * item.unitPrice) * (1 + (item.taxRate ?? 0) / 100);
          doc.setFont("Helvetica", "bold");
          doc.setTextColor(goldLine.r, goldLine.g, goldLine.b);
          doc.text(`${symbol}${totalLine.toFixed(2)}`, 175, currentY + 5.5);
          doc.setFont("Helvetica", "normal");
          doc.setTextColor(255, 255, 255);

          doc.setDrawColor(goldLine.r, goldLine.g, goldLine.b);
          doc.setLineWidth(0.15);
          doc.line(14, currentY + 8.5, 196, currentY + 8.5);
          currentY += 8.5;
        });

        currentY += 10;
        if (currentY > 195) { doc.addPage(); currentY = 20; }

        doc.setTextColor(goldLine.r, goldLine.g, goldLine.b);
        doc.setFont("Helvetica", "bold");
        doc.setFontSize(8);
        doc.text("REMITTANCE SPECS", 14, currentY);
        doc.setFont("Helvetica", "normal");
        doc.setTextColor(190, 190, 190);
        const vipRemitLines = doc.splitTextToSize(inv.paymentNotes || "Direct private wire transfer. Identify invoice in trace refs.", 82);
        doc.text(vipRemitLines, 14, currentY + 4.5);

        // Golden totals card
        drawCompactTotalsBox(doc, style, totals.subtotal, totals.taxAmount, totals.total, symbol, currentY);

        renderPremiumFooterAndNotes(doc, inv, totals, style, currentY);
      }

      // Save routine
      const filename = `${inv.invoiceNumber}_${inv.clientName.replace(/\s+/g, "_")}.pdf`;
      doc.save(filename);
      console.log(`Document saved successfully of length ${filename}`);
    } catch (pdfErr) {
      console.error("PDF download compilation fatal exception:", pdfErr);
    }
  };

  const deleteInvoice = async (id: string) => {
    const updated = invoices.filter(inv => inv.id !== id);
    setInvoices(updated);
    syncStorage("fakturas_invoices", updated);

    // Delete dynamically from Supabase
    try {
      await supabase.from("invoices").delete().eq("id", id);
    } catch (e) {
      console.warn("Deleted from local session. DB sync offline.", e);
    }
  };

  const duplicateInvoice = async (inv: Invoice) => {
    const freshNum = `FAK-${new Date().getFullYear()}-${Math.floor(Math.random() * 800) + 100}`;
    const duplicated: Invoice = {
      ...inv,
      id: `inv-${Date.now()}`,
      invoiceNumber: freshNum,
      issueDate: new Date().toISOString().split("T")[0],
      dueDate: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().split("T")[0],
    };

    const updated = [duplicated, ...invoices];
    setInvoices(updated);
    syncStorage("fakturas_invoices", updated);

    try {
      await supabase.from("invoices").insert([{
        id: duplicated.id,
        user_id: user?.id,
        client_name: duplicated.clientName,
        client_email: duplicated.clientEmail,
        client_address: duplicated.clientAddress,
        client_country: duplicated.clientCountry,
        invoice_number: duplicated.invoiceNumber,
        issue_date: duplicated.issueDate,
        due_date: duplicated.dueDate,
        currency: duplicated.currency,
        items: duplicated.items,
        payment_notes: duplicated.paymentNotes,
        terms_conditions: duplicated.termsConditions,
        status: duplicated.status,
        template: duplicated.template || "Modern",
        created_at: new Date().toISOString()
      }]);
    } catch (e) {
      console.warn("Duplicated in local cache. DB sync offline.", e);
    }

    alert(`Success! Invoice ${inv.invoiceNumber} has been duplicated as ${duplicated.invoiceNumber}.`);
  };

  const deleteClient = async (id: string) => {
    const updated = clients.filter(c => c.id !== id);
    setClients(updated);
    syncStorage("fakturas_clients", updated);

    // Delete dynamically from Supabase
    try {
      await supabase.from("clients").delete().eq("id", id);
    } catch (e) {
      console.warn("Deleted from local session. DB sync offline.", e);
    }
  };

  // Stats Counters with accurate sums
  const realTotalRevenue = invoices
    .filter(inv => inv.status === "paid")
    .reduce((sum, inv) => sum + calculateInvoiceTotals(inv).total, 0);

  const realPaidInvoices = invoices.filter(inv => inv.status === "paid").length;
  const realPendingInvoices = invoices.filter(inv => inv.status === "pending").length;
  const realClientsCount = clients.length;

  // Real-time upgraded reactive form sheet calculations
  const formSubtotal = invItems.reduce((acc, item) => acc + ((item.quantity ?? 1) * (item.unitPrice ?? 0)), 0);
  const formTaxAmount = invItems.reduce((acc, item) => acc + ((item.quantity ?? 1) * (item.unitPrice ?? 0) * ((item.taxRate ?? 0) / 100)), 0);
  const formGrandTotal = formSubtotal + formTaxAmount;

  const filterClients = clients.filter(c => 
    c.name.toLowerCase().includes(clientSearch.toLowerCase()) || 
    c.email.toLowerCase().includes(clientSearch.toLowerCase()) ||
    c.location.toLowerCase().includes(clientSearch.toLowerCase())
  );

  const filterInvoices = invoices.filter(inv => {
    const matchesSearch = inv.clientName.toLowerCase().includes(invoiceSearch.toLowerCase()) || 
                          inv.invoiceNumber.toLowerCase().includes(invoiceSearch.toLowerCase());
    const matchesFilter = invoiceFilterStatus === "all" || inv.status === invoiceFilterStatus;
    return matchesSearch && matchesFilter;
  });

  return (
    <div className="min-h-screen bg-[#050B1A] text-slate-100 flex flex-col md:flex-row font-sans relative">
      {/* Background Ambient Glows */}
      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(128,128,128,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(128,128,128,0.03)_1px,transparent_1px)] bg-[size:40px_40px] pointer-events-none z-0"></div>
      <div className="absolute top-0 right-0 w-[500px] h-[550px] bg-radial-gradient from-[#F5C542]/5 to-transparent blur-3xl pointer-events-none z-0 rounded-full"></div>

      {/* 4. SIDEBAR NAVIGATION */}
      <aside className="w-full md:w-64 shrink-0 bg-[#070E1F] border-b md:border-b-0 md:border-r border-white/5 flex flex-col justify-between relative z-20">
        <div>
          {/* Logo Brand Header */}
          <div className="p-6 border-b border-white/5 flex flex-col gap-2.5">
            <FakturasLogo className="w-9 h-9 text-[#F5C542] shrink-0" />
            <div className="space-y-0.5">
              <h1 className="text-sm font-sans tracking-[0.2em] font-extrabold uppercase text-white animate-fadeIn">
                FAKTURAS
              </h1>
              <p className="text-[9px] text-slate-400 tracking-wider font-sans font-medium uppercase leading-relaxed">Smart Invoicing Platform</p>
            </div>
          </div>

          {/* Sidebar Menu Item list */}
          <nav className="p-4 space-y-1.5">
            {[
              { id: "overview", label: "Dashboard", icon: Sparkles },
              { id: "invoices", label: "Invoices", icon: FileText },
              { id: "clients", label: "Clients", icon: Users },
              { id: "payments", label: "Payments", icon: CreditCard },
              { id: "templates", label: "Templates", icon: LayoutTemplate },
              { id: "settings", label: "Settings", icon: Settings },
            ].map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => setActiveTab(item.id as any)}
                  className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl text-xs font-semibold tracking-wider uppercase transition-all select-none cursor-pointer group ${
                    isActive
                      ? "bg-[#F5C542] text-[#050B1A] shadow-lg shadow-[#F5C542]/15 hover:brightness-110"
                      : "text-slate-400 hover:text-white hover:bg-white/[0.02]"
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 transition-transform ${isActive ? "" : "group-hover:scale-110"}`} />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* 1. Show the logged-in user account details card */}
        <div className="p-4 border-t border-white/5 bg-[#050B1B]/40">
          <div className="p-3.5 rounded-xl border border-white/5 bg-[#0a142c]/50">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-lg bg-[#F5C542]/10 border border-[#F5C542]/20 flex items-center justify-center font-bold text-xs text-[#F5C542] font-mono">
                {userInitials}
              </div>
              <div className="min-w-0 flex-grow">
                <p className="text-[10px] font-mono text-slate-500 uppercase tracking-widest font-bold">My Account</p>
                <p className="text-xs text-white font-extrabold truncate" title={user?.email}>{user?.email}</p>
              </div>
            </div>
            
            {/* Supabase Secure Authorized Connection Indicator */}
            <div className="mt-3.5 pt-3 border-t border-white/5 flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span className="text-[9px] font-mono font-bold text-emerald-400 uppercase tracking-wider">SUPABASE ACTIVE</span>
              </div>
              <button
                onClick={onLogout}
                className="p-1.5 rounded-lg bg-red-500/5 hover:bg-red-500/10 text-slate-450 hover:text-red-400 transition-all cursor-pointer"
                title="Sign out Secure"
              >
                <LogOut className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>
      </aside>

      {/* MAIN CONTAINER CONTENT AREA */}
      <main className="flex-grow flex flex-col min-w-0 min-h-screen relative z-10 p-6 md:p-8 overflow-y-auto">
        
        {/* TAB 1: DASHBOARD OVERVIEW */}
        {activeTab === "overview" && (
          <div className="space-y-8 animate-fade-in text-left">
            {/* Header Title Section */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-white/5 pb-6">
              <div>
                <h2 className="text-2xl font-light text-white tracking-tight">Dashboard</h2>
                <p className="text-xs text-slate-400 mt-1">Manage your invoices, clients and payments from one professional workspace.</p>
              </div>

              {/* Dynamic Indicator */}
              <div className="flex items-center gap-2 bg-[#0a142c]/65 border border-white/5 px-4 py-2 rounded-xl text-xs text-slate-350">
                <Globe className="w-3.5 h-3.5 text-[#F5C542]" />
                <span className="font-mono text-[10px] uppercase font-bold tracking-wider">LIVE DATA FEED</span>
              </div>
            </div>

            {/* 5. Dashboard cards showing real stats */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              <div className="bg-[#0a142c]/60 border border-white/5 rounded-2xl p-5 relative overflow-hidden backdrop-blur-md">
                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-[#F5C542]/5 to-transparent rounded-full blur-2xl font-sans"></div>
                <p className="text-[9px] font-mono uppercase tracking-widest text-slate-500 font-bold">Total Revenue</p>
                <div className="flex items-baseline gap-1 mt-2">
                  <span className="text-2xl font-semibold font-mono text-white">${realTotalRevenue.toLocaleString("en-US", { minimumFractionDigits: 2 })}</span>
                  <span className="text-[9px] text-[#F5C542] font-mono tracking-wider">USD</span>
                </div>
                <div className="mt-3 pt-3 border-t border-white/5 flex items-center gap-1.5 text-[9px] text-emerald-400 font-semibold font-mono uppercase tracking-wider">
                  <CheckCircle className="w-3 h-3 text-emerald-400" />
                  Updated Today
                </div>
              </div>

              <div className="bg-[#0a142c]/60 border border-white/5 rounded-2xl p-5 relative overflow-hidden backdrop-blur-md">
                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-[#F5C542]/5 to-transparent rounded-full blur-2xl"></div>
                <p className="text-[9px] font-mono uppercase tracking-widest text-slate-500 font-bold">Paid Invoices</p>
                <div className="flex items-baseline gap-1 mt-2">
                  <span className="text-2xl font-semibold font-mono text-white">{realPaidInvoices}</span>
                  <span className="text-[9px] text-slate-400 font-mono tracking-wider">PAYMENTS</span>
                </div>
                <div className="mt-3 pt-3 border-t border-white/5 flex items-center gap-1.5 text-[9px] text-slate-400 font-semibold font-mono uppercase tracking-wider">
                  <CheckCircle className="w-3 h-3 text-[#F5C542]" />
                  Payment Received
                </div>
              </div>

              <div className="bg-[#0a142c]/60 border border-white/5 rounded-2xl p-5 relative overflow-hidden backdrop-blur-md">
                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-[#F5C542]/5 to-transparent rounded-full blur-2xl"></div>
                <p className="text-[9px] font-mono uppercase tracking-widest text-slate-500 font-bold">Pending Invoices</p>
                <div className="flex items-baseline gap-1 mt-2">
                  <span className="text-2xl font-semibold font-mono text-white">{realPendingInvoices}</span>
                  <span className="text-[9px] text-slate-400 font-mono tracking-wider">AWAITING</span>
                </div>
                <div className="mt-3 pt-3 border-t border-white/5 flex items-center gap-1.5 text-[9px] text-[#F5C542] font-semibold font-mono uppercase tracking-wider">
                  <Clock className="w-3 h-3 text-[#F5C542]" />
                  Awaiting Payment
                </div>
              </div>

              <div className="bg-[#0a142c]/60 border border-white/5 rounded-2xl p-5 relative overflow-hidden backdrop-blur-md">
                <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-[#F5C542]/5 to-transparent rounded-full blur-2xl font-sans"></div>
                <p className="text-[9px] font-mono uppercase tracking-widest text-slate-500 font-bold">Clients</p>
                <div className="flex items-baseline gap-1 mt-2">
                  <span className="text-2xl font-semibold font-mono text-white">{realClientsCount}</span>
                  <span className="text-[9px] text-slate-400 font-mono tracking-wider">MEMBERS</span>
                </div>
                <div className="mt-3 pt-3 border-t border-white/5 flex items-center gap-1.5 text-[9px] text-slate-400 font-semibold font-mono uppercase tracking-wider">
                  <Users className="w-3 h-3 text-[#F5C542]" />
                  Total Clients
                </div>
              </div>
            </div>

            {/* 3. Primary Actions Panel */}
            <div className="p-6 md:p-8 border border-white/5 rounded-3xl bg-[#0a142c]/35 relative overflow-hidden backdrop-blur-md">
              <div className="absolute top-0 right-0 left-0 h-[2px] bg-gradient-to-r from-transparent via-[#F5C542]/30 to-transparent"></div>
              <div>
                <h3 className="text-lg font-light text-white tracking-tight text-left">Access Primary Operations</h3>
                <p className="text-xs text-slate-400 mt-1 max-w-xl text-left">Assemble live documents, register active corporate client attributes, or preview templates instantly.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
                <button
                  onClick={() => openInvoiceForm()}
                  className="p-5 bg-[#0a142c]/80 hover:bg-[#0a142c]/95 border border-white/[0.04] hover:border-[#F5C542]/35 rounded-2xl text-left transition-all duration-300 group hover:-translate-y-0.5 cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#F5C542]/10 border border-[#F5C542]/20 flex items-center justify-center text-[#F5C542] mb-4 group-hover:bg-[#F5C542]/20 transition-all">
                    <FileText className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-semibold text-white tracking-tight group-hover:text-[#F5C542] transition-colors">Create Invoice</h4>
                  <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed font-light">Draft professional billing invoices, adjust taxes, and secure remittance streams.</p>
                </button>

                <button
                  onClick={() => setShowAddClient(true)}
                  className="p-5 bg-[#0a142c]/80 hover:bg-[#0a142c]/95 border border-white/[0.04] hover:border-[#F5C542]/35 rounded-2xl text-left transition-all duration-300 group hover:-translate-y-0.5 cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#F5C542]/10 border border-[#F5C542]/20 flex items-center justify-center text-[#F5C542] mb-4 group-hover:bg-[#F5C542]/20 transition-all">
                    <Users className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-semibold text-white tracking-tight group-hover:text-[#F5C542] transition-colors font-sans">Add Client</h4>
                  <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed font-light font-sans">Register valid corporate partners, headquarters addresses, and base currencies.</p>
                </button>

                <button
                  onClick={() => setActiveTab("templates")}
                  className="p-5 bg-[#0a142c]/80 hover:bg-[#0a142c]/95 border border-white/[0.04] hover:border-[#F5C542]/35 rounded-2xl text-left transition-all duration-300 group hover:-translate-y-0.5 cursor-pointer"
                >
                  <div className="w-10 h-10 rounded-xl bg-[#F5C542]/10 border border-[#F5C542]/20 flex items-center justify-center text-[#F5C542] mb-4 group-hover:bg-[#F5C542]/20 transition-all">
                    <LayoutTemplate className="w-5 h-5" />
                  </div>
                  <h4 className="text-sm font-semibold text-white tracking-tight group-hover:text-[#F5C542] transition-colors">Choose Template</h4>
                  <p className="text-[11px] text-slate-400 mt-1.5 leading-relaxed font-light">Browse bespoke design presets tailored exactly to represent elite brand equity.</p>
                </button>
              </div>
            </div>

            {/* 2. REAL EMPTY STATES / LIST PREVIEWS */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Invoices List Status */}
              <div className="bg-[#0a142c]/20 border border-white/5 p-6 rounded-2xl space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-white uppercase tracking-wider font-mono text-slate-350">Recent Invoices List</h3>
                  {invoices.length > 0 && (
                    <button onClick={() => setActiveTab("invoices")} className="text-[10px] uppercase font-mono font-bold tracking-wider text-[#F5C542] hover:underline">View All &rarr;</button>
                  )}
                </div>
                {invoices.length === 0 ? (
                  <div className="bg-[#0a142c]/30 border border-dashed border-white/5 rounded-xl py-12 px-4 text-center text-slate-450 font-light text-xs flex flex-col items-center justify-center space-y-2">
                    <FileText className="w-6 h-6 text-slate-500 mb-1" />
                    <span>No invoices yet. Click 'Create Invoice' to assemble your first draft.</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {invoices.slice(0, 3).map((inv) => (
                      <div key={inv.id} className="bg-[#0a142c]/50 border border-white/5 p-3 rounded-xl flex items-center justify-between text-xs">
                        <div className="text-left">
                          <span className="font-mono text-[9px] text-slate-400 block">{inv.invoiceNumber}</span>
                          <span className="font-semibold text-white block truncate max-w-[140px]">{inv.clientName}</span>
                        </div>
                        <div className="text-right">
                          <span className="font-mono font-bold text-white block">
                            {getCurrencySymbol(inv.currency)}
                            {calculateInvoiceTotals(inv).total.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                          </span>
                          <span className={`text-[8px] font-mono uppercase tracking-wider px-1.5 py-0.5 rounded ${
                            inv.status === "paid" ? "bg-emerald-500/10 text-emerald-400 border border-emerald-500/20" : "bg-[#F5C542]/10 text-[#F5C542] border border-[#F5C542]/20"
                          }`}>{inv.status}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Clients List Status */}
              <div className="bg-[#0a142c]/20 border border-white/5 p-6 rounded-2xl space-y-4 font-sans">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-semibold text-white uppercase tracking-wider font-mono text-slate-350">Registered Clients</h3>
                  {clients.length > 0 && (
                    <button onClick={() => setActiveTab("clients")} className="text-[10px] uppercase font-mono font-bold tracking-wider text-[#F5C542] hover:underline">View All &rarr;</button>
                  )}
                </div>
                {clients.length === 0 ? (
                  <div className="bg-[#0a142c]/30 border border-dashed border-white/5 rounded-xl py-12 px-4 text-center text-slate-450 font-light text-xs flex flex-col items-center justify-center space-y-2">
                    <Users className="w-6 h-6 text-slate-500 mb-1" />
                    <span>No clients yet. Register a client profile.</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {clients.slice(0, 3).map((client) => (
                      <div key={client.id} className="bg-[#0a142c]/50 border border-white/5 p-3 rounded-xl flex items-center justify-between text-xs">
                        <div className="text-left">
                          <span className="font-semibold text-white block truncate max-w-[150px]">{client.name}</span>
                          <span className="text-[9px] text-slate-400 font-mono block">{client.email}</span>
                        </div>
                        <div className="text-right font-mono font-bold text-[#F5C542] uppercase tracking-wider">
                          {client.currency}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

          </div>
        )}

        {/* TAB 2: INVOICES PROGRESS & EDITING */}
        {activeTab === "invoices" && (
          <div className="space-y-6 animate-fade-in text-left">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-light text-white tracking-tight">Active Invoices</h3>
                <p className="text-xs text-slate-400 mt-1">Monitor billing details, view custom reports, and manage invoice records.</p>
              </div>
              <button
                onClick={() => openInvoiceForm()}
                className="bg-[#F5C542] hover:bg-[#ffeb99] text-[#050B1A] font-bold text-xs tracking-wider uppercase py-3.5 px-6 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 select-none border border-[#F5C542]/20"
              >
                <Plus className="w-4 h-4 shrink-0" />
                Assemble Draft
              </button>
            </div>

            {/* Filters Row */}
            <div className="bg-[#0a142c]/50 border border-white/5 p-4 rounded-xl flex flex-col md:flex-row items-stretch md:items-center gap-4">
              <div className="flex items-center gap-3 bg-[#050B1A]/40 px-3 py-2 rounded-xl border border-white/5 flex-grow">
                <Search className="w-4 h-4 text-slate-400 shrink-0" />
                <input
                  type="text"
                  value={invoiceSearch}
                  onChange={(e) => setInvoiceSearch(e.target.value)}
                  placeholder="Filter through invoice numbers or client names..."
                  className="w-full bg-transparent text-xs focus:outline-none placeholder:text-slate-650 font-light text-white border-none p-0"
                />
              </div>

              <div className="flex gap-2 shrink-0 overflow-x-auto">
                {["all", "paid", "pending", "overdue", "draft"].map((status) => (
                  <button
                    key={status}
                    onClick={() => setInvoiceFilterStatus(status)}
                    className={`text-[9px] font-bold tracking-widest uppercase py-1.5 px-3.5 rounded-lg border select-none transition-all ${
                      invoiceFilterStatus === status
                        ? "bg-[#F5C542]/15 border-[#F5C542]/60 text-[#F5C542]"
                        : "bg-white/[0.01] border-white/5 text-slate-400 hover:text-white hover:border-white/10"
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>
            </div>

            {/* 2. REAL EMPTY STATES - INVOICES */}
            {filterInvoices.length === 0 ? (
              <div className="bg-[#0a142c]/25 border border-white/5 rounded-2xl py-12 px-6 text-center text-slate-450 space-y-3 font-light text-sm">
                No invoices are found. Create a new invoice to list it here.
              </div>
            ) : (
              <div className="bg-[#0a142c]/50 border border-white/5 rounded-2xl overflow-hidden overflow-x-auto scrollbar-none">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="border-b border-white/5 text-[9px] font-mono tracking-widest text-slate-450 uppercase bg-white/[0.01]">
                      <th className="py-4.5 px-6 font-bold">Invoice ID</th>
                      <th className="py-4.5 px-6 font-bold">Client</th>
                      <th className="py-4.5 px-6 font-bold">Issue Date</th>
                      <th className="py-4.5 px-6 font-bold">Net Total</th>
                      <th className="py-4.5 px-6 font-bold text-center">Status</th>
                      <th className="py-4.5 px-6 font-bold text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-xs text-slate-300">
                    {filterInvoices.map((inv) => {
                      const totals = calculateInvoiceTotals(inv);
                      const symbol = getCurrencySymbol(inv.currency);
                      const briefDesc = inv.items && inv.items.length > 0 
                        ? (inv.items.length === 1 ? inv.items[0].description : `${inv.items[0].description} (+${inv.items.length - 1} items)`)
                        : "General Service Segment";
                      return (
                        <tr key={inv.id} className="hover:bg-white/[0.01] transition-all">
                          <td className="py-4.5 px-6 font-mono text-xs font-bold text-white">{inv.invoiceNumber}</td>
                          <td className="py-4.5 px-6 font-sans">
                            <span className="font-semibold block text-slate-200">{inv.clientName}</span>
                            <span className="text-[10px] text-slate-400 font-light truncate max-w-sm block">{briefDesc}</span>
                          </td>
                          <td className="py-4.5 px-6 font-mono text-[11px] text-slate-405">{inv.issueDate}</td>
                          <td className="py-4.5 px-6 font-mono font-bold text-white">
                            {symbol}
                            {totals.total.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-4.5 px-6 text-center whitespace-nowrap">
                            <span className={`inline-block text-[9px] font-mono tracking-wider px-2.5 py-1 rounded font-extrabold uppercase border ${
                              inv.status === "paid" ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20" :
                              inv.status === "pending" ? "bg-[#F5C542]/10 text-[#F5C542] border-[#F5C542]/20" :
                              inv.status === "overdue" ? "bg-rose-500/10 text-rose-450 border-rose-550/20" :
                              "bg-slate-500/10 text-slate-400 border-slate-500/20"
                            }`}>
                              {inv.status}
                            </span>
                          </td>
                          <td className="py-4.5 px-6 text-right whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                id={`btn-edit-${inv.invoiceNumber.toLowerCase()}`}
                                onClick={() => startEditingInvoice(inv)}
                                className="p-1.5 rounded-lg text-sky-400 hover:bg-white/[0.04] transition-all cursor-pointer"
                                title="Edit Invoice Details"
                              >
                                <Pencil className="w-3.5 h-3.5" />
                              </button>
                              <button
                                id={`btn-duplicate-${inv.invoiceNumber.toLowerCase()}`}
                                onClick={() => duplicateInvoice(inv)}
                                className="p-1.5 rounded-lg text-emerald-400 hover:bg-white/[0.04] transition-all cursor-pointer"
                                title="Duplicate Invoice"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => {
                                  downloadPDFInvoice(inv);
                                }}
                                className="p-1.5 rounded-lg text-[#F5C542] hover:bg-white/[0.04] transition-all cursor-pointer"
                                title="Download PDF Invoice"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </button>
                              <button
                                onClick={() => deleteInvoice(inv.id)}
                                className="p-1.5 rounded-lg text-slate-500 hover:text-rose-400 hover:bg-white/[0.04] transition-all cursor-pointer"
                                title="Purge Record"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 3: CLIENTS PROFILE */}
        {activeTab === "clients" && (
          <div className="space-y-6 animate-fade-in text-left">
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4">
              <div>
                <h3 className="text-xl font-light text-white tracking-tight">Contracted Clients</h3>
                <p className="text-xs text-slate-450 mt-1">Register and manage corporate identities and primary settlement preferences.</p>
              </div>
              <button
                onClick={() => setShowAddClient(true)}
                className="bg-[#F5C542] hover:bg-[#ffeb99] text-[#050B1A] font-bold text-xs tracking-wider uppercase py-3.5 px-6 rounded-xl transition-all cursor-pointer flex items-center justify-center gap-2 select-none border border-[#F5C542]/20"
              >
                <Plus className="w-4 h-4 shrink-0" />
                Add Client Profile
              </button>
            </div>

            {/* Filter Search */}
            <div className="bg-[#0a142c]/50 border border-white/5 p-4 rounded-xl flex items-center gap-3">
              <Search className="w-4 h-4 text-slate-450 shrink-0" />
              <input
                type="text"
                value={clientSearch}
                onChange={(e) => setClientSearch(e.target.value)}
                placeholder="Search across corporate entity names or headquarter locations..."
                className="w-full bg-transparent text-sm focus:outline-none placeholder:text-slate-600 font-light border-none p-0 text-white"
              />
            </div>

            {/* 2. REAL EMPTY STATES - CLIENTS */}
            {filterClients.length === 0 ? (
              <div className="bg-[#0a142c]/25 border border-white/5 rounded-2xl py-12 px-6 text-center text-slate-450 space-y-3 font-light text-sm">
                No corporate entities are currently registered. Setup a client profile to initialize.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 font-sans">
                {filterClients.map((client) => (
                  <div key={client.id} className="bg-[#0a142c]/50 border border-white/5 rounded-2xl p-6 relative overflow-hidden transition-all hover:border-[#F5C542]/20 flex flex-col justify-between h-44 group">
                    <div className="absolute top-0 right-0 w-24 h-24 bg-gradient-to-br from-[#F5C542]/5 to-transparent rounded-full blur-2xl"></div>
                    
                    <div>
                      <div className="flex justify-between items-start gap-2">
                        <h4 className="text-sm font-semibold text-white tracking-tight line-clamp-1 group-hover:text-[#F5C542] transition-colors">{client.name}</h4>
                        <button
                          onClick={() => deleteClient(client.id)}
                          className="p-1 rounded bg-white/5 text-slate-400 hover:text-red-400 hover:bg-red-500/10 transition-all cursor-pointer"
                          title="Delete Client"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <p className="text-xs text-slate-400 font-light truncate mt-1">{client.email}</p>
                    </div>

                    <div className="space-y-2 border-t border-white/5 pt-3 mt-4">
                      <div className="flex justify-between text-[10px] font-mono text-slate-400 uppercase">
                        <span>Headquarters</span>
                        <span className="text-slate-300 font-medium">{client.location}</span>
                      </div>
                      <div className="flex justify-between text-[10px] font-mono text-slate-400 uppercase">
                        <span>Base Currency</span>
                        <span className="text-[#F5C542] shrink-0 font-bold">{client.currency}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* TAB 4: PAYMENTS */}
        {activeTab === "payments" && (
          <div className="space-y-6 animate-fade-in text-left">
            <div>
              <h3 className="text-xl font-light text-white tracking-tight font-sans">Cleared Deposits & Settled Funds</h3>
              <p className="text-xs text-slate-450 mt-1">Audit and organize direct bank wire receipts and escrow clearances.</p>
            </div>

            {/* 2. REAL EMPTY STATES - PAYMENTS */}
            {payments.length === 0 ? (
              <div className="bg-[#0a142c]/25 border border-white/5 rounded-2xl py-12 px-6 text-center text-slate-455 space-y-3 font-light text-sm font-sans">
                No escrow receipts recorded. Setting active invoice status flags to 'Paid' populates settlement entries instantly.
              </div>
            ) : (
              <div className="bg-[#0a142c]/50 border border-white/5 rounded-2xl overflow-hidden overflow-x-auto scrollbar-none font-sans">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="border-b border-white/5 text-[9px] font-mono tracking-widest text-slate-450 uppercase bg-white/[0.01]">
                      <th className="py-4.5 px-6 font-bold">Transaction Reference ID</th>
                      <th className="py-4.5 px-6 font-bold">Invoiced Source</th>
                      <th className="py-4.5 px-6 font-bold">Payment Method</th>
                      <th className="py-4.5 px-6 font-bold">Cleared Amount</th>
                      <th className="py-4.5 px-6 font-bold text-center">Status</th>
                      <th className="py-4.5 px-6 font-bold text-right">Settlement Date</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5 text-xs text-slate-300">
                    {payments.map((p) => (
                      <tr key={p.id} className="hover:bg-white/[0.01] transition-all">
                        <td className="py-4.5 px-6 font-mono text-slate-405">TXN-{p.id.split("-").pop()?.toUpperCase() || "PAY-A82"}</td>
                        <td className="py-4.5 px-6 font-semibold text-white">
                          <span>{p.clientName}</span>
                          <span className="text-[10px] text-slate-450 font-mono font-light block mt-0.5">{p.invoiceId}</span>
                        </td>
                        <td className="py-4.5 px-6 font-mono text-slate-400 text-xs">{p.method}</td>
                        <td className="py-4.5 px-6 font-mono font-bold text-white">${p.amount.toLocaleString()}</td>
                        <td className="py-4.5 px-6 text-center whitespace-nowrap">
                          <span className="inline-block text-[9px] font-mono tracking-wider px-2.5 py-1 rounded font-extrabold uppercase border bg-emerald-500/10 text-emerald-400 border-emerald-500/20">
                            {p.status}
                          </span>
                        </td>
                        <td className="py-4.5 px-6 font-mono text-right text-slate-450">{p.date}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* TAB 5: TEMPLATES */}
        {activeTab === "templates" && (
          <div className="space-y-6 animate-fade-in text-left">
            <div>
              <h3 className="text-xl font-light text-white tracking-tight">Luxury Template presets</h3>
              <p className="text-xs text-slate-400 mt-1">Review responsive invoice styles configured strictly to represent premium brand values.</p>
            </div>

            <div className="border border-white/5 rounded-3xl bg-[#0a142c]/35 relative overflow-hidden backdrop-blur-md p-1">
              <div className="absolute top-0 right-0 left-0 h-[2px] bg-gradient-to-r from-transparent via-[#F5C542]/30 to-transparent"></div>
              <TemplatesSection isDarkMode={isDarkMode} />
            </div>
          </div>
        )}

        {/* TAB 6: SETTINGS (TREASURY COMPLIANCE & RULES) */}
        {activeTab === "settings" && (
          <div className="space-y-6 animate-fade-in text-left max-w-2xl font-sans">
            <div>
              <h3 className="text-xl font-light text-white tracking-tight font-sans">Workspace Preferences</h3>
              <p className="text-xs text-slate-400 mt-1">Configure global invoicing rules, compliance flags, and secure connection indexes.</p>
            </div>

            <div className="bg-[#0a142c]/40 border border-white/5 rounded-2xl p-6 space-y-6">
              <div className="p-4 rounded-xl border border-[#F5C542]/20 bg-[#F5C542]/5 space-y-1.5 text-xs text-slate-300">
                <div className="flex items-center gap-1.5 text-[#F5C542] font-bold">
                  <Check className="w-4 h-4 text-[#F5C542]" />
                  <span>EU MOSS Regulation Active</span>
                </div>
                <p className="font-light text-[11px] leading-relaxed">VAT calculations inherit strict European Union Article Annex compliance rules for digital service rendering.</p>
              </div>

              <div className="space-y-4">
                <h4 className="text-xs font-semibold text-white uppercase tracking-wider font-mono">Platform Integrity Metadata</h4>
                
                <div className="grid grid-cols-1 gap-3 font-mono text-xs text-slate-350">
                  <div className="bg-[#050B1A] p-4 rounded-xl border border-white/5 space-y-1">
                    <p className="text-[10px] text-slate-555 uppercase tracking-widest font-bold">Account Identity</p>
                    <p className="text-white font-semibold">{userName}</p>
                  </div>
                  <div className="bg-[#050B1A] p-4 rounded-xl border border-white/5 space-y-1">
                    <p className="text-[10px] text-slate-555 uppercase tracking-widest font-bold">Secure Signed Identity Code</p>
                    <p className="text-white font-semibold">{user?.email}</p>
                  </div>
                  <div className="bg-[#050B1A] p-4 rounded-xl border border-white/5 space-y-1">
                    <p className="text-[10px] text-slate-555 uppercase tracking-widest font-bold">Cryptographic Key Index</p>
                    <p className="text-[9px] text-[#F5C542] break-all font-semibold select-all">SHA-256://fakt-auth-{user?.id?.substring(0, 16)}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

      </main>

      {/* POPUP: ADD CLIENT */}
      {showAddClient && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-6 font-sans">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md" onClick={() => setShowAddClient(false)}></div>
          <div className="relative z-10 w-full max-w-md bg-[#0a142c]/95 border border-white/10 rounded-3xl p-8 shadow-2xl backdrop-blur-xl animate-scale-up text-left">
            <h4 className="text-xl font-light text-white tracking-tight mb-2">Configure Corporate Client</h4>
            <p className="text-xs text-slate-450 mb-6 font-light">Set details for invoice dispatching and contact records.</p>

            <form onSubmit={handleAddClientSubmit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 font-semibold">Client Name</label>
                <input
                  type="text"
                  required
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="Enter client or corporation name"
                  className="w-full bg-[#050B1A]/50 border border-slate-800 text-white rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#F5C542]/40 transition-colors placeholder:text-slate-650 font-light"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 font-semibold">Destination Email</label>
                <input
                  type="email"
                  required
                  value={clientEmail}
                  onChange={(e) => setClientEmail(e.target.value)}
                  placeholder="e.g. accounts@client.com"
                  className="w-full bg-[#050B1A]/50 border border-slate-800 text-white rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#F5C542]/40 transition-colors placeholder:text-slate-650 font-light"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 font-semibold">Location / Headquarters</label>
                <input
                  type="text"
                  value={clientLocation}
                  onChange={(e) => setClientLocation(e.target.value)}
                  placeholder="e.g. London, UK"
                  className="w-full bg-[#050B1A]/50 border border-slate-800 text-white rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#F5C542]/40 transition-colors placeholder:text-slate-650 font-light"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 font-semibold">Payment Settlement Currency</label>
                <select
                  value={clientCurrency}
                  onChange={(e) => setClientCurrency(e.target.value)}
                  className="w-full bg-[#050B1A]/70 border border-slate-800 text-white rounded-xl py-3 px-4 text-sm focus:outline-none focus:border-[#F5C542]/40 transition-colors cursor-pointer text-white"
                >
                  <option value="USD">USD ($) - US Dollars</option>
                  <option value="EUR">EUR (€) - Euros</option>
                  <option value="GBP">GBP (£) - British Pounds</option>
                  <option value="JPY">JPY (¥) - Japanese Yen</option>
                </select>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowAddClient(false)}
                  className="w-1/2 border border-slate-800 hover:border-slate-700 text-slate-350 text-xs font-bold tracking-wider uppercase py-3.5 rounded-xl transition-all select-none cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="w-1/2 bg-[#F5C542] hover:bg-[#ffeb99] text-[#050B1A] font-bold text-xs tracking-wider uppercase py-3.5 rounded-xl transition-all cursor-pointer select-none border border-[#F5C542]/20"
                >
                  Save Entity
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* POPUP: ASSEMBLE DRAFT INVOICE */}
      {showAddInvoice && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 font-sans">
          <div className="absolute inset-0 bg-slate-950/80 backdrop-blur-md" onClick={() => setShowAddInvoice(false)}></div>
          <div className="relative z-10 w-full max-w-4xl h-full max-h-[90vh] bg-[#070E1F]/95 border border-white/10 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-xl animate-scale-up text-left flex flex-col overflow-hidden">
            
            {/* Header Area */}
            <div className="flex justify-between items-start border-b border-white/5 pb-4 shrink-0">
              <div>
                <h4 className="text-xl font-light text-white tracking-tight flex items-center gap-2">
                  <span>Invoice Generation Panel</span>
                  <span className="text-[10px] bg-[#F5C542]/10 text-[#F5C542] border border-[#F5C542]/20 font-mono py-0.5 px-2 rounded-full uppercase tracking-widest font-bold">FAKTURAS ENGINE</span>
                </h4>
                <p className="text-xs text-slate-400 mt-1">Configure billing details, taxes, and payment notes.</p>
              </div>
              <button 
                type="button" 
                onClick={() => setShowAddInvoice(false)}
                className="text-slate-400 hover:text-white transition-all text-sm font-mono tracking-widest uppercase bg-white/5 hover:bg-white/10 px-2.5 py-1 rounded"
              >
                ESC
              </button>
            </div>

            {/* Scrollable Form Body */}
            <form onSubmit={(e) => { e.preventDefault(); }} className="flex-1 overflow-y-auto pr-1 py-6 space-y-6 scrollbar-none text-slate-200">
              
              {/* SECTION 1 - CLIENT INFORMATION */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-white/5 pb-1">
                  <span className="text-[11px] font-mono tracking-widest text-[#F5C542] font-semibold">SECTION 1 — CUSTOMER ENTITY DETAILS</span>
                </div>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 font-semibold">Company Name</label>
                    <div className="flex gap-2">
                      <select
                        value={invClientName}
                        onChange={(e) => handleClientSelectionChange(e.target.value)}
                        className="w-1/2 bg-[#050B1A]/80 border border-slate-800 text-white rounded-xl py-2.5 px-3 text-sm focus:outline-none focus:border-[#F5C542]/40 transition-colors"
                      >
                        <option value="">-- Select Client --</option>
                        {clients.map(c => (
                          <option key={c.id} value={c.name}>{c.name}</option>
                        ))}
                      </select>
                      <input
                        type="text"
                        required
                        placeholder="Or input custom company name..."
                        value={invClientName}
                        onChange={(e) => setInvClientName(e.target.value)}
                        className="w-1/2 bg-[#050B1A]/50 border border-slate-800 text-white rounded-xl py-2.5 px-3 text-xs focus:outline-none focus:border-[#F5C542]/40 transition-colors placeholder:text-slate-600"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 font-semibold">Client Email</label>
                    <input
                      type="email"
                      required
                      placeholder="client@corporate-entity.com"
                      value={invClientEmail}
                      onChange={(e) => setInvClientEmail(e.target.value)}
                      className="w-full bg-[#050B1A]/50 border border-slate-800 text-white rounded-xl py-2.5 px-3 text-xs focus:outline-none focus:border-[#F5C542]/40 transition-colors placeholder:text-slate-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 font-semibold">Client Address</label>
                    <input
                      type="text"
                      placeholder="e.g. 104 Enterprise Rd, Suite 4B, Amsterdam"
                      value={invClientAddress}
                      onChange={(e) => setInvClientAddress(e.target.value)}
                      className="w-full bg-[#050B1A]/50 border border-slate-800 text-white rounded-xl py-2.5 px-3 text-xs focus:outline-none focus:border-[#F5C542]/40 transition-colors font-sans placeholder:text-slate-655"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 font-semibold">Client Country</label>
                    <input
                      type="text"
                      placeholder="e.g. Netherlands"
                      value={invClientCountry}
                      onChange={(e) => setInvClientCountry(e.target.value)}
                      className="w-full bg-[#050B1A]/50 border border-slate-800 text-white rounded-xl py-2.5 px-3 text-xs focus:outline-none focus:border-[#F5C542]/40 transition-colors placeholder:text-slate-655"
                    />
                  </div>
                </div>
              </div>


              {/* SECTION 2 - INVOICE DETAILS */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-white/5 pb-1">
                  <span className="text-[11px] font-mono tracking-widest text-[#F5C542] font-semibold">SECTION 2 — GENERAL TRACKING SPECIFICATION</span>
                </div>

                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 font-semibold">Invoice Number</label>
                    <input
                      type="text"
                      required
                      value={invNum}
                      onChange={(e) => setInvNum(e.target.value)}
                      className="w-full bg-[#050B1A]/50 border border-slate-800 text-white rounded-xl py-2.5 px-3 text-xs focus:outline-none focus:border-[#F5C542]/40 transition-colors font-mono font-bold"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 font-semibold">Issue Date</label>
                    <input
                      type="date"
                      required
                      value={invIssueDate}
                      onChange={(e) => setInvIssueDate(e.target.value)}
                      className="w-full bg-[#050B1A]/50 border border-slate-800 text-white rounded-xl py-2.5 px-3 text-xs focus:outline-none focus:border-[#F5C542]/40 transition-colors font-mono cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 font-semibold">Due Date</label>
                    <input
                      type="date"
                      required
                      value={invDueDate}
                      onChange={(e) => setInvDueDate(e.target.value)}
                      className="w-full bg-[#050B1A]/50 border border-slate-800 text-white rounded-xl py-2.5 px-3 text-xs focus:outline-none focus:border-[#F5C542]/40 transition-colors font-mono cursor-pointer"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 font-semibold">Settlement Currency</label>
                    <select
                      value={invCurrency}
                      onChange={(e) => setInvCurrency(e.target.value)}
                      className="w-full bg-[#050B1A]/80 border border-slate-800 text-white rounded-xl py-2.5 px-3 text-xs focus:outline-none focus:border-[#F5C542]/40 transition-colors cursor-pointer text-white"
                    >
                      <option value="USD">USD ($)</option>
                      <option value="EUR">EUR (€)</option>
                      <option value="GBP">GBP (£)</option>
                      <option value="JPY">JPY (¥)</option>
                    </select>
                  </div>

                  <div className="col-span-2 lg:col-span-1 space-y-1.5">
                    <label className="block text-[10px] font-mono uppercase tracking-widest text-[#F5B942] font-black">Visual Template Preset</label>
                    <select
                      value={invTemplate}
                      onChange={(e) => setInvTemplate(e.target.value)}
                      className="w-full bg-[#050B1A]/80 border border-[#F5B942]/30 text-[#F5B942] rounded-xl py-2.5 px-3 text-xs focus:outline-none focus:border-[#F5C542]/50 transition-colors cursor-pointer font-bold"
                    >
                      <option value="Modern">Fakturas Modern (Default)</option>
                      <option value="Executive">Fakturas Executive (Dark Navy & Gold)</option>
                      <option value="Minimal">Fakturas Minimal (Minimalist)</option>
                    </select>
                  </div>
                </div>
              </div>


              {/* SECTION 3 - SERVICES / PRODUCTS */}
              <div className="space-y-3">
                <div className="flex items-center justify-between border-b border-white/5 pb-1">
                  <span className="text-[11px] font-mono tracking-widest text-[#F5C542] font-semibold">SECTION 3 — BILLING ITEMS & SERVICES</span>
                  <button
                    type="button"
                    onClick={handleAddLineItemRow}
                    className="text-[9px] font-mono tracking-widest uppercase bg-[#F5C542]/10 hover:bg-[#F5C542]/20 text-[#F5C542] border border-[#F5C542]/25 py-1 px-3 rounded-md transition-all flex items-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3 h-3" /> Add Service Row
                  </button>
                </div>

                <div className="space-y-2 border border-white/5 rounded-2xl p-4 bg-[#050B1A]/35 overflow-x-auto">
                  <table className="w-full text-left border-collapse min-w-[600px] text-xs">
                    <thead>
                      <tr className="border-b border-white/5 text-[9px] font-mono tracking-widest text-slate-405 uppercase pb-2">
                        <th className="py-2 pr-4 font-bold">Line Description</th>
                        <th className="py-2 px-3 font-bold w-16">Quantity</th>
                        <th className="py-2 px-3 font-bold w-28">Unit Price</th>
                        <th className="py-2 px-3 font-bold w-20">Tax %</th>
                        <th className="py-2 px-3 font-bold w-24">Line Total</th>
                        <th className="py-2 pl-3 font-bold w-12 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.03]">
                      {invItems.map((item, index) => {
                        const lineSub = (item.quantity ?? 1) * (item.unitPrice ?? 0);
                        const lineTotal = lineSub + (lineSub * ((item.taxRate ?? 0) / 100));
                        return (
                          <tr key={index} className="align-middle group">
                            <td className="py-3 pr-3 text-left">
                              <input
                                type="text"
                                required
                                placeholder="e.g. Consulting & Development Services"
                                value={item.description}
                                onChange={(e) => handleLineItemFieldChange(index, "description", e.target.value)}
                                className="w-full bg-[#050B1A]/30 border border-slate-900 focus:border-[#F5C542]/30 text-slate-200 placeholder:text-slate-700 text-xs rounded-lg p-2 focus:outline-none transition-all"
                              />
                            </td>
                            <td className="py-3 px-2">
                              <input
                                type="number"
                                min="1"
                                required
                                value={item.quantity}
                                onChange={(e) => handleLineItemFieldChange(index, "quantity", Number(e.target.value))}
                                className="w-full bg-[#050B1A]/30 border border-slate-900 text-white text-xs rounded-lg p-2 text-center focus:outline-none font-mono focus:border-[#F5C542]/30"
                              />
                            </td>
                            <td className="py-3 px-2">
                              <div className="relative">
                                <span className="absolute left-2.5 top-2 text-[10px] font-mono text-slate-500">{getCurrencySymbol(invCurrency)}</span>
                                <input
                                  type="number"
                                  min="0"
                                  step="0.01"
                                  required
                                  value={item.unitPrice}
                                  onChange={(e) => handleLineItemFieldChange(index, "unitPrice", Number(e.target.value))}
                                  className="w-full bg-[#050B1A]/30 border border-slate-900 text-white text-xs rounded-lg pl-6 pr-2 py-2 focus:outline-none font-mono focus:border-[#F5C542]/30"
                                />
                              </div>
                            </td>
                            <td className="py-3 px-2">
                              <select
                                value={item.taxRate ?? 0}
                                onChange={(e) => handleLineItemFieldChange(index, "taxRate", Number(e.target.value))}
                                className="w-full bg-[#050B1A]/40 border border-slate-900 text-white text-[11px] rounded-lg p-2 focus:outline-none font-mono cursor-pointer"
                              >
                                <option value="0">0%</option>
                                <option value="5">5%</option>
                                <option value="12">12%</option>
                                <option value="19">19% (VAT)</option>
                                <option value="20">20%</option>
                              </select>
                            </td>
                            <td className="py-3 px-2 font-mono font-bold text-slate-100 align-middle">
                              {getCurrencySymbol(invCurrency)}
                              {lineTotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                            </td>
                            <td className="py-3 pl-2 text-right">
                              <button
                                type="button"
                                disabled={invItems.length <= 1}
                                onClick={() => handleRemoveLineItemRow(index)}
                                className={`p-1.5 rounded-md text-slate-500 hover:text-red-400 hover:bg-white/5 transition-colors cursor-pointer ${
                                  invItems.length <= 1 ? "opacity-30 cursor-not-allowed" : ""
                                }`}
                                title="Remove row item"
                              >
                                <Trash2 className="w-4 h-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>


              {/* SECTION 4 - SUMMARY */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-white/5 pb-1">
                  <span className="text-[11px] font-mono tracking-widest text-[#F5C542] font-semibold">SECTION 4 — INVOICE SUMMARY & TOTALS</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-[#050B1A]/50 border border-white/5 rounded-2xl p-4 flex flex-col justify-center text-xs text-slate-400 space-y-1">
                    <span>Invoice subtotal and total calculated dynamically.</span>
                    <span>Ensures accurate billing arithmetic conforming to standard tax specifications.</span>
                  </div>

                  <div className="bg-[#050B1A]/80 border border-slate-800 rounded-2xl p-5 space-y-2 text-xs">
                    <div className="flex items-center justify-between text-slate-400">
                      <span>Subtotal excluding Tax</span>
                      <span className="font-mono font-semibold">
                        {getCurrencySymbol(invCurrency)}
                        {formSubtotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    <div className="flex items-center justify-between text-slate-400">
                      <span>General Liability Tax Sum</span>
                      <span className="font-mono font-semibold text-[#F5C542]">
                        +{getCurrencySymbol(invCurrency)}
                        {formTaxAmount.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </span>
                    </div>

                    <div className="border-t border-slate-800/85 my-2 pt-2 flex items-center justify-between text-white">
                      <span className="font-bold">Grand Settled Billable Total</span>
                      <span className="font-mono font-extrabold text-[#F5C542] text-sm">
                        {getCurrencySymbol(invCurrency)}
                        {formGrandTotal.toLocaleString("en-US", { minimumFractionDigits: 2 })}
                      </span>
                    </div>
                  </div>
                </div>
              </div>


              {/* SECTION 5 - NOTES & POLICIES */}
              <div className="space-y-4">
                <div className="flex items-center gap-2 border-b border-white/5 pb-1">
                  <span className="text-[11px] font-mono tracking-widest text-[#F5C542] font-semibold">SECTION 5 — REMITTANCE DIRECTIONS & LEGAL TERMS</span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 font-semibold">Remittance Directions / Payment Notes</label>
                    <textarea
                      rows={3}
                      value={invPaymentNotes}
                      onChange={(e) => setInvPaymentNotes(e.target.value)}
                      className="w-full bg-[#050B1A]/50 border border-slate-800 focus:border-[#F5C542]/30 text-white text-xs rounded-xl p-3 focus:outline-none focus:ring-0 font-sans resize-none leading-relaxed"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="block text-[10px] font-mono uppercase tracking-widest text-slate-400 font-semibold">Compliance B2B Terms & Conditions</label>
                    <textarea
                      rows={3}
                      value={invTerms}
                      onChange={(e) => setInvTerms(e.target.value)}
                      className="w-full bg-[#050B1A]/50 border border-slate-800 focus:border-[#F5C542]/30 text-white text-xs rounded-xl p-3 focus:outline-none focus:ring-0 font-sans resize-none leading-relaxed"
                    />
                  </div>
                </div>
              </div>

            </form>

            {/* SECTION 6 - ACTIONS BAR */}
            <div className="border-t border-white/5 pt-6 flex flex-wrap gap-3 shrink-0 uppercase tracking-wider font-mono text-[10px] justify-between items-center">
              <div>
                <button
                  type="button"
                  onClick={() => setShowAddInvoice(false)}
                  className="px-5 py-3.5 bg-white/5 hover:bg-white/10 text-slate-100 rounded-xl transition-all cursor-pointer font-bold select-none border border-white/5 uppercase"
                >
                  Cancel
                </button>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => saveInvoiceToStore("draft", false)}
                  className="px-5 py-3.5 border border-slate-800 hover:border-[#F5C542]/30 text-[#F5C542] rounded-xl transition-all cursor-pointer font-bold select-none uppercase"
                >
                  Save Draft
                </button>

                <button
                  type="button"
                  onClick={() => saveInvoiceToStore("pending", false)}
                  className="px-5 py-3.5 bg-transparent hover:bg-white/[0.02] border border-white/10 text-slate-200 rounded-xl transition-all cursor-pointer font-bold select-none uppercase"
                >
                  Send Invoice
                </button>

                <button
                  type="button"
                  onClick={() => saveInvoiceToStore("pending", true)}
                  className="px-6 py-3.5 bg-[#F5C542] hover:bg-[#ffeb99] text-[#050B1A] rounded-xl transition-all cursor-pointer font-extrabold select-none border border-[#F5C542]/20 flex items-center gap-1.5 uppercase tracking-wide"
                >
                  <Download className="w-3.5 h-3.5 shrink-0 stroke-[2.5]" />
                  Generate PDF
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

    </div>
  );
}
