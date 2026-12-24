import type { Json } from '../types/database'

export interface SearchableDocument {
  file_name: string
  document_type: string | null
  issuer: string | null
  document_date: string | null
  year: number | null
  summary: string | null
  extracted_data: Json
}

export interface DocumentSearchFilters {
  query: string
  documentType: string
  year: string
}

const ignoredSearchTerms = new Set([
  'מסמך',
  'מסמכים',
  'מסמכי',
  'משנת',
  'בשנת',
  'שנת',
  'לשנת',
  'בשנה',
  'של',
  'את',
  'עם',
  'עבור',
  'לפי',
])

const minimumPartialMatchLength = 3

const finalLetterEquivalents: Record<string, string> = {
  ך: 'כ',
  ם: 'מ',
  ן: 'נ',
  ף: 'פ',
  ץ: 'צ',
}

function normalizeSearchToken(token: string): string {
  return token.toLowerCase().replace(
    /[ךםןףץ]/g,
    (letter) => finalLetterEquivalents[letter] ?? letter,
  )
}

function expandSearchToken(token: string): string[] {
  const original = token.toLowerCase()
  const candidates = new Set([original])

  if (original === 'מחברת') candidates.add('חברת')
  if (original === 'מרשות') candidates.add('רשות')
  if (original.length > 3 && /^[והבכלש]/.test(original)) {
    candidates.add(original.slice(1))
  }

  if ([...candidates].some((candidate) => ignoredSearchTerms.has(candidate))) return []

  const expanded = new Set<string>()
  for (const candidate of candidates) {
    expanded.add(normalizeSearchToken(candidate))
    if (candidate.endsWith('יות')) {
      expanded.add(normalizeSearchToken(`${candidate.slice(0, -3)}ית`))
    }
    if (candidate.endsWith('ות')) {
      expanded.add(normalizeSearchToken(`${candidate.slice(0, -2)}ה`))
    }
    if (candidate.endsWith('ים')) {
      expanded.add(normalizeSearchToken(candidate.slice(0, -2)))
    }
  }

  return [...expanded]
}

function tokenizeSearchText(value: string): string[] {
  return value
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean)
}

function getDocumentSearchText(document: SearchableDocument): string {
  return [
    document.file_name,
    document.document_type ?? '',
    document.issuer ?? '',
    document.document_date ?? '',
    document.year?.toString() ?? '',
    document.summary ?? '',
    JSON.stringify(document.extracted_data),
  ].join(' ')
}

function matchesSearchTerm(documentTerms: Set<string>, queryTerms: string[]): boolean {
  return queryTerms.some((queryTerm) => {
    if (documentTerms.has(queryTerm)) return true
    if ([...queryTerm].length < minimumPartialMatchLength) return false

    return [...documentTerms].some((documentTerm) => documentTerm.includes(queryTerm))
  })
}

export function filterDocuments<T extends SearchableDocument>(
  documents: T[],
  filters: DocumentSearchFilters,
): T[] {
  const query = filters.query.trim()
  const queryYear = query.match(/\b(?:19|20)\d{2}\b/)?.[0] ?? ''
  const requestedYears = [filters.year, queryYear].filter(Boolean).map(Number)
  const queryTerms = tokenizeSearchText(query.replace(/\b(?:19|20)\d{2}\b/g, ' '))
    .map(expandSearchToken)
    .filter((terms) => terms.length > 0)

  if (query && queryTerms.length === 0 && requestedYears.length === 0) return []

  return documents.filter((document) => {
    if (filters.documentType && document.document_type !== filters.documentType) return false

    const documentYear = document.year
      ?? (document.document_date ? Number(document.document_date.slice(0, 4)) : null)
    if (requestedYears.some((year) => documentYear !== year)) return false

    if (queryTerms.length === 0) return true

    const documentTerms = new Set(
      tokenizeSearchText(getDocumentSearchText(document)).flatMap(expandSearchToken),
    )
    return queryTerms.every((terms) => matchesSearchTerm(documentTerms, terms))
  })
}
