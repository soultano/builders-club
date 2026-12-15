/**
 * ADMIN RESOURCE REGISTRY — declarative CRUD for every major entity.
 * One config → list (search / filter / sort / pagination / date range),
 * CSV export, create/edit form with Zod validation, guarded delete, audit log.
 *
 * To add an entity to the admin: add a ResourceConfig here. Nothing else.
 * Financial ledger rows are deliberately NOT generic (append-only rules) —
 * see src/app/(admin)/admin/financials.
 */
import type { Permission } from "@/lib/permissions";

export type FieldType = "text" | "textarea" | "number" | "money" | "date" | "datetime" | "select" | "boolean" | "relation" | "json" | "url" | "email";

export type FieldConfig = {
  name: string;
  label: string;
  type: FieldType;
  required?: boolean;
  options?: readonly string[]; // for select (enum values)
  relation?: { resource: string; model: string; labelField: string; where?: Record<string, unknown> };
  list?: boolean; // show in list table
  searchable?: boolean;
  filterable?: boolean;
  readOnly?: boolean; // shown in form, not editable
  hideInForm?: boolean;
  help?: string;
  defaultValue?: string | number | boolean;
  /** DB column is NOT NULL (has a DB default): an empty input keeps the current value instead of nulling it. */
  notNull?: boolean;
};

export type ResourceConfig = {
  key: string; // url segment: /admin/<key>
  model: string; // prisma delegate name
  title: string;
  singular: string;
  section: string; // sidebar group
  read: Permission;
  write: Permission;
  remove?: Permission; // omit to disable delete
  fields: FieldConfig[];
  dateField?: string; // for date-range filter
  defaultSort: { field: string; dir: "asc" | "desc" };
  labelField: string;
  description?: string;
  /** Hook name implemented in hooks.ts (server-side derivations/validation). */
  hook?: "goalContribution" | "projectStatus" | "orderStatus" | "advertisingOrder" | "invoiceNumber";
};

const PROJECT_STATUS = ["IDEA", "DEVELOPMENT", "ACTIVE", "PAUSED", "ARCHIVED", "SOLD"] as const;
const PROJECT_KIND = ["DIGITAL_PRODUCT", "TELEGRAM_APP", "WEBSITE", "GAME", "MEDIA_ASSET", "AGENCY_SERVICE", "EDUCATION", "EXPERIMENT", "OTHER"] as const;
const VISIBILITY = ["PUBLIC", "UNLISTED", "PRIVATE"] as const;
const DISCLOSURE = ["FULL", "AGGREGATED", "PRIVATE"] as const;
const ORDER_STATUS = ["INQUIRY", "QUOTED", "CONFIRMED", "IN_PROGRESS", "DELIVERED", "COMPLETED", "CANCELLED"] as const;
const CURRENCIES = ["UZS", "USD", "EUR", "RUB", "USDT"] as const;
const rel = (resource: string, model: string, labelField = "name", where?: Record<string, unknown>) => ({ resource, model, labelField, where });

export const RESOURCES: ResourceConfig[] = [
  {
    key: "projects", model: "project", title: "Projects", singular: "Project", section: "Portfolio",
    read: "projects.read", write: "projects.write", remove: "projects.delete", labelField: "name",
    defaultSort: { field: "sortOrder", dir: "asc" }, dateField: "launchDate", hook: "projectStatus",
    fields: [
      { name: "name", label: "Name", type: "text", required: true, list: true, searchable: true },
      { name: "slug", label: "Slug", type: "text", required: true, list: true, searchable: true, help: "URL id, lowercase-with-dashes" },
      { name: "tagline", label: "Tagline", type: "text" },
      { name: "description", label: "Description", type: "textarea" },
      { name: "kind", label: "Kind", type: "select", options: PROJECT_KIND, required: true, list: true, filterable: true },
      { name: "categoryId", label: "Category", type: "relation", relation: rel("project-categories", "projectCategory") },
      { name: "status", label: "Status", type: "select", options: PROJECT_STATUS, required: true, list: true, filterable: true },
      { name: "launchDate", label: "Launch date", type: "date", list: true },
      { name: "websiteUrl", label: "Website", type: "url" },
      { name: "ownerId", label: "Owner", type: "relation", relation: rel("users", "user") },
      { name: "revenueModel", label: "Revenue model", type: "text" },
      { name: "visibility", label: "Public visibility", type: "select", options: VISIBILITY, required: true, list: true, filterable: true },
      { name: "financialDisclosure", label: "Financial disclosure", type: "select", options: DISCLOSURE, required: true, list: true, filterable: true },
      { name: "isFeatured", label: "Featured on homepage", type: "boolean" },
      { name: "sortOrder", label: "Sort order", type: "number", notNull: true },
      { name: "isDemo", label: "Demo data", type: "boolean", list: true, filterable: true },
    ],
  },
  {
    key: "project-categories", model: "projectCategory", title: "Project categories", singular: "Category", section: "Portfolio",
    read: "projects.read", write: "projects.write", remove: "projects.delete", labelField: "name", defaultSort: { field: "sortOrder", dir: "asc" },
    fields: [
      { name: "name", label: "Name", type: "text", required: true, list: true, searchable: true },
      { name: "slug", label: "Slug", type: "text", required: true, list: true },
      { name: "sortOrder", label: "Sort order", type: "number", list: true, notNull: true },
    ],
  },
  {
    key: "project-links", model: "projectLink", title: "Project links & social accounts", singular: "Link", section: "Portfolio",
    read: "projects.read", write: "projects.write", remove: "projects.write", labelField: "url", defaultSort: { field: "type", dir: "asc" },
    fields: [
      { name: "projectId", label: "Project", type: "relation", relation: rel("projects", "project"), required: true, list: true, filterable: true },
      { name: "type", label: "Type", type: "select", options: ["website", "telegram", "instagram", "youtube", "tiktok", "github", "app", "other"], required: true, list: true, filterable: true },
      { name: "label", label: "Label", type: "text" },
      { name: "url", label: "URL", type: "url", required: true, list: true, searchable: true },
      { name: "isPublic", label: "Public", type: "boolean", list: true, defaultValue: true },
    ],
  },
  {
    key: "project-metrics", model: "projectMetric", title: "Project metrics", singular: "Metric", section: "Portfolio",
    description: "Users, active users, audience… Manual entries are UNVERIFIED until verified.",
    read: "projects.read", write: "projects.write", remove: "projects.write", labelField: "metricKey", dateField: "recordedAt", defaultSort: { field: "recordedAt", dir: "desc" },
    fields: [
      { name: "projectId", label: "Project", type: "relation", relation: rel("projects", "project"), required: true, list: true, filterable: true },
      { name: "metricKey", label: "Metric", type: "select", options: ["users", "active_users", "audience", "downloads", "paying_users"], required: true, list: true, filterable: true },
      { name: "value", label: "Value", type: "number", required: true, list: true },
      { name: "recordedAt", label: "Date", type: "date", required: true, list: true },
      { name: "source", label: "Source", type: "text", required: true, list: true, defaultValue: "manual", notNull: true },
      { name: "verification", label: "Verification", type: "select", options: ["UNVERIFIED", "VERIFIED", "REJECTED"], list: true, filterable: true, notNull: true },
      { name: "isPublic", label: "Public", type: "boolean", list: true },
    ],
  },
  {
    key: "goals", model: "goal", title: "Goals", singular: "Goal", section: "Goals",
    read: "goals.read", write: "goals.write", remove: "goals.write", labelField: "title", defaultSort: { field: "sortOrder", dir: "asc" },
    fields: [
      { name: "code", label: "Code", type: "text", list: true },
      { name: "title", label: "Title", type: "text", required: true, list: true, searchable: true },
      { name: "slug", label: "Slug", type: "text", required: true },
      { name: "description", label: "Description", type: "textarea" },
      { name: "categoryId", label: "Category", type: "relation", relation: rel("goal-categories", "goalCategory") },
      { name: "targetAmount", label: "Target amount", type: "money", required: true, list: true },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES, required: true, list: true },
      { name: "startDate", label: "Start date", type: "date" },
      { name: "targetDate", label: "Target date", type: "date" },
      { name: "status", label: "Status", type: "select", options: ["ACTIVE", "COMPLETED", "PAUSED", "CANCELLED"], required: true, list: true, filterable: true },
      { name: "isPublic", label: "Public", type: "boolean", list: true },
      { name: "showContributions", label: "Show contributions publicly", type: "boolean" },
      { name: "sortOrder", label: "Sort order", type: "number", notNull: true },
    ],
  },
  {
    key: "goal-contributions", model: "goalContribution", title: "Goal contributions", singular: "Contribution", section: "Goals",
    description: "Business revenue / savings must reference a ledger row; donations must reference a donation. Each source row can back only one contribution (no double counting).",
    read: "goals.read", write: "goals.write", remove: "goals.write", labelField: "id", dateField: "contributedAt", defaultSort: { field: "contributedAt", dir: "desc" }, hook: "goalContribution",
    fields: [
      { name: "goalId", label: "Goal", type: "relation", relation: rel("goals", "goal", "title"), required: true, list: true, filterable: true },
      { name: "source", label: "Source", type: "select", options: ["BUSINESS_REVENUE", "FOUNDER", "EXTERNAL_DONATION", "SAVINGS_ALLOCATION"], required: true, list: true, filterable: true, notNull: true },
      { name: "amount", label: "Amount (original)", type: "money", required: true, list: true },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES, required: true, list: true },
      { name: "exchangeRate", label: "Rate → goal currency", type: "money", readOnly: true, list: false, help: "Filled automatically from exchange_rates" },
      { name: "amountGoalCurrency", label: "Amount in goal currency", type: "money", readOnly: true, list: true },
      { name: "contributedAt", label: "Date", type: "datetime", required: true, list: true },
      { name: "transactionId", label: "Ledger transaction ID", type: "text", help: "Required for BUSINESS_REVENUE / SAVINGS_ALLOCATION" },
      { name: "donationId", label: "Donation ID", type: "text", help: "Required for EXTERNAL_DONATION" },
      { name: "verification", label: "Verification", type: "select", options: ["UNVERIFIED", "VERIFIED", "REJECTED"], list: true, filterable: true, notNull: true },
      { name: "note", label: "Note", type: "textarea" },
    ],
  },
  {
    key: "goal-milestones", model: "goalMilestone", title: "Goal milestones", singular: "Milestone", section: "Goals",
    read: "goals.read", write: "goals.write", remove: "goals.write", labelField: "title", defaultSort: { field: "sortOrder", dir: "asc" },
    fields: [
      { name: "goalId", label: "Goal", type: "relation", relation: rel("goals", "goal", "title"), required: true, list: true, filterable: true },
      { name: "title", label: "Title", type: "text", required: true, list: true },
      { name: "targetAmount", label: "Target amount", type: "money", required: true, list: true },
      { name: "reachedAt", label: "Reached at", type: "date", list: true },
      { name: "sortOrder", label: "Sort", type: "number", notNull: true },
    ],
  },
  { key: "goal-categories", model: "goalCategory", title: "Goal categories", singular: "Category", section: "Goals", read: "goals.read", write: "goals.write", remove: "goals.write", labelField: "name", defaultSort: { field: "name", dir: "asc" }, fields: [{ name: "name", label: "Name", type: "text", required: true, list: true }, { name: "slug", label: "Slug", type: "text", required: true, list: true }] },
  {
    key: "media", model: "mediaChannel", title: "Media channels", singular: "Channel", section: "Media & Ads",
    read: "media.read", write: "media.write", remove: "media.write", labelField: "name", defaultSort: { field: "name", dir: "asc" },
    fields: [
      { name: "name", label: "Name", type: "text", required: true, list: true, searchable: true },
      { name: "slug", label: "Slug", type: "text", required: true },
      { name: "platformId", label: "Platform", type: "relation", relation: rel("media-platforms", "mediaPlatform"), required: true, list: true, filterable: true },
      { name: "projectId", label: "Project", type: "relation", relation: rel("projects", "project") },
      { name: "handle", label: "Handle", type: "text", list: true, searchable: true },
      { name: "url", label: "URL", type: "url" },
      { name: "externalId", label: "Platform channel ID", type: "text" },
      { name: "language", label: "Language", type: "text" },
      { name: "topic", label: "Topic", type: "text" },
      { name: "visibility", label: "Visibility", type: "select", options: VISIBILITY, required: true, list: true, filterable: true },
      { name: "acceptsAds", label: "Accepts ads", type: "boolean", list: true },
      { name: "isDemo", label: "Demo", type: "boolean", list: true, filterable: true },
    ],
  },
  { key: "media-platforms", model: "mediaPlatform", title: "Media platforms", singular: "Platform", section: "Media & Ads", read: "media.read", write: "settings.write", labelField: "name", defaultSort: { field: "name", dir: "asc" }, fields: [{ name: "name", label: "Name", type: "text", required: true, list: true }, { name: "code", label: "Code", type: "select", options: ["YOUTUBE", "INSTAGRAM", "TELEGRAM", "TIKTOK", "WEBSITE", "ONLINE_MAGAZINE", "OTHER"], required: true, list: true }] },
  {
    key: "media-metrics", model: "mediaMetric", title: "Channel metrics", singular: "Metric snapshot", section: "Media & Ads",
    read: "media.read", write: "media.write", remove: "media.write", labelField: "id", dateField: "date", defaultSort: { field: "date", dir: "desc" },
    fields: [
      { name: "channelId", label: "Channel", type: "relation", relation: rel("media", "mediaChannel"), required: true, list: true, filterable: true },
      { name: "date", label: "Date", type: "date", required: true, list: true },
      { name: "followers", label: "Followers", type: "number", list: true },
      { name: "subscribers", label: "Subscribers", type: "number", list: true },
      { name: "views", label: "Views", type: "number", list: true },
      { name: "reach", label: "Reach", type: "number" },
      { name: "engagementRate", label: "Engagement rate (0–1)", type: "money" },
      { name: "averageViews", label: "Average views", type: "number", list: true },
      { name: "revenue", label: "Revenue", type: "money" },
      { name: "revenueCurrency", label: "Revenue currency", type: "select", options: CURRENCIES },
      { name: "adPrice", label: "Ad price", type: "money" },
      { name: "adPriceCurrency", label: "Ad price currency", type: "select", options: CURRENCIES },
      { name: "source", label: "Source", type: "text", required: true, list: true, defaultValue: "manual", notNull: true },
    ],
  },
  {
    key: "advertising", model: "advertisingInventory", title: "Advertising inventory", singular: "Ad format", section: "Media & Ads",
    read: "advertising.read", write: "advertising.write", remove: "advertising.write", labelField: "title", defaultSort: { field: "title", dir: "asc" },
    fields: [
      { name: "channelId", label: "Channel", type: "relation", relation: rel("media", "mediaChannel"), required: true, list: true, filterable: true },
      { name: "format", label: "Format", type: "text", required: true, list: true, help: "post, story, integration, pinned_24h, banner…" },
      { name: "title", label: "Title", type: "text", required: true, list: true, searchable: true },
      { name: "description", label: "Description", type: "textarea" },
      { name: "isActive", label: "Active", type: "boolean", list: true, defaultValue: true },
    ],
  },
  {
    key: "advertising-rates", model: "advertisingRate", title: "Advertising rates & packages", singular: "Rate", section: "Media & Ads",
    read: "advertising.read", write: "advertising.write", remove: "advertising.write", labelField: "id", defaultSort: { field: "validFrom", dir: "desc" },
    fields: [
      { name: "inventoryId", label: "Ad format", type: "relation", relation: rel("advertising", "advertisingInventory", "title"), required: true, list: true, filterable: true },
      { name: "price", label: "Price", type: "money", required: true, list: true },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES, required: true, list: true },
      { name: "packageName", label: "Discount package", type: "text", list: true },
      { name: "minQuantity", label: "Min quantity", type: "number", notNull: true },
      { name: "discountPercent", label: "Discount %", type: "money", notNull: true },
      { name: "validFrom", label: "Valid from", type: "date", list: true, notNull: true },
      { name: "validTo", label: "Valid to", type: "date" },
    ],
  },
  {
    key: "advertising-orders", model: "advertisingOrder", title: "Advertising orders", singular: "Ad order", section: "Media & Ads",
    description: "Inquiry-based. No automated booking or payment capture.",
    read: "advertising.read", write: "advertising.write", remove: "advertising.write", labelField: "trackingCode", dateField: "createdAt", defaultSort: { field: "createdAt", dir: "desc" }, hook: "orderStatus",
    fields: [
      { name: "trackingCode", label: "Tracking code", type: "text", list: true, searchable: true, readOnly: true },
      { name: "inventoryId", label: "Ad format", type: "relation", relation: rel("advertising", "advertisingInventory", "title"), list: true },
      { name: "clientId", label: "Client", type: "relation", relation: rel("clients", "client") },
      { name: "contactName", label: "Contact name", type: "text", required: true, list: true, searchable: true },
      { name: "contactEmail", label: "Email", type: "email", searchable: true },
      { name: "contactPhone", label: "Phone", type: "text" },
      { name: "contactTelegram", label: "Telegram", type: "text" },
      { name: "desiredDate", label: "Desired date", type: "date", list: true },
      { name: "quantity", label: "Quantity", type: "number", notNull: true },
      { name: "budget", label: "Budget", type: "money" },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES },
      { name: "quotedPrice", label: "Quoted price", type: "money", list: true },
      { name: "status", label: "Status", type: "select", options: ORDER_STATUS, required: true, list: true, filterable: true },
      { name: "message", label: "Message", type: "textarea" },
      { name: "createdAt", label: "Created", type: "datetime", list: true, hideInForm: true },
    ],
  },
  {
    key: "services", model: "service", title: "Services", singular: "Service", section: "Clients & Services",
    read: "services.read", write: "services.write", remove: "services.write", labelField: "name", defaultSort: { field: "sortOrder", dir: "asc" },
    fields: [
      { name: "name", label: "Name", type: "text", required: true, list: true, searchable: true },
      { name: "slug", label: "Slug", type: "text", required: true, list: true },
      { name: "category", label: "Category", type: "select", options: ["marketing", "development", "design", "consulting"], list: true, filterable: true },
      { name: "summary", label: "Summary", type: "text" },
      { name: "description", label: "Description", type: "textarea" },
      { name: "isPublic", label: "Public", type: "boolean", list: true, defaultValue: true },
      { name: "sortOrder", label: "Sort order", type: "number", notNull: true },
    ],
  },
  {
    key: "service-packages", model: "servicePackage", title: "Service packages", singular: "Package", section: "Clients & Services",
    read: "services.read", write: "services.write", remove: "services.write", labelField: "name", defaultSort: { field: "name", dir: "asc" },
    fields: [
      { name: "serviceId", label: "Service", type: "relation", relation: rel("services", "service"), required: true, list: true, filterable: true },
      { name: "name", label: "Name", type: "text", required: true, list: true },
      { name: "price", label: "Price (empty = on request)", type: "money", list: true },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES, list: true },
      { name: "features", label: "Features (JSON array of strings)", type: "json" },
      { name: "isActive", label: "Active", type: "boolean", list: true, defaultValue: true },
    ],
  },
  {
    key: "clients", model: "client", title: "Clients", singular: "Client", section: "Clients & Services",
    description: "Client names are private and never published automatically.",
    read: "services.read", write: "services.write", remove: "services.write", labelField: "name", dateField: "createdAt", defaultSort: { field: "createdAt", dir: "desc" },
    fields: [
      { name: "name", label: "Name", type: "text", required: true, list: true, searchable: true },
      { name: "company", label: "Company", type: "text", list: true, searchable: true },
      { name: "email", label: "Email", type: "email", list: true, searchable: true },
      { name: "phone", label: "Phone", type: "text" },
      { name: "telegram", label: "Telegram", type: "text" },
      { name: "notes", label: "Notes", type: "textarea" },
      { name: "publicConsent", label: "May be shown publicly as reference", type: "boolean" },
      { name: "createdAt", label: "Created", type: "datetime", list: true, hideInForm: true },
    ],
  },
  {
    key: "leads", model: "lead", title: "Leads", singular: "Lead", section: "Clients & Services",
    read: "services.read", write: "services.write", remove: "services.write", labelField: "name", dateField: "createdAt", defaultSort: { field: "createdAt", dir: "desc" },
    fields: [
      { name: "name", label: "Name", type: "text", required: true, list: true, searchable: true },
      { name: "email", label: "Email", type: "email", list: true, searchable: true },
      { name: "phone", label: "Phone", type: "text" },
      { name: "telegram", label: "Telegram", type: "text" },
      { name: "source", label: "Source", type: "text", list: true, filterable: true, notNull: true },
      { name: "topic", label: "Topic", type: "text" },
      { name: "message", label: "Message", type: "textarea" },
      { name: "serviceId", label: "Service", type: "relation", relation: rel("services", "service") },
      { name: "clientId", label: "Converted to client", type: "relation", relation: rel("clients", "client") },
      { name: "status", label: "Status", type: "select", options: ["NEW", "CONTACTED", "QUALIFIED", "WON", "LOST"], required: true, list: true, filterable: true },
      { name: "createdAt", label: "Created", type: "datetime", list: true, hideInForm: true },
    ],
  },
  {
    key: "orders", model: "serviceOrder", title: "Service orders", singular: "Order", section: "Clients & Services",
    read: "services.read", write: "services.write", remove: "services.write", labelField: "title", dateField: "createdAt", defaultSort: { field: "createdAt", dir: "desc" }, hook: "orderStatus",
    fields: [
      { name: "title", label: "Title", type: "text", required: true, list: true, searchable: true },
      { name: "clientId", label: "Client", type: "relation", relation: rel("clients", "client"), required: true, list: true, filterable: true },
      { name: "serviceId", label: "Service", type: "relation", relation: rel("services", "service"), list: true },
      { name: "packageId", label: "Package", type: "relation", relation: rel("service-packages", "servicePackage") },
      { name: "projectId", label: "Delivering project", type: "relation", relation: rel("projects", "project") },
      { name: "status", label: "Status", type: "select", options: ORDER_STATUS, required: true, list: true, filterable: true },
      { name: "amount", label: "Amount", type: "money", list: true },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES, list: true },
      { name: "startDate", label: "Start", type: "date" },
      { name: "dueDate", label: "Due", type: "date", list: true },
    ],
  },
  {
    key: "invoices", model: "invoice", title: "Invoices", singular: "Invoice", section: "Clients & Services",
    read: "finance.read", write: "finance.write", labelField: "number", dateField: "issuedAt", defaultSort: { field: "createdAt", dir: "desc" }, hook: "invoiceNumber",
    fields: [
      { name: "number", label: "Number", type: "text", list: true, searchable: true, help: "Leave empty to auto-generate" },
      { name: "clientId", label: "Client", type: "relation", relation: rel("clients", "client"), required: true, list: true, filterable: true },
      { name: "serviceOrderId", label: "Service order", type: "relation", relation: rel("orders", "serviceOrder", "title") },
      { name: "advertisingOrderId", label: "Ad order", type: "relation", relation: rel("advertising-orders", "advertisingOrder", "trackingCode") },
      { name: "amount", label: "Amount", type: "money", required: true, list: true },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES, required: true, list: true },
      { name: "status", label: "Status", type: "select", options: ["DRAFT", "ISSUED", "PAID", "PARTIALLY_PAID", "OVERDUE", "VOID"], required: true, list: true, filterable: true },
      { name: "issuedAt", label: "Issued", type: "date", list: true },
      { name: "dueAt", label: "Due", type: "date", list: true },
    ],
  },
  {
    key: "payments", model: "payment", title: "Payments", singular: "Payment", section: "Clients & Services",
    description: "Payment events. A payment does not create revenue by itself — record or approve the ledger row in Financials.",
    read: "finance.read", write: "finance.write", labelField: "id", dateField: "paidAt", defaultSort: { field: "createdAt", dir: "desc" },
    fields: [
      { name: "invoiceId", label: "Invoice", type: "relation", relation: rel("invoices", "invoice", "number"), list: true },
      { name: "provider", label: "Provider", type: "select", options: ["payme", "click", "stripe", "bank", "cash", "crypto", "telegram"], required: true, list: true, filterable: true },
      { name: "externalReference", label: "External reference", type: "text", list: true, searchable: true },
      { name: "amount", label: "Amount", type: "money", required: true, list: true },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES, required: true, list: true },
      { name: "status", label: "Status", type: "select", options: ["PENDING", "PAID", "FAILED", "REFUNDED", "CANCELLED"], required: true, list: true, filterable: true },
      { name: "paidAt", label: "Paid at", type: "datetime", list: true },
      { name: "transactionId", label: "Ledger transaction ID", type: "text" },
    ],
  },
  {
    key: "donations", model: "donation", title: "Donations", singular: "Donation", section: "Donations",
    description: "Donations are never business revenue. Record the money as a DONATION ledger row.",
    read: "donations.read", write: "donations.write", labelField: "id", dateField: "createdAt", defaultSort: { field: "createdAt", dir: "desc" },
    fields: [
      { name: "campaignId", label: "Campaign", type: "relation", relation: rel("donation-campaigns", "donationCampaign", "title"), list: true, filterable: true },
      { name: "donorName", label: "Donor name", type: "text", list: true, searchable: true },
      { name: "donorContact", label: "Donor contact (private)", type: "text" },
      { name: "isAnonymous", label: "Anonymous", type: "boolean", list: true, defaultValue: true },
      { name: "publicConsent", label: "Consent to publish name", type: "boolean" },
      { name: "amount", label: "Amount", type: "money", required: true, list: true },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES, required: true, list: true },
      { name: "message", label: "Message", type: "textarea" },
      { name: "status", label: "Status", type: "select", options: ["PENDING", "CONFIRMED", "FAILED", "REFUNDED"], required: true, list: true, filterable: true },
      { name: "createdAt", label: "Created", type: "datetime", list: true, hideInForm: true },
    ],
  },
  {
    key: "donation-campaigns", model: "donationCampaign", title: "Donation campaigns", singular: "Campaign", section: "Donations",
    read: "donations.read", write: "donations.write", remove: "donations.write", labelField: "title", defaultSort: { field: "title", dir: "asc" },
    fields: [
      { name: "title", label: "Title", type: "text", required: true, list: true, searchable: true },
      { name: "slug", label: "Slug", type: "text", required: true, list: true },
      { name: "description", label: "Description", type: "textarea" },
      { name: "goalId", label: "Linked goal", type: "relation", relation: rel("goals", "goal", "title"), list: true },
      { name: "isActive", label: "Active", type: "boolean", list: true, defaultValue: true },
      { name: "startsAt", label: "Starts", type: "date" },
      { name: "endsAt", label: "Ends", type: "date" },
    ],
  },
  {
    key: "content", model: "article", title: "Articles (Build in Public)", singular: "Article", section: "Content",
    read: "content.read", write: "content.write", remove: "content.publish", labelField: "title", dateField: "publishedAt", defaultSort: { field: "createdAt", dir: "desc" },
    fields: [
      { name: "title", label: "Title", type: "text", required: true, list: true, searchable: true },
      { name: "slug", label: "Slug", type: "text", required: true },
      { name: "type", label: "Type", type: "select", options: ["UPDATE", "LAUNCH", "DEVELOPMENT", "MONTHLY_REPORT", "MILESTONE", "LESSON"], required: true, list: true, filterable: true },
      { name: "excerpt", label: "Excerpt", type: "textarea" },
      { name: "body", label: "Body (Markdown)", type: "textarea" },
      { name: "status", label: "Status", type: "select", options: ["DRAFT", "PUBLISHED", "ARCHIVED"], required: true, list: true, filterable: true },
      { name: "publishedAt", label: "Published at", type: "datetime", list: true },
      { name: "projectId", label: "Project", type: "relation", relation: rel("projects", "project") },
      { name: "categoryId", label: "Category", type: "relation", relation: rel("content-categories", "contentCategory") },
    ],
  },
  { key: "content-categories", model: "contentCategory", title: "Content categories", singular: "Category", section: "Content", read: "content.read", write: "content.write", remove: "content.write", labelField: "name", defaultSort: { field: "name", dir: "asc" }, fields: [{ name: "name", label: "Name", type: "text", required: true, list: true }, { name: "slug", label: "Slug", type: "text", required: true, list: true }] },
  { key: "tags", model: "tag", title: "Tags", singular: "Tag", section: "Content", read: "content.read", write: "content.write", remove: "content.write", labelField: "name", defaultSort: { field: "name", dir: "asc" }, fields: [{ name: "name", label: "Name", type: "text", required: true, list: true }, { name: "slug", label: "Slug", type: "text", required: true, list: true }] },
  {
    key: "translations", model: "translation", title: "Translations", singular: "Translation", section: "Content",
    description: "Overrides for ru/en (base text is Uzbek on the entity itself).",
    read: "content.read", write: "content.write", remove: "content.write", labelField: "field", defaultSort: { field: "entityType", dir: "asc" },
    fields: [
      { name: "entityType", label: "Entity type", type: "select", options: ["project", "goal", "service", "article", "media_channel"], required: true, list: true, filterable: true },
      { name: "entityId", label: "Entity ID", type: "text", required: true, list: true, searchable: true },
      { name: "locale", label: "Locale", type: "select", options: ["ru", "en"], required: true, list: true, filterable: true },
      { name: "field", label: "Field", type: "text", required: true, list: true },
      { name: "value", label: "Value", type: "textarea", required: true, list: true, searchable: true },
    ],
  },
  {
    key: "announcements", model: "announcement", title: "Announcements", singular: "Announcement", section: "Content",
    read: "content.read", write: "content.write", remove: "content.write", labelField: "title", defaultSort: { field: "createdAt", dir: "desc" },
    fields: [
      { name: "title", label: "Title", type: "text", required: true, list: true },
      { name: "body", label: "Body", type: "textarea" },
      { name: "href", label: "Link", type: "text" },
      { name: "status", label: "Status", type: "select", options: ["DRAFT", "PUBLISHED", "ARCHIVED"], required: true, list: true },
      { name: "startsAt", label: "Starts", type: "datetime" },
      { name: "endsAt", label: "Ends", type: "datetime" },
    ],
  },
  { key: "revenue-sources", model: "revenueSource", title: "Revenue sources", singular: "Revenue source", section: "Finance setup", read: "finance.read", write: "finance.write", labelField: "name", defaultSort: { field: "name", dir: "asc" }, fields: [{ name: "name", label: "Name", type: "text", required: true, list: true }, { name: "slug", label: "Slug", type: "text", required: true, list: true }] },
  { key: "expense-categories", model: "expenseCategory", title: "Expense categories", singular: "Expense category", section: "Finance setup", read: "finance.read", write: "finance.write", labelField: "name", defaultSort: { field: "name", dir: "asc" }, fields: [{ name: "name", label: "Name", type: "text", required: true, list: true }, { name: "slug", label: "Slug", type: "text", required: true, list: true }] },
  { key: "financial-categories", model: "financialCategory", title: "Financial categories", singular: "Financial category", section: "Finance setup", read: "finance.read", write: "finance.write", labelField: "name", defaultSort: { field: "name", dir: "asc" }, fields: [{ name: "name", label: "Name", type: "text", required: true, list: true }, { name: "slug", label: "Slug", type: "text", required: true, list: true }] },
  {
    key: "budgets", model: "projectBudget", title: "Project budgets", singular: "Budget", section: "Finance setup",
    read: "finance.read", write: "finance.write", remove: "finance.write", labelField: "id", dateField: "periodStart", defaultSort: { field: "periodStart", dir: "desc" },
    fields: [
      { name: "projectId", label: "Project", type: "relation", relation: rel("projects", "project"), required: true, list: true, filterable: true },
      { name: "expenseCategoryId", label: "Expense category", type: "relation", relation: rel("expense-categories", "expenseCategory"), list: true },
      { name: "periodStart", label: "From", type: "date", required: true, list: true },
      { name: "periodEnd", label: "To", type: "date", required: true, list: true },
      { name: "amount", label: "Amount", type: "money", required: true, list: true },
      { name: "currency", label: "Currency", type: "select", options: CURRENCIES, required: true, list: true },
      { name: "note", label: "Note", type: "text" },
    ],
  },
  {
    key: "exchange-rates", model: "exchangeRate", title: "Exchange rates", singular: "Rate", section: "Finance setup",
    description: "1 unit of base = rate × quote. Automatic rates come from the CBU integration (source cbu.uz).",
    read: "finance.read", write: "finance.write", labelField: "id", dateField: "date", defaultSort: { field: "date", dir: "desc" },
    fields: [
      { name: "base", label: "Base", type: "select", options: CURRENCIES, required: true, list: true, filterable: true },
      { name: "quote", label: "Quote", type: "select", options: CURRENCIES, required: true, list: true, filterable: true },
      { name: "rate", label: "Rate", type: "money", required: true, list: true },
      { name: "date", label: "Date", type: "date", required: true, list: true },
      { name: "source", label: "Source", type: "text", required: true, list: true, filterable: true, defaultValue: "manual", notNull: true },
    ],
  },
  { key: "currencies", model: "currency", title: "Currencies", singular: "Currency", section: "Finance setup", read: "finance.read", write: "settings.write", labelField: "code", defaultSort: { field: "code", dir: "asc" }, fields: [{ name: "code", label: "Code", type: "text", required: true, list: true }, { name: "name", label: "Name", type: "text", required: true, list: true }, { name: "symbol", label: "Symbol", type: "text", required: true, list: true }, { name: "decimals", label: "Decimals", type: "number", list: true, notNull: true }, { name: "isActive", label: "Active", type: "boolean", list: true }] },
];

export const RESOURCE_BY_KEY = new Map(RESOURCES.map((r) => [r.key, r]));

export function getResource(key: string) {
  return RESOURCE_BY_KEY.get(key) ?? null;
}
