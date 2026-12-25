import { supabase } from './supabase'
import { extractDocumentText, type ExtractionProgress } from './extraction'
import type { SearchableDocument } from './document-search'
import type { Json } from '../types/database'

export const DOCUMENTS_BUCKET = 'docusmart-documents'
export const MAX_FILE_SIZE = 10 * 1024 * 1024

export interface UploadedDocument extends SearchableDocument {
  id: string
  user_id: string
  file_name: string
  file_type: string
  file_size: number | null
  storage_path: string
  created_at: string
  document_type: string | null
  issuer: string | null
  document_date: string | null
  year: number | null
  category: string | null
  category_id: string | null
  ai_suggested_category: string | null
  processing_status: 'pending' | 'processing' | 'processed' | 'review'
  extracted_text: string | null
  processing_error: string | null
  processed_at: string | null
  summary: string | null
  extracted_data: Json
  ai_analysis_status: 'pending' | 'processing' | 'processed' | 'review'
  ai_analysis_error: string | null
}

export interface DocumentAnalysisResult {
  summary: string
  extractedData: Json
  category: string | null
  aiSuggestedCategory: string | null
}

const allowedExtensions = ['pdf', 'doc', 'docx', 'txt', 'jpg', 'jpeg', 'png']
export function validateDocumentFile(file: File): string | null {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? ''

  if (!allowedExtensions.includes(extension)) {
    return 'ניתן להעלות רק קבצי PDF, DOCX, DOC, TXT, JPG, JPEG או PNG.'
  }

  if (file.size === 0) {
    return 'הקובץ שנבחר ריק.'
  }

  if (file.size > MAX_FILE_SIZE) {
    return 'גודל הקובץ המרבי הוא 10 MB.'
  }

  return null
}

export function formatFileSize(bytes: number | null): string {
  if (bytes === null) return 'גודל לא ידוע'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

export function formatDocumentDate(value: string): string {
  return new Intl.DateTimeFormat('he-IL', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(value))
}

export async function fetchUserDocuments(userId: string): Promise<UploadedDocument[]> {
  const { data, error } = await supabase
    .from('documents')
    .select('id,user_id,file_name,file_type,file_size,storage_path,created_at,document_type,issuer,document_date,year,category,category_id,ai_suggested_category,processing_status,extracted_text,processing_error,processed_at,summary,extracted_data,ai_analysis_status,ai_analysis_error')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })

  if (error) throw error

  return (data ?? []).map((document) => ({
    id: document.id,
    user_id: document.user_id,
    file_name: document.file_name ?? 'מסמך ללא שם',
    file_type: document.file_type ?? 'application/octet-stream',
    file_size: document.file_size,
    storage_path: document.storage_path ?? '',
    created_at: document.created_at,
    document_type: document.document_type,
    issuer: document.issuer,
    document_date: document.document_date,
    year: document.year,
    category: document.category,
    category_id: document.category_id,
    ai_suggested_category: document.ai_suggested_category,
    processing_status: document.processing_status,
    extracted_text: document.extracted_text,
    processing_error: document.processing_error,
    processed_at: document.processed_at,
    summary: document.summary,
    extracted_data: document.extracted_data,
    ai_analysis_status: document.ai_analysis_status,
    ai_analysis_error: document.ai_analysis_error,
  }))
}

export async function uploadDocument(userId: string, file: File): Promise<UploadedDocument> {
  const extension = file.name.split('.').pop()?.toLowerCase() ?? 'bin'
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const storagePath = `${userId}/${crypto.randomUUID()}-${safeName}`

  const { error: uploadError } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .upload(storagePath, file, {
      contentType: file.type || `application/${extension}`,
      upsert: false,
    })

  if (uploadError) throw uploadError

  const { data, error: insertError } = await supabase
    .from('documents')
    .insert({
      user_id: userId,
      name: file.name,
      file_name: file.name,
      file_type: file.type || `application/${extension}`,
      file_size: file.size,
      storage_path: storagePath,
      processing_status: 'pending',
    })
    .select('id,user_id,file_name,file_type,file_size,storage_path,created_at,category,category_id,ai_suggested_category,processing_status,extracted_text,processing_error,processed_at')
    .single()

  if (insertError) {
    await supabase.storage.from(DOCUMENTS_BUCKET).remove([storagePath])
    throw insertError
  }

  return {
    id: data.id,
    user_id: data.user_id,
    file_name: data.file_name ?? file.name,
    file_type: data.file_type ?? file.type,
    file_size: data.file_size,
    storage_path: data.storage_path ?? storagePath,
    created_at: data.created_at,
    document_type: null,
    issuer: null,
    document_date: null,
    year: null,
    category: data.category,
    category_id: data.category_id,
    ai_suggested_category: data.ai_suggested_category,
    processing_status: data.processing_status,
    extracted_text: data.extracted_text,
    processing_error: data.processing_error,
    processed_at: data.processed_at,
    summary: null,
    extracted_data: {},
    ai_analysis_status: 'pending',
    ai_analysis_error: null,
  }
}

export async function createDocumentDownloadUrl(storagePath: string): Promise<string> {
  const { data, error } = await supabase.storage
    .from(DOCUMENTS_BUCKET)
    .createSignedUrl(storagePath, 60)

  if (error) throw error
  return data.signedUrl
}

export async function processDocument(
  document: UploadedDocument,
  onProgress?: (progress: ExtractionProgress) => void,
): Promise<UploadedDocument> {
  const processingUpdate = await supabase
    .from('documents')
    .update({
      processing_status: 'processing',
      processing_error: null,
    })
    .eq('id', document.id)
    .eq('user_id', document.user_id)

  if (processingUpdate.error) throw processingUpdate.error

  try {
    const signedUrl = await createDocumentDownloadUrl(document.storage_path)
    const response = await fetch(signedUrl)

    if (!response.ok) {
      throw new Error('לא ניתן לגשת לקובץ למסמך.')
    }

    const fileData = await response.arrayBuffer()
    const result = await extractDocumentText(
      document.file_name,
      document.file_type,
      fileData,
      onProgress,
    )

    const processedAt = new Date().toISOString()
    const { data, error } = await supabase
      .from('documents')
      .update({
        extracted_text: result.text,
        processing_status: 'processed',
        processing_error: null,
        processed_at: processedAt,
      })
      .eq('id', document.id)
      .eq('user_id', document.user_id)
      .select('id,user_id,file_name,file_type,file_size,storage_path,created_at,document_type,issuer,document_date,year,category,category_id,ai_suggested_category,processing_status,extracted_text,processing_error,processed_at,summary,extracted_data,ai_analysis_status,ai_analysis_error')
      .single()

    if (error) throw error

    return {
      id: data.id,
      user_id: data.user_id,
      file_name: data.file_name ?? 'מסמך ללא שם',
      file_type: data.file_type ?? 'application/octet-stream',
      file_size: data.file_size,
      storage_path: data.storage_path ?? '',
      created_at: data.created_at,
      document_type: data.document_type,
      issuer: data.issuer,
      document_date: data.document_date,
      year: data.year,
      category: data.category,
      category_id: data.category_id,
      ai_suggested_category: data.ai_suggested_category,
      processing_status: data.processing_status,
      extracted_text: data.extracted_text,
      processing_error: data.processing_error,
      processed_at: data.processed_at,
      summary: data.summary,
      extracted_data: data.extracted_data,
      ai_analysis_status: data.ai_analysis_status,
      ai_analysis_error: data.ai_analysis_error,
    }
  } catch (error) {
    const technicalMessage = error instanceof Error ? error.message : ''
    const isFriendlyHebrewMessage =
      technicalMessage.includes('לא נמצא')
      || technicalMessage.includes('אינו נתמך')
      || technicalMessage.includes('לא ניתן לגשת')
      || technicalMessage.includes('OCR')
      || technicalMessage.includes('זיהוי')
    const friendlyMessage = isFriendlyHebrewMessage
      ? technicalMessage
      : 'לא ניתן לחלץ את הטקסט כרגע.'

    await supabase
      .from('documents')
      .update({
        processing_status: 'review',
        processing_error: friendlyMessage,
      })
      .eq('id', document.id)
      .eq('user_id', document.user_id)

    throw new Error(friendlyMessage)
  }
}

export async function analyzeDocument(documentId: string): Promise<DocumentAnalysisResult> {
  let data: {
    documentId: string
    aiAnalysisStatus: string
    summary: string
    extractedData: Json
    category: string | null
    aiSuggestedCategory: string | null
    error?: string
  } | null
  let invocationError: unknown

  try {
    const response = await supabase.functions.invoke<{
      documentId: string
      aiAnalysisStatus: string
      summary: string
      extractedData: Json
      category: string | null
      aiSuggestedCategory: string | null
      error?: string
    }>('analyze-document', {
      body: { documentId },
    })
    data = response.data
    invocationError = response.error
  } catch {
    throw new Error('לא ניתן להתחבר לשירות ניתוח המסמכים. בדקו את החיבור ונסו שוב.')
  }

  if (invocationError) {
    throw new Error('ניתוח המסמך נכשל. אפשר לנסות שוב.')
  }

  if (data?.error) {
    const message = data.error === 'Document text has not been extracted.'
      ? 'יש לחלץ את הטקסט מהמסמך לפני הניתוח.'
      : data.error
    throw new Error(message)
  }

  if (
    !data
    || data.documentId !== documentId
    || data.aiAnalysisStatus !== 'processed'
    || typeof data.summary !== 'string'
    || (data.category !== null && typeof data.category !== 'string')
    || (data.aiSuggestedCategory !== null && typeof data.aiSuggestedCategory !== 'string')
    || !data.extractedData
    || typeof data.extractedData !== 'object'
    || Array.isArray(data.extractedData)
  ) {
    throw new Error('התקבלה תוצאה לא תקינה. אפשר לנסות שוב.')
  }

  return {
    summary: data.summary,
    extractedData: data.extractedData,
    category: data.category,
    aiSuggestedCategory: data.aiSuggestedCategory,
  }
}

export async function deleteDocument(document: UploadedDocument): Promise<void> {
  const { error: databaseError } = await supabase
    .from('documents')
    .delete()
    .eq('id', document.id)
    .eq('user_id', document.user_id)

  if (databaseError) throw databaseError

  if (document.storage_path) {
    const { error: storageError } = await supabase.storage
      .from(DOCUMENTS_BUCKET)
      .remove([document.storage_path])

    if (storageError) throw storageError
  }
}
