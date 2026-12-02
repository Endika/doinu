import type { MessageKey } from '../i18n'
import { formatReportRow, type ExerciseReport } from './progress-summary'

// Render the report rows into a container element as readable text.
// Does nothing for a null element.
export function renderProgressReport(
  el: HTMLElement | null,
  report: ExerciseReport[],
  t: (key: MessageKey) => string,
): void {
  if (el === null) return
  el.textContent = ''
  for (const row of report) {
    const line = el.ownerDocument.createElement('div')
    line.textContent = formatReportRow(row, t)
    el.appendChild(line)
  }
}
