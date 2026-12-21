export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type ProcessingStatus = 'pending' | 'processing' | 'processed' | 'review'

export interface Database {
  public: {
    Tables: {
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
          reference_number: string | null
          amount: number | null
          valid_from: string | null
          valid_until: string | null
          summary: string | null
          extracted_data: Json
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
          reference_number?: string | null
          amount?: number | null
          valid_from?: string | null
          valid_until?: string | null
          summary?: string | null
          extracted_data?: Json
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
          reference_number?: string | null
          amount?: number | null
          valid_from?: string | null
          valid_until?: string | null
          summary?: string | null
          extracted_data?: Json
          processing_status?: ProcessingStatus
          storage_path?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
