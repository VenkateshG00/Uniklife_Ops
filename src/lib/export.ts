/**
 * Export utilities — CSV download and print-to-PDF
 */

export interface ExportColumn {
  key: string
  label: string
}

/**
 * Transform raw data into a flat array of records using column mapping.
 * Handles nested keys (e.g. "courses.title") and coerces values to strings.
 */
export function formatDataForExport(
  data: unknown[],
  columns: ExportColumn[],
): Record<string, unknown>[] {
  return (data as Record<string, unknown>[]).map((row) => {
    const out: Record<string, unknown> = {}
    for (const col of columns) {
      const parts = col.key.split('.')
      let val: unknown = row
      for (const p of parts) {
        val = val != null && typeof val === 'object' ? (val as Record<string, unknown>)[p] : undefined
      }
      out[col.label] = val ?? ''
    }
    return out
  })
}

/**
 * Escape a cell for CSV (RFC 4180).
 */
function csvCell(value: unknown): string {
  const str = value == null ? '' : String(value)
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`
  }
  return str
}

/**
 * Convert an array of objects to CSV and trigger a browser download.
 */
export function exportToCsv(data: Record<string, unknown>[], filename: string): void {
  if (data.length === 0) return

  const headers = Object.keys(data[0])
  const rows = data.map((row) => headers.map((h) => csvCell(row[h])).join(','))
  const csv = [headers.map(csvCell).join(','), ...rows].join('\r\n')

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}

/**
 * Print a specific element to PDF using window.print() with a temporary
 * print-specific stylesheet that hides everything except the target element.
 */
export function exportToPdf(element: HTMLElement, filename: string): void {
  const styleId = '__export-print-style__'

  // Remove any leftover style from a previous call
  document.getElementById(styleId)?.remove()

  // Mark the element so the stylesheet can target it
  element.setAttribute('data-export-print', 'true')

  const style = document.createElement('style')
  style.id = styleId
  style.textContent = `
    @media print {
      body * { visibility: hidden !important; }
      [data-export-print="true"],
      [data-export-print="true"] * {
        visibility: visible !important;
      }
      [data-export-print="true"] {
        position: absolute !important;
        left: 0 !important;
        top: 0 !important;
        width: 100% !important;
      }
    }
  `
  document.head.appendChild(style)

  // Set the document title so the PDF filename suggestion matches
  const prevTitle = document.title
  document.title = filename.replace(/\.pdf$/i, '')

  window.print()

  // Clean up
  document.title = prevTitle
  element.removeAttribute('data-export-print')
  style.remove()
}
