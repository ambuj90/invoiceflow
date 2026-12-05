"use client";

import { Check } from "lucide-react";
import { FONT_KEYS, FONT_LABELS, TEMPLATES, TEMPLATE_IDS, type DocumentDesign, type TemplateId } from "@/lib/templates";
import { Checkbox, Field, Input, Select } from "@/components/ui/field";
import { cn } from "@/lib/cn";

const SWATCHES = ["#0e6b53", "#0d9488", "#1d4ed8", "#4338ca", "#7c3aed", "#be185d", "#b91c1c", "#7c2d12", "#a16207", "#111827"];

/** Tiny schematic of each layout so templates can be told apart at a glance. */
function Thumb({ id, color }: { id: TemplateId; color: string }) {
  const t = TEMPLATES[id];
  const bar = "h-1 rounded-full bg-gray-200";
  return (
    <div className="relative aspect-[3/4] w-full overflow-hidden rounded-md border border-line bg-white p-2" aria-hidden>
      {t.header === "sidebar" && <div className="absolute inset-y-0 left-0 w-1.5" style={{ background: color }} />}
      {t.header === "band" && <div className="-mx-2 -mt-2 mb-2 h-6" style={{ background: color }} />}
      {t.header === "centered" && (
        <div className="mb-2 flex flex-col items-center gap-1">
          <div className="h-1.5 w-8 rounded-full" style={{ background: color }} />
          <div className="h-0.5 w-full" style={{ background: color }} />
        </div>
      )}
      {t.header === "split" && (
        <div className="mb-2 flex justify-between border-b pb-1.5" style={{ borderColor: color }}>
          <div className="h-1.5 w-6 rounded-full bg-gray-300" />
          <div className="h-2 w-8 rounded-full" style={{ background: color }} />
        </div>
      )}
      {t.header === "rule" && (
        <div className="mb-2">
          <div className="h-2 w-8 rounded-full bg-gray-800" />
          <div className="mt-1 h-0.5 w-4" style={{ background: color }} />
        </div>
      )}
      {t.header === "sidebar" && <div className="mb-2 ml-1 h-5 rounded" style={{ background: `${color}22` }} />}
      <div className={cn("space-y-1", t.header === "sidebar" && "ml-1")}>
        <div className="h-1.5 rounded-sm" style={{ background: t.table === "filled-head" ? color : t.table === "striped" ? `${color}33` : "#e5e7eb" }} />
        {[0, 1, 2].map((i) => (
          <div key={i} className={cn(bar, t.table === "striped" && i % 2 === 1 && "bg-gray-300")} />
        ))}
      </div>
      <div className="mt-2 flex justify-end">
        <div className={cn("h-2 w-10 rounded-sm", t.total === "large" && "h-3")} style={{ background: t.total === "bar" || t.total === "large" ? color : "transparent", border: t.total === "boxed" ? `1px solid ${color}` : undefined, borderBottom: t.total === "underline" ? `2px solid ${color}` : undefined }} />
      </div>
    </div>
  );
}

export function DesignPanel({ value, onChange }: { value: DocumentDesign; onChange: (next: DocumentDesign) => void }) {
  const set = <K extends keyof DocumentDesign>(key: K, v: DocumentDesign[K]) => onChange({ ...value, [key]: v });

  return (
    <div className="space-y-6">
      <fieldset>
        <legend className="mb-2 text-[0.8125rem] font-medium text-ink-soft">Template</legend>
        <div className="grid grid-cols-3 gap-2.5 sm:grid-cols-5">
          {TEMPLATE_IDS.map((id) => {
            const selected = value.templateId === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                onClick={() => onChange({ ...value, templateId: id, font: TEMPLATES[id].defaultFont })}
                className={cn("group rounded-panel p-1.5 text-left transition-colors", selected ? "bg-brand-50 ring-2 ring-brand-500" : "hover:bg-paper")}
                title={TEMPLATES[id].description}
              >
                <Thumb id={id} color={value.brandColor} />
                <span className="mt-1.5 flex items-center gap-1 text-xs font-semibold">
                  {selected && <Check className="size-3 text-brand-600" />}
                  {TEMPLATES[id].name}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-2 text-xs text-ink-faint">{TEMPLATES[value.templateId].description}</p>
      </fieldset>

      <fieldset>
        <legend className="mb-2 text-[0.8125rem] font-medium text-ink-soft">Brand colour</legend>
        <div className="flex flex-wrap items-center gap-2">
          {SWATCHES.map((c) => (
            <button
              key={c}
              type="button"
              aria-label={`Use colour ${c}`}
              aria-pressed={value.brandColor === c}
              onClick={() => set("brandColor", c)}
              className={cn("size-7 rounded-full ring-offset-2 transition", value.brandColor === c && "ring-2 ring-ink")}
              style={{ background: c }}
            />
          ))}
          <label className="ml-1 inline-flex items-center gap-2 rounded-field border border-line-strong px-2 py-1 text-xs text-ink-soft">
            <input type="color" value={value.brandColor} onChange={(e) => set("brandColor", e.target.value)} className="size-5 cursor-pointer border-0 bg-transparent p-0" aria-label="Custom colour" />
            <span className="num uppercase">{value.brandColor}</span>
          </label>
        </div>
      </fieldset>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Font" htmlFor="design-font">
          <Select id="design-font" value={value.font} onChange={(e) => set("font", e.target.value as DocumentDesign["font"])}>
            {FONT_KEYS.map((f) => (
              <option key={f} value={f}>
                {FONT_LABELS[f]}
              </option>
            ))}
          </Select>
        </Field>
        <Field label="Tax display" htmlFor="design-tax">
          <Select id="design-tax" value={value.taxDisplay} onChange={(e) => set("taxDisplay", e.target.value as DocumentDesign["taxDisplay"])}>
            <option value="summary">Summary under totals</option>
            <option value="per_line">Rate on each line</option>
            <option value="both">Both</option>
          </Select>
        </Field>
        <Field label="Document title" htmlFor="design-title" hint='e.g. "Tax Invoice" or "Quotation"'>
          <Input id="design-title" value={value.title} maxLength={40} onChange={(e) => set("title", e.target.value)} />
        </Field>
        <Field label="Footer" htmlFor="design-footer">
          <Input id="design-footer" value={value.footer} maxLength={200} onChange={(e) => set("footer", e.target.value)} />
        </Field>
      </div>

      <fieldset>
        <legend className="mb-2 text-[0.8125rem] font-medium text-ink-soft">Show on the document</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          <Checkbox label="Business logo" checked={value.showLogo} onChange={(e) => set("showLogo", e.target.checked)} />
          <Checkbox label="Item descriptions" checked={value.columns.description} onChange={(e) => set("columns", { ...value.columns, description: e.target.checked })} />
          <Checkbox label="Units next to quantity" checked={value.columns.unit} onChange={(e) => set("columns", { ...value.columns, unit: e.target.checked })} />
          <Checkbox label="Discount column" checked={value.columns.discount} onChange={(e) => set("columns", { ...value.columns, discount: e.target.checked })} />
          <Checkbox label="Tax column" checked={value.columns.tax} onChange={(e) => set("columns", { ...value.columns, tax: e.target.checked })} />
        </div>
      </fieldset>
    </div>
  );
}
