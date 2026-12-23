export const officeName = "Gopalan Global Axis, Whitefield, Bengaluru";
export const hasAxis = text => /\bgopa?lan\s+glo(?:a)?bal\s+axi[sx]\b/i.test(text || "");
export function validAxis(p) {
  return !!p?.id && !!p.location &&
    /^gopa?lan global axis(?: (?:whitefield|bengaluru|bangalore))?$/i.test(
      (p.displayName || "").replace(/[^a-z0-9]+/gi," ").trim()
    ) && /\b(?:whitefield|bengaluru|bangalore)\b/i.test(p.formattedAddress || "");
}
