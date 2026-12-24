export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type ProcessingStatus = 'pending' | 'processing' | 'processed' | 'review'
export type AiAnalysisStatus = 'pending' | 'processing' | 'processed' | 'review'

export interface Database {
  public: {
    Tables: {
      categories: {
        Row: {
          id: string
          user_id: string
          name: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          name: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      documents: {
        Row: {
          id: string
          user_id: string
          name: string
          file_name: string | null
          file_type: string | null
          file_size: number | null
          extracted_text: string | null
          processing_error: string | null
          processed_at: string | null
          document_type: string | null
          issuer: string | null
          document_date: string | null
          year: number | null
          category: string | null
          category_id: string | null
          ai_suggested_category: string | null
          reference_number: string | null
          amount: number | null
          valid_from: string | null
          valid_until: string | null
          summary: string | null
          extracted_data: Json
          ai_analysis_status: AiAnalysisStatus
          ai_analysis_error: string | null
          ai_analyzed_at: string | null
          processing_status: ProcessingStatus
          storage_path: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          user_id?: string
          name: string
          file_name?: string | null
          file_type?: string | null
          file_size?: number | null
          extracted_text?: string | null
          processing_error?: string | null
          processed_at?: string | null
          document_type?: string | null
          issuer?: string | null
          document_date?: string | null
          year?: number | null
          category?: string | null
          category_id?: string | null
          ai_suggested_category?: string | null
          reference_number?: string | null
          amount?: number | null
          valid_from?: string | null
          valid_until?: string | null
          summary?: string | null
          extracted_data?: Json
          ai_analysis_status?: AiAnalysisStatus
          ai_analysis_error?: string | null
          ai_analyzed_at?: string | null
          processing_status?: ProcessingStatus
          storage_path?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          name?: string
          file_name?: string | null
          file_type?: string | null
          file_size?: number | null
          extracted_text?: string | null
          processing_error?: string | null
          processed_at?: string | null
          document_type?: string | null
          issuer?: string | null
          document_date?: string | null
          year?: number | null
          category?: string | null
          category_id?: string | null
          ai_suggested_category?: string | null
          reference_number?: string | null
          amount?: number | null
          valid_from?: string | null
          valid_until?: string | null
          summary?: string | null
          extracted_data?: Json
          ai_analysis_status?: AiAnalysisStatus
          ai_analysis_error?: string | null
          ai_analyzed_at?: string | null
          processing_status?: ProcessingStatus
          storage_path?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: 'documents_category_user_fkey'
            columns: ['category_id', 'user_id']
            isOneToOne: false
            referencedRelation: 'categories'
            referencedColumns: ['id', 'user_id']
          },
        ]
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
