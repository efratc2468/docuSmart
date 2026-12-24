import type { ImageLike, Worker } from 'tesseract.js'
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import {
  extractPdfTextWithOcrFallback,
  getExtractableDocumentType,
  type ExtractionProgress,
} from './extraction-routing'

export { getExtractableDocumentType } from './extraction-routing'
export type { ExtractionProgress } from './extraction-routing'

export interface ExtractionResult {
  text: string
}

interface OcrContext {
  pageNumber?: number
  totalPages?: number
}

function createOcrProgressHandler(
  onProgress?: (progress: ExtractionProgress) => void,
  context: OcrContext = {},
) {
  return ({ status, progress }: { status: string; progress: number }) => {
    const stage = status === 'recognizing text' ? 'recognizing' : 'loading'
    const normalizedProgress = Math.min(1, Math.max(0, progress))
    const overallProgress =
      stage === 'recognizing' && context.pageNumber && context.totalPages
        ? (context.pageNumber - 1 + normalizedProgress) / context.totalPages
        : normalizedProgress

    onProgress?.({
      stage,
      progress: overallProgress,
      pageNumber: context.pageNumber,
      totalPages: context.totalPages,
    })
  }
}

async function withOcrWorker<T>(
  context: OcrContext,
  onProgress: ((progress: ExtractionProgress) => void) | undefined,
  recognize: (worker: Worker) => Promise<T>,
): Promise<T> {
  let worker: Worker | null = null

  try {
    const { createWorker } = await import('tesseract.js')
    const assetRoot = `${import.meta.env.BASE_URL}ocr-assets`
    worker = await createWorker('heb+eng', 1, {
      corePath: `${assetRoot}/core`,
      langPath: `${assetRoot}/lang`,
      workerPath: `${assetRoot}/worker.min.js`,
      cacheMethod: 'write',
      logger: createOcrProgressHandler(onProgress, context),
    })
    return await recognize(worker)
  } catch (error) {
    if (error instanceof Error && error.message.includes('לא זוהה טקסט')) {
      throw error
    }

    throw new Error('זיהוי OCR נכשל. נסו שוב או העלו תמונה ברורה יותר.', { cause: error })
  } finally {
    if (worker) await worker.terminate()
  }
}

async function recognizeImage(
  image: ImageLike,
  onProgress?: (progress: ExtractionProgress) => void,
): Promise<string> {
  const result = await withOcrWorker(
    { pageNumber: 1, totalPages: 1 },
    onProgress,
    (worker) => worker.recognize(image),
  )
  const text = result.data.text.trim()

  if (!text) {
    throw new Error('לא זוהה טקסט בקובץ באמצעות OCR.')
  }

  return text
}

async function extractPdfPageText(document: import('pdfjs-dist').PDFDocumentProxy): Promise<string> {
  const pages: string[] = []

  for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
    const page = await document.getPage(pageNumber)
    try {
      const content = await page.getTextContent()
      const pageText = content.items
        .map((item) => ('str' in item ? item.str : ''))
        .join(' ')
        .trim()

      if (pageText) pages.push(pageText)
    } finally {
      page.cleanup()
    }
  }

  return pages.join('\n\n').trim()
}

async function extractScannedPdfText(
  document: import('pdfjs-dist').PDFDocumentProxy,
  onProgress?: (progress: ExtractionProgress) => void,
): Promise<string> {
  const context: OcrContext = { totalPages: document.numPages }

  return withOcrWorker(context, onProgress, async (worker) => {
    const pages: string[] = []

    for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
      context.pageNumber = pageNumber
      const page = await document.getPage(pageNumber)
      const viewport = page.getViewport({ scale: 2 })
      const canvas = window.document.createElement('canvas')
      canvas.width = Math.ceil(viewport.width)
      canvas.height = Math.ceil(viewport.height)

      try {
        await page.render({ canvas, viewport }).promise
        const result = await worker.recognize(canvas)
        const text = result.data.text.trim()
        if (text) pages.push(text)
      } finally {
        canvas.width = 0
        canvas.height = 0
        page.cleanup()
      }
    }

    return pages.join('\n\n').trim()
  })
}

async function extractPdfText(
  data: ArrayBuffer,
  onProgress?: (progress: ExtractionProgress) => void,
): Promise<string> {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc = pdfWorkerUrl
  const loadingTask = pdfjs.getDocument({ data: new Uint8Array(data) })

  try {
    const document = await loadingTask.promise
    const extractedText = await extractPdfPageText(document)

    const text = await extractPdfTextWithOcrFallback(
      extractedText,
      () => extractScannedPdfText(document, onProgress),
    )
    return text
  } finally {
    await loadingTask.destroy()
  }
}

async function extractImageText(
  fileName: string,
  fileType: string,
  data: ArrayBuffer,
  onProgress?: (progress: ExtractionProgress) => void,
): Promise<string> {
  const extension = fileName.split('.').pop()?.toLowerCase()
  const mimeType = fileType.startsWith('image/')
    ? fileType
    : extension === 'png'
      ? 'image/png'
      : 'image/jpeg'

  return recognizeImage(new Blob([data], { type: mimeType }), onProgress)
}

export async function extractDocumentText(
  fileName: string,
  fileType: string,
  data: ArrayBuffer,
  onProgress?: (progress: ExtractionProgress) => void,
): Promise<ExtractionResult> {
  const documentType = getExtractableDocumentType(fileName, fileType)

  if (!documentType) {
    throw new Error('סוג קובץ זה אינו נתמך לחילוץ טקסט כרגע.')
  }

  let text = ''

  if (documentType === 'pdf') {
    text = await extractPdfText(data, onProgress)
  } else if (documentType === 'image') {
    text = await extractImageText(fileName, fileType, data, onProgress)
  } else if (documentType === 'docx') {
    const mammoth = (await import('mammoth')).default
    const result = await mammoth.extractRawText({ arrayBuffer: data })
    text = result.value.trim()
  } else {
    text = new TextDecoder('utf-8').decode(data).trim()
  }

  if (!text) {
    throw new Error('לא נמצא טקסט בקובץ.')
  }

  return { text }
}
