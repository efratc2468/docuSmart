export type ExtractableDocumentType = 'pdf' | 'docx' | 'txt' | 'image'

export type ExtractionProgress = {
  stage: 'loading' | 'recognizing'
  progress: number
  pageNumber?: number
  totalPages?: number
}

export function getExtractableDocumentType(
  fileName: string,
  fileType: string,
): ExtractableDocumentType | null {
  const extension = fileName.split('.').pop()?.toLowerCase() ?? ''
  const mimeType = fileType.toLowerCase().split(';')[0].trim()

  if (extension === 'pdf' || mimeType === 'application/pdf') return 'pdf'
  if (
    extension === 'docx'
    || mimeType === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ) {
    return 'docx'
  }
  if (extension === 'txt' || mimeType === 'text/plain') return 'txt'
  if (
    ['jpg', 'jpeg', 'png'].includes(extension)
    || ['image/jpeg', 'image/png'].includes(mimeType)
  ) {
    return 'image'
  }

  return null
}

export async function extractPdfTextWithOcrFallback(
  extractedText: string,
  runOcr: () => Promise<string>,
): Promise<string> {
  const text = extractedText.trim()
  if (text) return text

  const ocrText = (await runOcr()).trim()
  if (!ocrText) {
    throw new Error('לא זוהה טקסט במסמך גם לאחר הפעלת OCR.')
  }

  return ocrText
}
