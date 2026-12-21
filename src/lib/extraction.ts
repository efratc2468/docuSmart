import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'

export type ExtractableDocumentType = 'pdf' | 'docx' | 'txt'

export interface ExtractionResult {
  text: string
}

export function getExtractableDocumentType(
  fileName: string,
  fileType: string,
): ExtractableDocumentType | null {
  const extension = fileName.split('.').pop()?.toLowerCase() ?? ''

  if (extension === 'pdf' || fileType === 'application/pdf') return 'pdf'
  if (
    extension === 'docx'
    || fileType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'docx'
  }
  if (extension === 'txt' || fileType === 'text/plain') return 'txt'
  return null
}

export async function extractPdfText(data: ArrayBuffer): Promise<string> {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(data) })

  try {
    const document = await loadingTask.promise
    const pages: string[] = []

    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      const page = await document.getPage(pageNumber)
      const content = await page.getTextContent()
      const pageText = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .trim()

      if (pageText) pages.push(pageText)
    }

    return pages.join('\n\n').trim()
  } finally {
    await loadingTask.destroy()
  }
}

export async function extractDocxText(data: ArrayBuffer): Promise<string> {
  const mammoth = (await import('mammoth')).default
  const result = await mammoth.extractRawText({ arrayBuffer: data })
  return result.value.trim()
}

export async function extractDocumentText(
  fileName: string,
  fileType: string,
  data: ArrayBuffer,
): Promise<ExtractionResult> {
  const documentType = getExtractableDocumentType(fileName, fileType)

  if (!documentType) {
    throw new Error('סוג קובץ זה אינו נתמך לחילוץ טקסט כרגע.')
  }

  let text = ''

  if (documentType === 'pdf') {
    text = await extractPdfText(data)
  } else if (documentType === 'docx') {
    text = await extractDocxText(data)
  } else {
    text = new TextDecoder('utf-8').decode(data).trim()
  }

  if (!text) {
    throw new Error(
      documentType === 'pdf'
        ? 'לא נמצא טקסט בקובץ. ייתכן שמדובר בקובץ PDF סרוק.'
        : 'לא נמצא טקסט בקובץ.',
    )
  }

  return { text }
}
