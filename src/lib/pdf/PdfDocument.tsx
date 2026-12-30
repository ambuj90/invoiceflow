import { Document, Image, Page, StyleSheet, Text, View } from "@react-pdf/renderer";
import type { ReactNode } from "react";
import { onColor, taxIdLine, tint, type DocumentView, type PartyView } from "@/lib/document-view";
import { PDF_FONTS } from "./fonts";

const INK = "#1f2937";
const MUTED = "#6b7280";
const LINE = "#e5e7eb";

function partyLines(p: PartyView, withAddress = true): string[] {
  return [
    p.company && p.company !== p.name ? p.company : "",
    withAddress ? (p.address ?? "") : "",
    p.email ?? "",
    p.phone ?? "",
    p.website ?? "",
    p.taxId ? taxIdLine(p.taxId) : "",
    p.registrationNumber ? `Reg. no: ${p.registrationNumber}` : "",
  ].filter(Boolean);
}

export function PdfDocument({ view }: { view: DocumentView }) {
  const { layout, design } = view;
  const color = design.brandColor;
  const on = onColor(color);
  const soft = tint(color, 0.9);
  const font = PDF_FONTS[design.font];
  const sidebar = layout.header === "sidebar";

  const s = StyleSheet.create({
    page: {
      fontFamily: font,
      fontSize: 9,
      color: INK,
      paddingTop: layout.header === "band" ? 0 : 40,
      paddingBottom: 56,
      paddingHorizontal: 40,
      paddingLeft: sidebar ? 58 : 40,
      lineHeight: 1.4,
    },
    label: { fontSize: 7.5, color: MUTED, textTransform: "uppercase", letterSpacing: 0.8, marginBottom: 3 },
    strong: { fontWeight: 700 },
    small: { fontSize: 8, color: MUTED },
    row: { flexDirection: "row" },
  });

  /* ---------------------------------- header --------------------------------- */

  // react-pdf's Image has no alt attribute; the logo is decorative in the PDF.
  // eslint-disable-next-line jsx-a11y/alt-text
  const logo = view.logo ? <Image src={view.logo} style={{ maxWidth: 130, maxHeight: 54, objectFit: "contain" }} /> : null;

  const metaBlock = (align: "left" | "right", textColor = INK, labelColor = MUTED) => (
    <View style={{ marginTop: 6 }}>
      {view.meta.map((m) => (
        <View key={m.label} style={{ flexDirection: "row", justifyContent: align === "right" ? "flex-end" : "flex-start", marginBottom: 1.5 }}>
          <Text style={{ color: labelColor, width: 70, textAlign: align }}>{m.label}</Text>
          <Text style={{ color: textColor, fontWeight: 700, marginLeft: 8, minWidth: 70, textAlign: align }}>{m.value}</Text>
        </View>
      ))}
    </View>
  );

  const fromBlock = (textColor = INK, mutedColor = MUTED, align: "left" | "right" | "center" = "left") => (
    <View>
      <Text style={{ fontSize: 12, fontWeight: 700, color: textColor, textAlign: align }}>{view.from.name}</Text>
      {partyLines(view.from).map((l, i) => (
        <Text key={i} style={{ color: mutedColor, textAlign: align }}>{l}</Text>
      ))}
    </View>
  );

  let header: ReactNode;
  switch (layout.header) {
    case "band":
      header = (
        <View style={{ backgroundColor: color, marginHorizontal: -40, paddingHorizontal: 40, paddingTop: 34, paddingBottom: 22, marginBottom: 22, flexDirection: "row", justifyContent: "space-between" }}>
          <View>
            <Text style={{ fontSize: 26, lineHeight: 1.2, fontWeight: 700, color: on, letterSpacing: 1 }}>{view.title.toUpperCase()}</Text>
            {metaBlock("left", on, on === "#ffffff" ? tint(color, 0.6) : MUTED)}
          </View>
          <View style={{ alignItems: "flex-end", maxWidth: 230 }}>
            {logo && <View style={{ backgroundColor: "#ffffff", padding: 6, borderRadius: 4, marginBottom: 8 }}>{logo}</View>}
            {fromBlock(on, on === "#ffffff" ? tint(color, 0.7) : MUTED, "right")}
          </View>
        </View>
      );
      break;
    case "centered":
      header = (
        <View style={{ alignItems: "center", marginBottom: 18 }}>
          {logo && <View style={{ marginBottom: 8 }}>{logo}</View>}
          <Text style={{ fontSize: 15, lineHeight: 1.2, fontWeight: 700, color }}>{view.from.name}</Text>
          <Text style={{ ...s.small, textAlign: "center", marginTop: 2 }}>
            {[view.from.address?.replace(/\n/g, ", "), view.from.email, view.from.phone, view.from.website].filter(Boolean).join("  ·  ")}
          </Text>
          {(view.from.taxId || view.from.registrationNumber) && (
            <Text style={{ ...s.small, textAlign: "center" }}>
              {[view.from.taxId && taxIdLine(view.from.taxId), view.from.registrationNumber && `Reg. no: ${view.from.registrationNumber}`].filter(Boolean).join("  ·  ")}
            </Text>
          )}
          <View style={{ height: 2, backgroundColor: color, alignSelf: "stretch", marginTop: 12 }} />
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignSelf: "stretch", marginTop: 12 }}>
            <Text style={{ fontSize: 20, lineHeight: 1.2, fontWeight: 700, letterSpacing: 2 }}>{view.title.toUpperCase()}</Text>
            {metaBlock("right")}
          </View>
        </View>
      );
      break;
    case "sidebar":
      header = (
        <View style={{ flexDirection: "row", backgroundColor: soft, borderRadius: 6, padding: 16, marginBottom: 20 }}>
          <View style={{ flex: 1 }}>
            {logo && <View style={{ marginBottom: 8 }}>{logo}</View>}
            {fromBlock()}
          </View>
          <View style={{ width: 200, alignItems: "flex-end" }}>
            <Text style={{ fontSize: 22, lineHeight: 1.2, fontWeight: 700, color }}>{view.title}</Text>
            {metaBlock("right")}
          </View>
        </View>
      );
      break;
    case "rule":
      header = (
        <View style={{ marginBottom: 22 }}>
          <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" }}>
            <View>
              {logo && <View style={{ marginBottom: 10 }}>{logo}</View>}
              <Text style={{ fontSize: 10, letterSpacing: 3, color: MUTED }}>{view.title.toUpperCase()}</Text>
              <Text style={{ fontSize: 18, lineHeight: 1.2, fontWeight: 700, marginTop: 2 }}>{view.number || "—"}</Text>
            </View>
            <View style={{ maxWidth: 220, alignItems: "flex-end" }}>{fromBlock(INK, MUTED, "right")}</View>
          </View>
          <View style={{ height: 3, backgroundColor: color, marginTop: 14, width: 60 }} />
          <View style={{ flexDirection: "row", marginTop: 12, gap: 24 }}>
            {view.meta.slice(1).map((m) => (
              <View key={m.label}>
                <Text style={s.label}>{m.label}</Text>
                <Text style={s.strong}>{m.value}</Text>
              </View>
            ))}
          </View>
        </View>
      );
      break;
    default: // split
      header = (
        <View style={{ flexDirection: "row", justifyContent: "space-between", marginBottom: 22, paddingBottom: 14, borderBottomWidth: 1, borderBottomColor: color }}>
          <View style={{ maxWidth: 260 }}>
            {logo && <View style={{ marginBottom: 8 }}>{logo}</View>}
            {fromBlock()}
          </View>
          <View style={{ alignItems: "flex-end" }}>
            <Text style={{ fontSize: 24, lineHeight: 1.2, fontWeight: 700, color }}>{view.title}</Text>
            {metaBlock("right")}
          </View>
        </View>
      );
  }

  /* ---------------------------------- parties -------------------------------- */

  const party = (title: string, p: PartyView | null, address?: string) => {
    const company = p?.company && p.company !== p.name ? p.company : "";
    const lines = p ? partyLines({ ...p, company: "" }, false) : [];
    const card = layout.parties === "cards";
    const stacked = layout.parties === "stacked";
    return (
      <View style={{ ...(stacked ? {} : { flex: 1 }), ...(card ? { backgroundColor: soft, borderRadius: 4, padding: 10 } : {}) }}>
        <Text style={{ ...s.label, color: card ? color : MUTED }}>{title}</Text>
        {p && <Text style={{ fontSize: 10.5, fontWeight: 700 }}>{p.name}</Text>}
        {company ? <Text style={{ fontWeight: 700, color: INK }}>{company}</Text> : null}
        {address ? <Text>{address}</Text> : null}
        {lines.map((l, i) => (
          <Text key={i} style={{ color: MUTED }}>{l}</Text>
        ))}
      </View>
    );
  };

  const parties = (
    <View style={{ flexDirection: layout.parties === "stacked" ? "column" : "row", gap: layout.parties === "stacked" ? 10 : 14, marginBottom: 18 }}>
      {party(view.kind === "invoice" ? "Bill to" : "Prepared for", view.billTo, view.billTo.address)}
      {view.shipTo ? party("Ship to", null, view.shipTo) : layout.parties !== "stacked" ? <View style={{ flex: 1 }} /> : null}
    </View>
  );

  /* ----------------------------------- table --------------------------------- */

  const cols = [
    { key: "index", label: "#", width: 22, align: "left" as const },
    { key: "name", label: "Item", flex: 1, align: "left" as const },
    { key: "quantity", label: "Qty", width: 52, align: "right" as const },
    { key: "unitPrice", label: "Rate", width: 72, align: "right" as const },
    ...(view.columns.discount ? [{ key: "discount", label: "Disc.", width: 52, align: "right" as const }] : []),
    ...(view.showLineTax ? [{ key: "tax", label: "Tax", width: 40, align: "right" as const }] : []),
    { key: "total", label: "Amount", width: 82, align: "right" as const },
  ];

  const boxed = layout.table === "boxed";
  const filledHead = layout.table === "filled-head";
  const cellBase = { paddingVertical: 6, paddingHorizontal: 5 };
  const cellStyle = (c: (typeof cols)[number]) => ({
    ...cellBase,
    ...(c.flex ? { flex: 1 } : { width: c.width }),
    textAlign: c.align,
    ...(boxed ? { borderRightWidth: 0.75, borderRightColor: LINE } : {}),
  });

  const headRow = (
    <View
      style={{
        flexDirection: "row",
        ...(filledHead ? { backgroundColor: color } : {}),
        ...(layout.table === "striped" ? { backgroundColor: soft } : {}),
        ...(boxed ? { borderWidth: 0.75, borderColor: LINE, backgroundColor: "#f9fafb", borderRightWidth: 0 } : {}),
        ...(layout.table === "lined" || layout.table === "plain" ? { borderBottomWidth: 1.2, borderBottomColor: layout.table === "lined" ? color : INK } : {}),
      }}
    >
      {cols.map((c) => (
        <Text key={c.key} style={{ ...cellStyle(c), fontSize: 7.5, fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.6, color: filledHead ? on : layout.table === "striped" ? color : MUTED }}>
          {c.label}
        </Text>
      ))}
    </View>
  );

  const rows = view.items.map((item, i) => (
    <View
      key={item.index}
      wrap={false}
      style={{
        flexDirection: "row",
        ...(layout.table === "striped" && i % 2 === 1 ? { backgroundColor: "#f9fafb" } : {}),
        ...(layout.table === "lined" || layout.table === "filled-head" ? { borderBottomWidth: 0.75, borderBottomColor: LINE } : {}),
        ...(boxed ? { borderLeftWidth: 0.75, borderBottomWidth: 0.75, borderColor: LINE } : {}),
      }}
    >
      {cols.map((c) => {
        if (c.key === "name") {
          return (
            <View key={c.key} style={cellStyle(c)}>
              <Text style={s.strong}>{item.name}</Text>
              {item.hsn ? <Text style={s.small}>HSN/SAC: {item.hsn}</Text> : null}
              {view.columns.description && item.description ? <Text style={s.small}>{item.description}</Text> : null}
            </View>
          );
        }
        const value =
          c.key === "quantity" && view.columns.unit && item.unit ? `${item.quantity} ${item.unit}` : String(item[c.key as keyof typeof item]);
        return (
          <Text key={c.key} style={{ ...cellStyle(c), ...(c.key === "total" ? s.strong : {}), ...(c.key === "index" ? { color: MUTED } : {}) }}>
            {value}
          </Text>
        );
      })}
    </View>
  ));

  /* ----------------------------------- totals -------------------------------- */

  const totalLabel = view.kind === "invoice" ? "Total due" : "Estimate total";
  let grand: ReactNode;
  switch (layout.total) {
    case "bar":
      grand = (
        <View style={{ flexDirection: "row", justifyContent: "space-between", backgroundColor: color, paddingVertical: 8, paddingHorizontal: 10, marginTop: 6, borderRadius: 3 }}>
          <Text style={{ color: on, fontWeight: 700 }}>{totalLabel}</Text>
          <Text style={{ color: on, fontWeight: 700, fontSize: 12 }}>{view.grandTotal}</Text>
        </View>
      );
      break;
    case "boxed":
      grand = (
        <View style={{ flexDirection: "row", justifyContent: "space-between", borderWidth: 1.2, borderColor: color, paddingVertical: 7, paddingHorizontal: 10, marginTop: 6 }}>
          <Text style={{ fontWeight: 700, color }}>{totalLabel}</Text>
          <Text style={{ fontWeight: 700, fontSize: 12 }}>{view.grandTotal}</Text>
        </View>
      );
      break;
    case "underline":
      grand = (
        <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 6, marginTop: 4, borderTopWidth: 1, borderTopColor: INK, borderBottomWidth: 3, borderBottomColor: color }}>
          <Text style={s.strong}>{totalLabel}</Text>
          <Text style={{ fontWeight: 700, fontSize: 12 }}>{view.grandTotal}</Text>
        </View>
      );
      break;
    default: // large
      grand = (
        <View style={{ marginTop: 10, alignItems: "flex-end" }}>
          <Text style={s.label}>{totalLabel}</Text>
          <Text style={{ fontSize: 22, lineHeight: 1.25, fontWeight: 700, color, marginBottom: 4 }}>{view.grandTotal}</Text>
        </View>
      );
  }

  const totals = (
    <View wrap={false} style={{ flexDirection: "row", justifyContent: "flex-end", marginTop: 12 }}>
      <View style={{ width: 230 }}>
        {view.totals.map((t) => (
          <View key={t.label} style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 2.5 }}>
            <Text style={{ color: t.muted ? MUTED : INK }}>{t.label}</Text>
            <Text style={{ color: t.muted ? MUTED : INK }}>{t.value}</Text>
          </View>
        ))}
        {grand}
        {view.balance && (
          <View style={{ flexDirection: "row", justifyContent: "space-between", paddingVertical: 5 }}>
            <Text style={s.small}>{view.balance.label}</Text>
            <Text style={s.strong}>{view.balance.value}</Text>
          </View>
        )}
      </View>
    </View>
  );

  /* ----------------------------------- extras -------------------------------- */

  const block = (title: string, body: string) =>
    body ? (
      <View wrap={false} style={{ marginTop: 14 }}>
        <Text style={{ ...s.label, color }}>{title}</Text>
        <Text>{body}</Text>
      </View>
    ) : null;

  return (
    <Document title={`${view.title} ${view.number}`} author={view.from.name} creator="InvoiceFlow" producer="InvoiceFlow">
      <Page size="A4" style={s.page}>
        {sidebar && <View fixed style={{ position: "absolute", top: 0, bottom: 0, left: 0, width: 18, backgroundColor: color }} />}
        {header}
        {parties}
        {headRow}
        {rows}
        {totals}
        {block("Payment details", view.paymentInfo)}
        {block("Notes", view.notes)}
        {block("Terms & conditions", view.terms)}
        <View
          fixed
          style={{ position: "absolute", bottom: 22, left: sidebar ? 58 : 40, right: 40, flexDirection: "row", justifyContent: "space-between", borderTopWidth: 0.5, borderTopColor: LINE, paddingTop: 6 }}
        >
          <Text style={s.small}>{view.footer}</Text>
          <Text style={s.small} render={({ pageNumber, totalPages }) => `${view.number}  ·  Page ${pageNumber} of ${totalPages}`} />
        </View>
      </Page>
    </Document>
  );
}
