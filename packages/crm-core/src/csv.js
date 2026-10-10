function escape(value) {
  if (value == null) return ''
  const s = String(value)
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s
}

/** columns: [{ key, label, value?: (row) => any }] */
export function toCSV(rows, columns) {
  const header = columns.map((c) => escape(c.label)).join(',')
  const lines = rows.map((row) =>
    columns.map((c) => escape(c.value ? c.value(row) : row[c.key])).join(','),
  )
  return [header, ...lines].join('\r\n')
}

export function downloadFile(filename, content, type = 'text/csv;charset=utf-8') {
  const blob = new Blob([content], { type })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

export function downloadCSV(filename, rows, columns) {
  downloadFile(filename, toCSV(rows, columns))
}
