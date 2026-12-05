/**
 * Invoice templates are described as layout settings rather than one-off
 * components. The HTML preview and the PDF renderer both read the same
 * settings, so a template looks the same on screen and on paper.
 */

export const TEMPLATE_IDS = ["classic", "modern", "minimal", "professional", "corporate"] as const;
export type TemplateId = (typeof TEMPLATE_IDS)[number];

export interface TemplateLayout {
  id: TemplateId;
  name: string;
  description: string;
  /** band: coloured header strip · split: title left, sender right · centered: stacked and centred · sidebar: coloured left column · rule: plain with a thick accent rule */
  header: "band" | "split" | "centered" | "sidebar" | "rule";
  /** How the items table is drawn. */
  table: "lined" | "striped" | "boxed" | "plain" | "filled-head";
  /** How the grand total is emphasised. */
  total: "bar" | "boxed" | "underline" | "large";
  /** Where "Bill to" / "Ship to" sit. */
  parties: "columns" | "cards" | "stacked";
  defaultColor: string;
  defaultFont: FontKey;
}

export const FONT_KEYS = ["sans", "serif", "mono"] as const;
export type FontKey = (typeof FONT_KEYS)[number];

export const FONT_LABELS: Record<FontKey, string> = {
  sans: "Sans",
  serif: "Serif",
  mono: "Mono",
};

export const TEMPLATES: Record<TemplateId, TemplateLayout> = {
  classic: {
    id: "classic",
    name: "Classic",
    description: "Serif type, ruled table and a boxed total. Traditional and formal.",
    header: "split",
    table: "lined",
    total: "boxed",
    parties: "columns",
    defaultColor: "#7c2d12",
    defaultFont: "serif",
  },
  modern: {
    id: "modern",
    name: "Modern",
    description: "Full-width colour band, striped rows and a solid total bar.",
    header: "band",
    table: "striped",
    total: "bar",
    parties: "cards",
    defaultColor: "#0d9488",
    defaultFont: "sans",
  },
  minimal: {
    id: "minimal",
    name: "Minimal",
    description: "Lots of white space, hairline rules and an oversized total.",
    header: "rule",
    table: "plain",
    total: "large",
    parties: "stacked",
    defaultColor: "#111827",
    defaultFont: "sans",
  },
  professional: {
    id: "professional",
    name: "Professional",
    description: "Centred letterhead, boxed table grid and an underlined total.",
    header: "centered",
    table: "boxed",
    total: "underline",
    parties: "columns",
    defaultColor: "#1d4ed8",
    defaultFont: "sans",
  },
  corporate: {
    id: "corporate",
    name: "Corporate",
    description: "Coloured side column with company details and a filled table header.",
    header: "sidebar",
    table: "filled-head",
    total: "bar",
    parties: "cards",
    defaultColor: "#4338ca",
    defaultFont: "sans",
  },
};

export const TAX_DISPLAYS = ["summary", "per_line", "both"] as const;
export type TaxDisplay = (typeof TAX_DISPLAYS)[number];

export interface DocumentDesign {
  templateId: TemplateId;
  brandColor: string;
  font: FontKey;
  showLogo: boolean;
  title: string;
  footer: string;
  taxDisplay: TaxDisplay;
  columns: { description: boolean; unit: boolean; discount: boolean; tax: boolean };
}

export function defaultDesign(templateId: TemplateId = "modern"): DocumentDesign {
  const t = TEMPLATES[templateId];
  return {
    templateId,
    brandColor: t.defaultColor,
    font: t.defaultFont,
    showLogo: true,
    title: "Invoice",
    footer: "Thank you for your business.",
    taxDisplay: "summary",
    columns: { description: true, unit: true, discount: true, tax: true },
  };
}
