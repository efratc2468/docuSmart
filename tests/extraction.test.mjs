import assert from 'node:assert/strict'
import test from 'node:test'
import {
  extractPdfTextWithOcrFallback,
  getExtractableDocumentType,
} from '../src/lib/extraction-routing.ts'

test('preserves existing PDF, DOCX and TXT extraction routes', () => {
  assert.equal(getExtractableDocumentType('regular.pdf', 'application/pdf'), 'pdf')
  assert.equal(
    getExtractableDocumentType(
      'document.docx',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ),
    'docx',
  )
  assert.equal(getExtractableDocumentType('notes.txt', 'text/plain'), 'txt')
})

test('routes JPG, JPEG and PNG files to local OCR', () => {
  assert.equal(getExtractableDocumentType('scan.jpg', 'image/jpeg'), 'image')
  assert.equal(getExtractableDocumentType('scan.jpeg', ''), 'image')
  assert.equal(getExtractableDocumentType('scan.png', 'image/png'), 'image')
  assert.equal(getExtractableDocumentType('scan.bin', 'image/png'), 'image')
})

test('keeps extracted PDF text without invoking OCR', async () => {
  let ocrCalled = false
  const text = await extractPdfTextWithOcrFallback('  searchable PDF text  ', async () => {
    ocrCalled = true
    return 'unexpected OCR result'
  })

  assert.equal(text, 'searchable PDF text')
  assert.equal(ocrCalled, false)
})

test('uses OCR when a scanned PDF has no extractable text', async () => {
  let ocrCalled = false
  const text = await extractPdfTextWithOcrFallback(' \n ', async () => {
    ocrCalled = true
    return 'טקסט שזוהה בעברית'
  })

  assert.equal(text, 'טקסט שזוהה בעברית')
  assert.equal(ocrCalled, true)
})

test('reports a Hebrew error when OCR finds no text', async () => {
  await assert.rejects(
    extractPdfTextWithOcrFallback('', async () => ''),
    /לא זוהה טקסט במסמך גם לאחר הפעלת OCR/,
  )
})

test('rejects unsupported image types', () => {
  assert.equal(getExtractableDocumentType('animation.gif', 'image/gif'), null)
})
