import { supabase } from './supabase'
import type { Database } from '../types/database'

export type UserCategory = Database['public']['Tables']['categories']['Row']

function normalizeCategoryName(name: string): string {
  return name.replace(/\s+/gu, ' ').trim()
}

function throwCategoryWriteError(error: { code: string }): never {
  if (error.code === '23505') {
    throw new Error('כבר קיימת קטגוריה בשם זה.')
  }

  throw error
}

function requireUserId(userId: string): void {
  if (!userId.trim()) {
    throw new Error('נדרשת התחברות כדי לנהל קטגוריות ומסמכים.')
  }
}

export async function fetchUserCategories(userId: string): Promise<UserCategory[]> {
  requireUserId(userId)

  const { data, error } = await supabase
    .from('categories')
    .select('*')
    .eq('user_id', userId)
    .order('name', { ascending: true })

  if (error) throw error
  return data ?? []
}

export async function createCategory(userId: string, name: string): Promise<UserCategory> {
  requireUserId(userId)
  const normalizedName = normalizeCategoryName(name)

  if (!normalizedName) {
    throw new Error('יש להזין שם קטגוריה.')
  }

  const { data, error } = await supabase
    .from('categories')
    .insert({ user_id: userId, name: normalizedName })
    .select('*')
    .single()

  if (error) throwCategoryWriteError(error)
  return data
}

export async function updateCategory(
  userId: string,
  categoryId: string,
  name: string,
): Promise<UserCategory> {
  requireUserId(userId)
  const normalizedName = normalizeCategoryName(name)

  if (!normalizedName) {
    throw new Error('יש להזין שם קטגוריה.')
  }

  const { data, error } = await supabase
    .from('categories')
    .update({ name: normalizedName })
    .eq('id', categoryId)
    .eq('user_id', userId)
    .select('*')
    .maybeSingle()

  if (error) throwCategoryWriteError(error)
  if (!data) {
    throw new Error('הקטגוריה לא נמצאה או שאין הרשאה לעדכן אותה.')
  }

  return data
}

export async function deleteCategory(userId: string, categoryId: string): Promise<void> {
  requireUserId(userId)

  const { data, error } = await supabase
    .from('categories')
    .delete()
    .eq('id', categoryId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle()

  if (error) throw error
  if (!data) {
    throw new Error('הקטגוריה לא נמצאה או שאין הרשאה למחוק אותה.')
  }
}

export async function assignCategoryToDocument(
  userId: string,
  documentId: string,
  categoryId: string,
): Promise<void> {
  requireUserId(userId)

  const { data: category, error: categoryError } = await supabase
    .from('categories')
    .select('id')
    .eq('id', categoryId)
    .eq('user_id', userId)
    .maybeSingle()

  if (categoryError) throw categoryError
  if (!category) {
    throw new Error('הקטגוריה לא נמצאה או שאינה שייכת למשתמש הנוכחי.')
  }

  const { data: document, error: documentError } = await supabase
    .from('documents')
    .update({ category_id: categoryId })
    .eq('id', documentId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle()

  if (documentError) throw documentError
  if (!document) {
    throw new Error('המסמך לא נמצא או שאין הרשאה לעדכן אותו.')
  }
}

export async function acceptCategorySuggestion(
  userId: string,
  documentId: string,
  categoryId: string,
): Promise<void> {
  requireUserId(userId)

  const { data: category, error: categoryError } = await supabase
    .from('categories')
    .select('id')
    .eq('id', categoryId)
    .eq('user_id', userId)
    .maybeSingle()

  if (categoryError) throw categoryError
  if (!category) {
    throw new Error('הקטגוריה לא נמצאה או שאינה שייכת למשתמש הנוכחי.')
  }

  const { data: document, error: documentError } = await supabase
    .from('documents')
    .update({ category_id: categoryId, ai_suggested_category: null })
    .eq('id', documentId)
    .eq('user_id', userId)
    .is('category_id', null)
    .select('id')
    .maybeSingle()

  if (documentError) throw documentError
  if (!document) {
    throw new Error('המסמך כבר משויך לקטגוריה או שאין הרשאה לעדכן אותו.')
  }
}

export async function rejectCategorySuggestion(userId: string, documentId: string): Promise<void> {
  requireUserId(userId)

  const { data, error } = await supabase
    .from('documents')
    .update({ ai_suggested_category: null })
    .eq('id', documentId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle()

  if (error) throw error
  if (!data) {
    throw new Error('המסמך לא נמצא או שאין הרשאה לעדכן אותו.')
  }
}

export async function removeCategoryFromDocument(
  userId: string,
  documentId: string,
): Promise<void> {
  requireUserId(userId)

  const { data, error } = await supabase
    .from('documents')
    .update({ category_id: null })
    .eq('id', documentId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle()

  if (error) throw error
  if (!data) {
    throw new Error('המסמך לא נמצא או שאין הרשאה לעדכן אותו.')
  }
}
