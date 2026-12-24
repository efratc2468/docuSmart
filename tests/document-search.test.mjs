import assert from 'node:assert/strict'
import test from 'node:test'
import { filterDocuments } from '../src/lib/document-search.ts'

const documents = [
  {
    id: 'insurer-invoice',
    file_name: 'חשבונית_בריאות_2025.pdf',
    document_type: 'חשבונית מס',
    issuer: 'חברת הביטוח',
    document_date: '2025-03-15',
    year: 2025,
    summary: 'חשבונית עבור שירותי ביטוח רפואי',
    extracted_data: { policy_number: 'P-100' },
  },
  {
    id: 'tax-certificate',
    file_name: 'תעודה_רשות_המסים.pdf',
    document_type: 'תעודה',
    issuer: 'רשות המסים',
    document_date: '2024-06-02',
    year: 2024,
    summary: 'אישור תשלום מס הכנסה',
    extracted_data: { reference_number: 'T-200' },
  },
  {
    id: 'unanalysed-receipt',
    file_name: 'קבלה-ועד-בית.txt',
    document_type: null,
    issuer: null,
    document_date: null,
    year: null,
    summary: null,
    extracted_data: {},
  },
  {
    id: 'project-plan',
    file_name: 'פרויקט_שנתי.pdf',
    document_type: null,
    issuer: null,
    document_date: null,
    year: null,
    summary: null,
    extracted_data: {},
  },
  {
    id: 'heated-document',
    file_name: 'חומם_תעשייתי.pdf',
    document_type: null,
    issuer: null,
    document_date: null,
    year: null,
    summary: null,
    extracted_data: {},
  },
]

function search(query, filters = {}) {
  return filterDocuments(documents, {
    query,
    documentType: '',
    year: '',
    ...filters,
  }).map((document) => document.id)
}

test('finds invoices by a Hebrew query containing a year', () => {
  assert.deepEqual(search('חשבוניות משנת 2025'), ['insurer-invoice'])
})

test('finds documents by their name', () => {
  assert.deepEqual(search('קבלה-ועד-בית'), ['unanalysed-receipt'])
})

test('finds documents by issuer in a natural Hebrew query', () => {
  assert.deepEqual(search('מסמכים מחברת הביטוח'), ['insurer-invoice'])
})

test('finds documents by document type', () => {
  assert.deepEqual(search('תעודות'), ['tax-certificate'])
})

test('filters by year without a text query', () => {
  assert.deepEqual(search('', { year: '2024' }), ['tax-certificate'])
})

test('combines text, document type, and year filters', () => {
  assert.deepEqual(
    search('חשבוניות משנת 2025', { documentType: 'חשבונית מס', year: '2025' }),
    ['insurer-invoice'],
  )
})

test('returns no documents when the query does not match', () => {
  assert.deepEqual(search('מסמכי שכר משנת 2030'), [])
})

test('normalizes Hebrew prefixes and plural forms', () => {
  assert.deepEqual(search('תעודות מרשות המסים'), ['tax-certificate'])
})

test('searches documents without AI analysis by their names', () => {
  assert.deepEqual(search('קבלה'), ['unanalysed-receipt'])
})

test('searches analyzed summary and extracted data', () => {
  assert.deepEqual(search('שירותי ביטוח'), ['insurer-invoice'])
  assert.deepEqual(search('P-100'), ['insurer-invoice'])
})

test('finds Hebrew words by partial prefixes', () => {
  assert.deepEqual(search('פרו'), ['project-plan'])
  assert.deepEqual(search('חשב'), ['insurer-invoice'])
})

test('finds a partial match from the middle of a Hebrew word', () => {
  assert.deepEqual(search('ריאו'), ['insurer-invoice'])
})

test('normalizes final Hebrew letters for partial matches', () => {
  assert.deepEqual(search('חום'), ['heated-document'])
})

test('matches every query word and tolerates extra whitespace and punctuation', () => {
  assert.deepEqual(search('  פרו,   שנתי! '), ['project-plan'])
  assert.deepEqual(search('פרו חסר'), [])
})

test('does not apply partial matching to very short query terms', () => {
  assert.deepEqual(search('פר'), [])
})

test('does not return all documents for a query containing only ignored terms', () => {
  assert.deepEqual(search('עם'), [])
})
