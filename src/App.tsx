import { Fragment, useCallback, useEffect, useReducer, useRef, useState, type FormEvent, type ReactNode, type RefObject } from 'react'
import { useAuth } from './auth/useAuth'
import {
  acceptCategorySuggestion,
  assignCategoryToDocument,
  createCategory,
  deleteCategory,
  fetchUserCategories,
  rejectCategorySuggestion,
  removeCategoryFromDocument,
  updateCategory,
  type UserCategory,
} from './lib/categories'
import {
  analyzeDocument,
  createDocumentDownloadUrl,
  deleteDocument,
  fetchUserDocuments,
  formatDocumentDate,
  formatFileSize,
  uploadDocument,
  validateDocumentFile,
  processDocument,
  type UploadedDocument,
} from './lib/documents'
import { filterDocuments } from './lib/document-search'
import { getExtractableDocumentType } from './lib/extraction'
import type { ExtractionProgress } from './lib/extraction-routing'
import { calculateStorageUsage, formatStorageUsage } from './lib/storage-usage'
import { useThemePreference } from './theme/ThemeContext'

type IconName =
  | 'home'
  | 'documents'
  | 'search'
  | 'categories'
  | 'settings'
  | 'upload'
  | 'menu'
  | 'close'
  | 'pdf'
  | 'image'
  | 'document'
  | 'sparkles'
  | 'clock'
  | 'folder'
  | 'chevron'
  | 'eye'
  | 'trash'
  | 'refresh'

interface IconProps {
  name: IconName
  className?: string
}

const iconPaths: Record<IconName, ReactNode> = {
  home: <><path d="M3 11.5 12 4l9 7.5" /><path d="M5.5 10v9.5h13V10M9.5 19.5v-6h5v6" /></>,
  documents: <><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v5h5M10 12h5M10 16h5" /></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m15.5 15.5 5 5" /></>,
  categories: <><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><rect x="14" y="14" width="7" height="7" rx="1" /></>,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1-1.8 1.8-.1-.1a1.7 1.7 0 0 0-1.9-.3 1.7 1.7 0 0 0-1 1.6v.2h-2.6V20a1.7 1.7 0 0 0-1-1.6 1.7 1.7 0 0 0-1.9.3l-.1.1L7.6 17l.1-.1a1.7 1.7 0 0 0 .3-1.9A1.7 1.7 0 0 0 6.4 14H6v-2.6h.4a1.7 1.7 0 0 0 1.6-1 1.7 1.7 0 0 0-.3-1.9L7.6 8l1.8-1.8.1.1a1.7 1.7 0 0 0 1.9.3 1.7 1.7 0 0 0 1-1.6v-.2H15V5a1.7 1.7 0 0 0 1 1.6 1.7 1.7 0 0 0 1.9-.3l.1-.1L19.8 8l-.1.1a1.7 1.7 0 0 0-.3 1.9 1.7 1.7 0 0 0 1.6 1h.2V14H21a1.7 1.7 0 0 0-1.6 1Z" /></>,
  upload: <><path d="M12 16V4M7.5 8.5 12 4l4.5 4.5" /><path d="M5 20h14" /></>,
  menu: <><path d="M4 7h16M4 12h16M4 17h16" /></>,
  close: <><path d="m5 5 14 14M19 5 5 19" /></>,
  pdf: <><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v5h5M9.5 15h6M9.5 18h4" /></>,
  image: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9" r="1.5" /><path d="m5 18 4.5-4.5 3 3 2.5-2.5 4 4" /></>,
  document: <><path d="M7 3h7l4 4v14H7z" /><path d="M14 3v5h5M10 12h5M10 16h5" /></>,
  sparkles: <><path d="m12 3 1.2 3.8L17 8l-3.8 1.2L12 13l-1.2-3.8L7 8l3.8-1.2L12 3Z" /><path d="m18.5 14 .7 2.3 2.3.7-2.3.7-.7 2.3-.7-2.3-2.3-.7 2.3-.7.7-2.3ZM5 13l.7 2.3 2.3.7-2.3.7L5 19l-.7-2.3-2.3-.7 2.3-.7L5 13Z" /></>,
  clock: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3.5 2" /></>,
  folder: <><path d="M3 6h7l2 2h9v11H3z" /></>,
  chevron: <path d="m9 6 6 6-6 6" />,
  eye: <><path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
  trash: <><path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" /><path d="M10 11v5M14 11v5" /></>,
  refresh: <><path d="M20 11a8 8 0 0 0-14.7-3L3 11" /><path d="M3 4v7h7" /><path d="M4 13a8 8 0 0 0 14.7 3L21 13" /><path d="M21 20v-7h-7" /></>,
}

function Icon({ name, className = 'h-5 w-5' }: IconProps) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {iconPaths[name]}
    </svg>
  )
}

interface NavigationItem {
  label: string
  icon: IconName
  href?: string
  disabled?: boolean
  page?: 'home' | 'categories' | 'settings'
}

type DashboardPage = 'home' | 'categories' | 'categoryDocuments' | 'categoryAssignments' | 'categorySuggestions' | 'settings'

const navigationItems: NavigationItem[] = [
  { label: 'דף הבית', icon: 'home', href: '#page-top', page: 'home' },
  { label: 'המסמכים שלי', icon: 'documents', href: '#documents-section', page: 'home' },
  { label: 'חיפוש חכם', icon: 'search', href: '#document-search-section', page: 'home' },
  { label: 'קטגוריות', icon: 'categories', page: 'categories' },
  { label: 'הגדרות', icon: 'settings', page: 'settings' },
]

function normalizeCategoryName(name: string): string {
  return name.replace(/\s+/gu, ' ').trim().toLowerCase()
}

function useKeyboardFocusTrap<T extends HTMLElement>(
  active: boolean,
  containerRef: RefObject<T | null>,
  onEscape: () => void,
) {
  const onEscapeRef = useRef(onEscape)

  useEffect(() => {
    onEscapeRef.current = onEscape
  }, [onEscape])

  useEffect(() => {
    if (!active) return

    const container = containerRef.current
    if (!container) return

    const previouslyFocused = document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null
    const previousBodyOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const getFocusableElements = () => Array.from(
      container.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    ).filter((element) => element.getClientRects().length > 0)

    const focusableElements = getFocusableElements()
    ;(focusableElements[0] ?? container).focus()

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault()
        onEscapeRef.current()
        return
      }

      if (event.key !== 'Tab') return

      const currentFocusableElements = getFocusableElements()
      if (currentFocusableElements.length === 0) {
        event.preventDefault()
        container.focus()
        return
      }

      const firstElement = currentFocusableElements[0]
      const lastElement = currentFocusableElements[currentFocusableElements.length - 1]
      const focusIsOutside = !container.contains(document.activeElement)

      if (event.shiftKey && (document.activeElement === firstElement || focusIsOutside)) {
        event.preventDefault()
        lastElement.focus()
      } else if (!event.shiftKey && (document.activeElement === lastElement || focusIsOutside)) {
        event.preventDefault()
        firstElement.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousBodyOverflow
      if (previouslyFocused?.isConnected) previouslyFocused.focus()
    }
  }, [active, containerRef])
}

function Sidebar({
  open,
  onClose,
  activePage,
  onNavigate,
  storageBytes,
  storageHasUnknownSizes,
  storageLoading,
  storageReady,
}: {
  open: boolean
  onClose: () => void
  activePage: DashboardPage
  onNavigate: (page: 'home' | 'categories' | 'settings') => void
  storageBytes: number
  storageHasUnknownSizes: boolean
  storageLoading: boolean
  storageReady: boolean
}) {
  const sidebarRef = useRef<HTMLElement>(null)
  const [desktopLayout, setDesktopLayout] = useState(false)

  useEffect(() => {
    const mediaQuery = window.matchMedia('(min-width: 1024px)')
    const updateDesktopLayout = () => setDesktopLayout(mediaQuery.matches)
    updateDesktopLayout()
    mediaQuery.addEventListener('change', updateDesktopLayout)
    return () => mediaQuery.removeEventListener('change', updateDesktopLayout)
  }, [])

  useKeyboardFocusTrap(open, sidebarRef, onClose)

  const hiddenOnMobile = !open && !desktopLayout

  const isCategoryPage = activePage === 'categories'
    || activePage === 'categoryDocuments'
    || activePage === 'categoryAssignments'
    || activePage === 'categorySuggestions'

  return (
    <>
      {open && (
        <button
          type="button"
          className="fixed inset-0 z-40 bg-slate-950/30 backdrop-blur-sm lg:hidden"
          onClick={onClose}
          aria-label="סגירת תפריט"
        />
      )}
      <aside
        ref={sidebarRef}
        tabIndex={-1}
        aria-label="תפריט ניווט"
        aria-hidden={hiddenOnMobile}
        inert={hiddenOnMobile}
        className={`fixed right-0 top-0 z-50 flex h-dvh w-64 flex-col border-l border-slate-200 bg-white px-4 py-5 transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex h-12 items-center justify-between px-2">
          <a
            href="#page-top"
            onClick={() => {
              onNavigate('home')
              onClose()
            }}
            className="flex items-center gap-3 text-slate-900"
            aria-label="DocuSmart - דף הבית"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-200">
              <Icon name="documents" className="h-5 w-5" />
            </span>
            <span className="text-xl font-bold tracking-tight">DocuSmart</span>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
            aria-label="סגירת תפריט"
          >
            <Icon name="close" />
          </button>
        </div>

        <nav className="mt-8 space-y-1" aria-label="ניווט ראשי">
          {navigationItems.map((item) => (
            item.disabled ? (
              <span
                key={item.label}
                aria-disabled="true"
                className="flex cursor-not-allowed items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium text-slate-400"
              >
                <Icon name={item.icon} className="h-5 w-5" />
                <span>{item.label}</span>
              </span>
            ) : item.page === 'categories' || item.page === 'settings' ? (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  if (item.page !== 'categories' && item.page !== 'settings') return
                  onNavigate(item.page)
                  onClose()
                }}
                aria-current={activePage === item.page ? 'page' : undefined}
                className={`flex w-full items-center gap-3 rounded-xl px-3 py-3 text-right text-sm font-medium transition-colors ${
                  (item.page === 'categories' ? isCategoryPage : activePage === item.page)
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
                }`}
              >
                <Icon name={item.icon} className="h-5 w-5" />
                <span>{item.label}</span>
              </button>
            ) : (
              <a
                key={item.label}
                href={item.href}
                onClick={(event) => {
                  if (activePage !== 'home' && item.href !== '#page-top') {
                    event.preventDefault()
                    onNavigate('home')
                    requestAnimationFrame(() => {
                      requestAnimationFrame(() => {
                        document.querySelector(item.href ?? '')?.scrollIntoView({ behavior: 'smooth' })
                      })
                    })
                  } else {
                    onNavigate('home')
                  }
                  onClose()
                }}
                aria-current={activePage === 'home' && item.label === 'דף הבית' ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                  activePage === 'home' && item.label === 'דף הבית'
                    ? 'bg-indigo-50 text-indigo-700'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
                }`}
              >
                <Icon name={item.icon} className="h-5 w-5" />
                <span>{item.label}</span>
              </a>
            )
          ))}
        </nav>

        <div className="mt-auto rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4">
          <div className="flex items-center gap-2 text-indigo-700">
            <Icon name="sparkles" className="h-5 w-5" />
            <span className="text-sm font-bold">שטח אחסון</span>
          </div>
          <p className="mt-2 text-xs text-slate-500" aria-live="polite">
            {storageLoading
              ? 'טוען נתוני אחסון...'
              : !storageReady
                ? 'לא ניתן לטעון נתוני אחסון.'
                : formatStorageUsage({
                    totalBytes: storageBytes,
                    hasUnknownSizes: storageHasUnknownSizes,
                  })}
          </p>
          {storageReady && !storageLoading && storageHasUnknownSizes && (
            <p className="mt-1 text-xs text-slate-500">קיימים מסמכים שגודלם אינו ידוע.</p>
          )}
        </div>
      </aside>
    </>
  )
}

function StatCard({
  title,
  value,
  note,
  icon,
  iconClass,
}: {
  title: string
  value: string
  note: string
  icon: IconName
  iconClass: string
}) {
  return (
    <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-slate-950">{value}</p>
        </div>
        <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconClass}`}>
          <Icon name={icon} className="h-5 w-5" />
        </span>
      </div>
      <p className="mt-3 text-xs text-slate-500">{note}</p>
    </article>
  )
}

function DocumentTypeIcon({ fileType }: { fileType: string }) {
  const isImage = fileType.startsWith('image/')
  const isPdf = fileType === 'application/pdf'
  const styles = isPdf
    ? 'bg-red-50 text-red-600'
    : isImage
      ? 'bg-violet-50 text-violet-600'
      : 'bg-sky-50 text-sky-600'

  return (
    <span className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${styles}`}>
      <Icon name={isPdf ? 'pdf' : isImage ? 'image' : 'document'} className="h-5 w-5" />
    </span>
  )
}

interface DocumentProcessingProgress {
  documentId: string
  stage: 'preparing' | ExtractionProgress['stage']
  progress: number | null
  pageNumber?: number
  totalPages?: number
}

function getProcessingProgressText(progress: DocumentProcessingProgress): string {
  if (progress.stage === 'preparing') return 'מכין חילוץ טקסט...'
  if (progress.stage === 'loading') return 'טוען רכיבי OCR...'

  const page = progress.totalPages
    ? ` (עמוד ${progress.pageNumber ?? 1} מתוך ${progress.totalPages})`
    : ''
  return `מזהה טקסט${page}...`
}

function ExtractionProgressIndicator({ progress }: { progress: DocumentProcessingProgress }) {
  const percentage = progress.progress === null
    ? null
    : Math.round(Math.min(1, Math.max(0, progress.progress)) * 100)
  const label = getProcessingProgressText(progress)

  return (
    <div role="status" aria-live="polite" aria-busy="true" className="min-w-0">
      <div className="flex items-center justify-between gap-2 text-xs font-bold text-amber-800">
        <span className="truncate">{label}</span>
        {percentage !== null && <span>{percentage}%</span>}
      </div>
      {percentage !== null && (
        <div
          role="progressbar"
          aria-label={label}
          aria-valuemin={0}
          aria-valuemax={100}
          aria-valuenow={percentage}
          className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-amber-100"
        >
          <div
            className="h-full rounded-full bg-amber-500 transition-[width]"
            style={{ width: `${percentage}%` }}
          />
        </div>
      )}
    </div>
  )
}

function ProcessingStatus({
  document,
  processing,
  progress,
}: {
  document: UploadedDocument
  processing: boolean
  progress?: DocumentProcessingProgress
}) {
  if (processing || document.processing_status === 'processing') {
    return (
      <div className="space-y-1.5 rounded-xl bg-amber-50 px-2.5 py-2 ring-1 ring-inset ring-amber-600/10">
        {progress ? (
          <ExtractionProgressIndicator progress={progress} />
        ) : (
          <span role="status" aria-live="polite" className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-700">
            <span aria-hidden="true" className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
            מחלץ טקסט...
          </span>
        )}
      </div>
    )
  }

  if (document.processing_status === 'processed') {
    return (
      <span role="status" aria-live="polite" className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-inset ring-emerald-600/10">
        הטקסט מוכן
      </span>
    )
  }

  if (document.processing_status === 'review') {
    return (
      <span role="status" aria-live="polite" className="inline-flex rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 ring-1 ring-inset ring-red-600/10">
        נכשל
      </span>
    )
  }

  return (
    <span role="status" aria-live="polite" className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 ring-1 ring-inset ring-slate-500/10">
      ממתין
    </span>
  )
}

const analysisFieldLabels: Record<string, string> = {
  document_type: 'סוג המסמך',
  issuer: 'הגורם המנפיק',
  document_date: 'תאריך המסמך',
  year: 'שנה',
  category: 'קטגוריה',
  reference_number: 'מספר אסמכתא',
  amount: 'סכום',
  valid_from: 'בתוקף מתאריך',
  valid_until: 'בתוקף עד',
}

function AnalysisResult({ document, onClose }: { document: UploadedDocument; onClose: () => void }) {
  const extractedData =
    document.extracted_data && typeof document.extracted_data === 'object'
      ? Object.entries(document.extracted_data).filter(([, value]) => value !== null)
      : []

  if (!document.summary && !document.ai_analysis_error) return null

  return (
    <section
      aria-label="תוצאות ניתוח המסמך"
      className="mt-3 rounded-xl border border-indigo-100 bg-indigo-50/60 p-4 text-right"
    >
      <div className="flex items-start justify-between gap-3">
        {document.summary && <h3 className="text-sm font-bold text-indigo-950">סיכום הניתוח</h3>}
        <button
          type="button"
          onClick={onClose}
          aria-label="סגירת תוצאות הניתוח"
          className="inline-flex h-9 w-28 shrink-0 items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-2 text-sm font-medium text-slate-700 transition-colors hover:bg-slate-50"
        >
          <Icon name="close" className="h-4 w-4" />
          <span>סגירה</span>
        </button>
      </div>
      {document.summary && (
        <p className="mt-1 whitespace-pre-wrap text-sm leading-6 text-slate-700">{document.summary}</p>
      )}
      {extractedData.length > 0 && (
        <dl className="mt-3 grid gap-2 sm:grid-cols-2">
          {extractedData.map(([key, value], index) => (
            <div key={key} className="rounded-lg bg-white/80 px-3 py-2">
              <dt className="text-xs font-bold text-slate-500">
                {analysisFieldLabels[key] ?? `פרט ${index + 1}`}
              </dt>
              <dd dir="auto" className="mt-0.5 break-words text-sm text-slate-800">
                {typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean'
                  ? String(value)
                  : JSON.stringify(value)}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {document.ai_analysis_error && (
        <p role="alert" className="text-sm font-medium leading-6 text-red-700">
          {document.ai_analysis_error}
        </p>
      )}
    </section>
  )
}

function DocumentCategoryAssignment({
  document,
  categories,
  categoriesLoaded,
  disabled,
  saving,
  error,
  onChange,
}: {
  document: UploadedDocument
  categories: UserCategory[]
  categoriesLoaded: boolean
  disabled: boolean
  saving: boolean
  error?: string
  onChange: (documentId: string, categoryId: string) => void
}) {
  const selectedCategory = categories.find((category) => category.id === document.category_id)
  const selectedCategoryName = document.category_id
    ? selectedCategory?.name ?? (categoriesLoaded ? 'קטגוריה לא זמינה' : 'טוען...')
    : 'ללא קטגוריה'

  return (
    <div className="space-y-1.5 rounded-lg border border-sky-100 bg-sky-50/60 p-2">
      <p className="text-xs text-slate-600">
        <span className="font-bold">קטגוריה משויכת: </span>
        <CategoryBadge
          name={selectedCategoryName}
          category={selectedCategory}
          categories={categories}
        />
      </p>
      <div className="flex items-center gap-2">
        <select
          value={document.category_id ?? ''}
          onChange={(event) => onChange(document.id, event.target.value)}
          disabled={disabled || !categoriesLoaded || categories.length === 0}
          aria-label={`שיוך לקטגוריה עבור ${document.file_name}`}
          aria-busy={saving}
          className="h-9 min-w-0 flex-1 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700 outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <option value="">
            {document.category_id ? 'ללא קטגוריה' : categories.length > 0 ? 'שיוך לקטגוריה' : 'אין קטגוריות זמינות'}
          </option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>{category.name}</option>
          ))}
        </select>
        {document.category_id && (
          <button
            type="button"
            onClick={() => onChange(document.id, '')}
            disabled={disabled}
            aria-label={`הסרת שיוך הקטגוריה מהמסמך ${document.file_name}`}
            className="h-9 shrink-0 rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold text-slate-600 transition-colors hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {saving ? 'שומר...' : 'הסר שיוך'}
          </button>
        )}
      </div>
      {error && <p role="alert" className="text-xs leading-5 text-red-700">{error}</p>}
    </div>
  )
}

function DocumentCategoryLabel({
  document,
  categories,
  categoriesLoaded,
}: {
  document: UploadedDocument
  categories: UserCategory[]
  categoriesLoaded: boolean
}) {
  const selectedCategory = categories.find((category) => category.id === document.category_id)
  const categoryName = document.category_id
    ? selectedCategory?.name ?? (categoriesLoaded ? 'קטגוריה לא זמינה' : 'טוען...')
    : 'ללא קטגוריה'

  return (
    <CategoryBadge
      name={categoryName}
      category={selectedCategory}
      categories={categories}
    />
  )
}

function CategoryBadge({
  name,
  category,
  categories,
}: {
  name: string
  category?: UserCategory
  categories: UserCategory[]
}) {
  const categoryIndex = category ? categories.findIndex((item) => item.id === category.id) : -1
  const hue = categoryIndex >= 0 ? Math.round((categoryIndex * 360) / categories.length) : null

  return (
    <span
      dir="auto"
      className="inline-flex max-w-full rounded-full px-2.5 py-1 text-xs font-bold"
      style={hue === null
        ? { backgroundColor: '#f1f5f9', color: '#475569', boxShadow: 'inset 0 0 0 1px #e2e8f0' }
        : {
            backgroundColor: `hsl(${hue} 85% 95%)`,
            color: `hsl(${hue} 65% 35%)`,
            boxShadow: `inset 0 0 0 1px hsl(${hue} 55% 85%)`,
          }}
    >
      {name}
    </span>
  )
}

type CategoryState = {
  categories: UserCategory[]
  userId: string | undefined
  error: string
  errorUserId: string | undefined
}

type CategoryStateAction =
  | { type: 'loaded'; userId: string; categories: UserCategory[] }
  | { type: 'failed'; userId: string; error: string }
  | { type: 'cleared' }

function categoryStateReducer(_state: CategoryState, action: CategoryStateAction): CategoryState {
  if (action.type === 'loaded') {
    return { categories: action.categories, userId: action.userId, error: '', errorUserId: undefined }
  }
  if (action.type === 'failed') {
    return { categories: [], userId: undefined, error: action.error, errorUserId: action.userId }
  }

  return { categories: [], userId: undefined, error: '', errorUserId: undefined }
}

function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [activePage, setActivePage] = useState<DashboardPage>('home')
  const [selectedCategoryId, setSelectedCategoryId] = useState<string | null>(null)
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedDocumentType, setSelectedDocumentType] = useState('')
  const [selectedYear, setSelectedYear] = useState('')
  const { user, signOut } = useAuth()
  const { theme, setTheme } = useThemePreference()
  const [documents, setDocuments] = useState<UploadedDocument[]>([])
  const [documentsUserId, setDocumentsUserId] = useState<string | undefined>()
  const [documentsLoadErrorUserId, setDocumentsLoadErrorUserId] = useState<string | undefined>()
  const [documentsLoading, setDocumentsLoading] = useState(true)
  const [documentError, setDocumentError] = useState('')
  const [categoryState, dispatchCategoryState] = useReducer(categoryStateReducer, {
    categories: [],
    userId: undefined,
    error: '',
    errorUserId: undefined,
  })
  const [categoryFormOpen, setCategoryFormOpen] = useState(false)
  const [categoryName, setCategoryName] = useState('')
  const [categoryCreateError, setCategoryCreateError] = useState('')
  const [categoryCreating, setCategoryCreating] = useState(false)
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(null)
  const [editingCategoryName, setEditingCategoryName] = useState('')
  const [categoryEditError, setCategoryEditError] = useState('')
  const [categoryUpdatingId, setCategoryUpdatingId] = useState<string | null>(null)
  const [categoryDeleteErrors, setCategoryDeleteErrors] = useState<Record<string, string>>({})
  const [categoryDeletingId, setCategoryDeletingId] = useState<string | null>(null)
  const [categoryAssignmentDocumentId, setCategoryAssignmentDocumentId] = useState<string | null>(null)
  const [categoryAssignmentErrors, setCategoryAssignmentErrors] = useState<Record<string, string>>({})
  const [categorySuggestionDocumentId, setCategorySuggestionDocumentId] = useState<string | null>(null)
  const [categorySuggestionErrors, setCategorySuggestionErrors] = useState<Record<string, string>>({})
  const [signOutError, setSignOutError] = useState('')
  const [signingOut, setSigningOut] = useState(false)
  const [uploadOpen, setUploadOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadError, setUploadError] = useState('')
  const [uploadSuccess, setUploadSuccess] = useState('')
  const [uploading, setUploading] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [extractionProgress, setExtractionProgress] = useState<DocumentProcessingProgress | null>(null)
  const [analyzingId, setAnalyzingId] = useState<string | null>(null)
  const [hiddenAnalysisIds, setHiddenAnalysisIds] = useState<Set<string>>(() => new Set())
  const [textDocument, setTextDocument] = useState<UploadedDocument | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const uploadDialogRef = useRef<HTMLDivElement>(null)
  const textDialogRef = useRef<HTMLDivElement>(null)
  const userId = user?.id
  const currentUserDocuments = userId && documentsUserId === userId ? documents : []
  const storageUsage = calculateStorageUsage(currentUserDocuments)
  const storageLoading = documentsLoading || Boolean(
    userId && documentsUserId !== userId && documentsLoadErrorUserId !== userId,
  )
  const categoryRequestIdRef = useRef(0)
  const currentUserCategories = userId && categoryState.userId === userId ? categoryState.categories : []
  const categoriesLoaded = Boolean(userId && categoryState.userId === userId)
  const fullName =
    typeof user?.user_metadata.full_name === 'string'
      ? user.user_metadata.full_name
      : user?.email?.split('@')[0] ?? 'משתמש'
  const metadataFullName = user?.user_metadata.full_name
  const metadataName = user?.user_metadata.name
  const accountName = typeof metadataFullName === 'string' && metadataFullName.trim()
    ? metadataFullName.trim()
    : typeof metadataName === 'string' && metadataName.trim()
      ? metadataName.trim()
      : 'לא הוגדר שם'
  const accountEmail = user?.email?.trim() || 'לא זמין'
  const documentTypes = [...new Set(
    documents
      .map((document) => document.document_type?.trim())
      .filter((documentType): documentType is string => Boolean(documentType)),
  )].sort((first, second) => first.localeCompare(second, 'he'))
  const documentYears = [...new Set(
    documents
      .map((document) => document.year ?? (document.document_date ? Number(document.document_date.slice(0, 4)) : null))
      .filter((year): year is number => year !== null && Number.isInteger(year)),
  )].sort((first, second) => second - first)
  const filteredDocuments = filterDocuments(documents, {
    query: searchQuery,
    documentType: selectedDocumentType,
    year: selectedYear,
  })
  const hasActiveDocumentFilters = Boolean(
    searchQuery.trim() || selectedDocumentType || selectedYear,
  )
  const selectedCategory = currentUserCategories.find((category) => category.id === selectedCategoryId)
  const documentsWithCategorySuggestions = documents.filter(
    (document) => Boolean(document.ai_suggested_category?.trim()),
  )
  const displayedDocuments = activePage === 'categoryDocuments'
    ? documents.filter((document) => document.category_id === selectedCategoryId)
    : filteredDocuments
  const setAnalysisResultVisibility = (documentId: string, isVisible: boolean) => {
    setHiddenAnalysisIds((currentIds) => {
      const nextIds = new Set(currentIds)
      if (isVisible) nextIds.delete(documentId)
      else nextIds.add(documentId)
      return nextIds
    })
  }
  const closeUploadDialog = () => {
    if (!uploading) setUploadOpen(false)
  }

  useKeyboardFocusTrap(uploadOpen, uploadDialogRef, closeUploadDialog)
  useKeyboardFocusTrap(Boolean(textDocument), textDialogRef, () => setTextDocument(null))

  const handleSignOut = async () => {
    if (signingOut) return

    setSigningOut(true)
    setSignOutError('')
    try {
      const { error } = await signOut()
      if (error) {
        setSignOutError(`ההתנתקות נכשלה: ${error.message}`)
        return
      }

      categoryRequestIdRef.current += 1
      dispatchCategoryState({ type: 'cleared' })
    } catch (error) {
      setSignOutError(error instanceof Error ? `ההתנתקות נכשלה: ${error.message}` : 'ההתנתקות נכשלה.')
    } finally {
      setSigningOut(false)
    }
  }

  const fetchDocuments = async () => {
    if (!user) return

    setDocumentsLoading(true)
    setDocumentError('')
    try {
      const userDocuments = await fetchUserDocuments(user.id)
      setDocuments(userDocuments)
      setDocumentsUserId(user.id)
      setDocumentsLoadErrorUserId(undefined)
    } catch (error) {
      setDocumentsLoadErrorUserId(user.id)
      setDocumentError(error instanceof Error ? error.message : 'טעינת המסמכים נכשלה.')
    } finally {
      setDocumentsLoading(false)
    }
  }

  const refreshCategories = useCallback(async (requestedUserId: string) => {
    const requestId = ++categoryRequestIdRef.current

    try {
      const userCategories = await fetchUserCategories(requestedUserId)
      if (requestId === categoryRequestIdRef.current) {
        dispatchCategoryState({ type: 'loaded', userId: requestedUserId, categories: userCategories })
      }
    } catch (error) {
      if (requestId === categoryRequestIdRef.current) {
        dispatchCategoryState({
          type: 'failed',
          userId: requestedUserId,
          error: error instanceof Error ? error.message : 'טעינת הקטגוריות נכשלה.',
        })
      }
    }
  }, [])

  const handleCreateCategory = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    setCategoryCreateError('')

    if (!userId) {
      setCategoryCreateError('נדרשת התחברות כדי ליצור קטגוריה.')
      return
    }

    const requestId = categoryRequestIdRef.current
    const normalizedName = normalizeCategoryName(categoryName)
    if (!normalizedName) {
      setCategoryCreateError('יש להזין שם קטגוריה.')
      return
    }

    const isDuplicate = categoryState.userId === userId
      && categoryState.categories.some(
        (category) => normalizeCategoryName(category.name) === normalizedName,
      )
    if (isDuplicate) {
      setCategoryCreateError('כבר קיימת קטגוריה בשם זה.')
      return
    }

    setCategoryCreating(true)
    try {
      await createCategory(userId, categoryName)
      if (requestId !== categoryRequestIdRef.current) return

      setCategoryName('')
      setCategoryFormOpen(false)
      await refreshCategories(userId)
    } catch (error) {
      if (requestId === categoryRequestIdRef.current) {
        setCategoryCreateError(error instanceof Error ? error.message : 'יצירת הקטגוריה נכשלה.')
      }
    } finally {
      setCategoryCreating(false)
    }
  }

  const handleUpdateCategory = async (event: FormEvent<HTMLFormElement>, category: UserCategory) => {
    event.preventDefault()
    setCategoryEditError('')

    if (!userId) {
      setCategoryEditError('נדרשת התחברות כדי לערוך קטגוריה.')
      return
    }

    const normalizedName = normalizeCategoryName(editingCategoryName)
    if (!normalizedName) {
      setCategoryEditError('יש להזין שם קטגוריה.')
      return
    }

    const duplicate = currentUserCategories.some(
      (currentCategory) =>
        currentCategory.id !== category.id
        && normalizeCategoryName(currentCategory.name) === normalizedName,
    )
    if (duplicate) {
      setCategoryEditError('כבר קיימת קטגוריה בשם זה.')
      return
    }

    if (normalizedName === normalizeCategoryName(category.name)) {
      setEditingCategoryId(null)
      setEditingCategoryName('')
      return
    }

    const requestId = categoryRequestIdRef.current
    setCategoryUpdatingId(category.id)

    try {
      const updatedCategory = await updateCategory(userId, category.id, editingCategoryName)
      if (requestId !== categoryRequestIdRef.current) return

      dispatchCategoryState({
        type: 'loaded',
        userId,
        categories: categoryState.categories.map((currentCategory) =>
          currentCategory.id === updatedCategory.id ? updatedCategory : currentCategory,
        ).sort((first, second) => first.name.localeCompare(second.name, 'he')),
      })
      setEditingCategoryId(null)
      setEditingCategoryName('')
      await refreshCategories(userId)
    } catch (error) {
      if (requestId === categoryRequestIdRef.current) {
        setCategoryEditError(error instanceof Error ? error.message : 'עדכון הקטגוריה נכשל.')
      }
    } finally {
      setCategoryUpdatingId(null)
    }
  }

  const handleDeleteCategory = async (category: UserCategory) => {
    if (!userId || categoryDeletingId) return
    if (!window.confirm(`למחוק את הקטגוריה "${category.name}"? המסמכים יישארו במערכת ללא קטגוריה.`)) return

    const requestId = categoryRequestIdRef.current
    setCategoryDeleteErrors((currentErrors) => {
      const nextErrors = { ...currentErrors }
      delete nextErrors[category.id]
      return nextErrors
    })
    setCategoryDeletingId(category.id)

    try {
      await deleteCategory(userId, category.id)
      if (requestId !== categoryRequestIdRef.current) return

      dispatchCategoryState({
        type: 'loaded',
        userId,
        categories: categoryState.categories.filter((currentCategory) => currentCategory.id !== category.id),
      })
      setDocuments((currentDocuments) =>
        currentDocuments.map((document) =>
          document.category_id === category.id
            ? { ...document, category_id: null }
            : document,
        ),
      )
      if (selectedCategoryId === category.id) setSelectedCategoryId(null)
      if (editingCategoryId === category.id) {
        setEditingCategoryId(null)
        setEditingCategoryName('')
      }
      await refreshCategories(userId)
    } catch (error) {
      if (requestId === categoryRequestIdRef.current) {
        setCategoryDeleteErrors((currentErrors) => ({
          ...currentErrors,
          [category.id]: error instanceof Error ? error.message : 'מחיקת הקטגוריה נכשלה.',
        }))
      }
    } finally {
      setCategoryDeletingId(null)
    }
  }

  const handleDocumentCategoryChange = async (documentId: string, categoryId: string) => {
    if (!userId || categoryAssignmentDocumentId) return

    const requestId = categoryRequestIdRef.current
    setCategoryAssignmentErrors((currentErrors) => {
      const nextErrors = { ...currentErrors }
      delete nextErrors[documentId]
      return nextErrors
    })
    setCategoryAssignmentDocumentId(documentId)

    try {
      if (categoryId) {
        await assignCategoryToDocument(userId, documentId, categoryId)
      } else {
        await removeCategoryFromDocument(userId, documentId)
      }

      if (requestId === categoryRequestIdRef.current) {
        setDocuments((currentDocuments) =>
          currentDocuments.map((document) =>
            document.id === documentId
              ? { ...document, category_id: categoryId || null }
              : document,
          ),
        )
      }
    } catch (error) {
      if (requestId === categoryRequestIdRef.current) {
        setCategoryAssignmentErrors((currentErrors) => ({
          ...currentErrors,
          [documentId]: error instanceof Error ? error.message : 'עדכון שיוך הקטגוריה נכשל.',
        }))
      }
    } finally {
      setCategoryAssignmentDocumentId(null)
    }
  }

  const handleAcceptCategorySuggestion = async (document: UploadedDocument) => {
    if (!userId || categorySuggestionDocumentId || document.category_id) return

    const suggestedName = document.ai_suggested_category?.replace(/\s+/gu, ' ').trim()
    if (!suggestedName) return

    const requestId = categoryRequestIdRef.current
    let refreshCategoriesAfterAction = false
    setCategorySuggestionErrors((currentErrors) => {
      const nextErrors = { ...currentErrors }
      delete nextErrors[document.id]
      return nextErrors
    })
    setCategorySuggestionDocumentId(document.id)

    try {
      let category = currentUserCategories.find(
        (currentCategory) => normalizeCategoryName(currentCategory.name) === normalizeCategoryName(suggestedName),
      )

      if (!category) {
        try {
          category = await createCategory(userId, suggestedName)
          refreshCategoriesAfterAction = true
        } catch (error) {
          if (!(error instanceof Error) || error.message !== 'כבר קיימת קטגוריה בשם זה.') {
            throw error
          }

          const latestCategories = await fetchUserCategories(userId)
          category = latestCategories.find(
            (currentCategory) => normalizeCategoryName(currentCategory.name) === normalizeCategoryName(suggestedName),
          )
          if (!category) throw error
          refreshCategoriesAfterAction = true
        }
      }

      await acceptCategorySuggestion(userId, document.id, category.id)
      if (requestId === categoryRequestIdRef.current) {
        setDocuments((currentDocuments) =>
          currentDocuments.map((currentDocument) =>
            currentDocument.id === document.id
              ? { ...currentDocument, category_id: category.id, ai_suggested_category: null }
              : currentDocument,
          ),
        )
      }
    } catch (error) {
      if (requestId === categoryRequestIdRef.current) {
        setCategorySuggestionErrors((currentErrors) => ({
          ...currentErrors,
          [document.id]: error instanceof Error ? error.message : 'אישור הצעת הקטגוריה נכשל.',
        }))
      }
    } finally {
      setCategorySuggestionDocumentId(null)
      if (refreshCategoriesAfterAction) {
        void refreshCategories(userId)
      }
    }
  }

  const handleRejectCategorySuggestion = async (documentId: string) => {
    if (!userId || categorySuggestionDocumentId) return

    const requestId = categoryRequestIdRef.current
    setCategorySuggestionErrors((currentErrors) => {
      const nextErrors = { ...currentErrors }
      delete nextErrors[documentId]
      return nextErrors
    })
    setCategorySuggestionDocumentId(documentId)

    try {
      await rejectCategorySuggestion(userId, documentId)
      if (requestId === categoryRequestIdRef.current) {
        setDocuments((currentDocuments) =>
          currentDocuments.map((document) =>
            document.id === documentId
              ? { ...document, ai_suggested_category: null }
              : document,
          ),
        )
      }
    } catch (error) {
      if (requestId === categoryRequestIdRef.current) {
        setCategorySuggestionErrors((currentErrors) => ({
          ...currentErrors,
          [documentId]: error instanceof Error ? error.message : 'דחיית הצעת הקטגוריה נכשלה.',
        }))
      }
    } finally {
      setCategorySuggestionDocumentId(null)
    }
  }

  useEffect(() => {
    if (userId) {
      void refreshCategories(userId)
    }

    return () => {
      categoryRequestIdRef.current += 1
    }
  }, [userId, refreshCategories])

  useEffect(() => {
    if (!userId) return

    let active = true

    void fetchUserDocuments(userId)
      .then((userDocuments) => {
        if (active) {
          setDocuments(userDocuments)
          setDocumentsUserId(userId)
          setDocumentsLoadErrorUserId(undefined)
        }
      })
      .catch((error) => {
        if (active) {
          setDocumentsLoadErrorUserId(userId)
          setDocumentError(error instanceof Error ? error.message : 'טעינת המסמכים נכשלה.')
        }
      })
      .finally(() => {
        if (active) setDocumentsLoading(false)
      })

    return () => {
      active = false
    }
  }, [userId])

  const handleFileSelection = (file: File | undefined) => {
    setUploadError('')
    setUploadSuccess('')

    if (!file) return

    const validationError = validateDocumentFile(file)
    if (validationError) {
      setSelectedFile(null)
      setUploadError(validationError)
      return
    }

    setSelectedFile(file)
  }

  const handleUpload = async () => {
    if (!user || !selectedFile || uploading) return

    setUploading(true)
    setUploadError('')
    setUploadSuccess('')

    try {
      const uploadedDocument = await uploadDocument(user.id, selectedFile)
      setDocuments((currentDocuments) => [uploadedDocument, ...currentDocuments])
      setSelectedFile(null)

      if (getExtractableDocumentType(uploadedDocument.file_name, uploadedDocument.file_type)) {
        setProcessingId(uploadedDocument.id)
        setExtractionProgress({
          documentId: uploadedDocument.id,
          stage: 'preparing',
          progress: null,
        })
        setDocuments((currentDocuments) =>
          currentDocuments.map((document) =>
            document.id === uploadedDocument.id
              ? { ...document, processing_status: 'processing' }
              : document,
          ),
        )

        try {
          const processedDocument = await processDocument(uploadedDocument, (progress) => {
            setExtractionProgress({ ...progress, documentId: uploadedDocument.id })
          })
          setDocuments((currentDocuments) =>
            currentDocuments.map((document) =>
              document.id === processedDocument.id ? processedDocument : document,
            ),
          )
          setUploadSuccess('המסמך הועלה והטקסט חולץ בהצלחה.')
        } catch (error) {
          await fetchDocuments()
          setUploadSuccess('המסמך הועלה, אך חילוץ הטקסט נכשל.')
          setUploadError(error instanceof Error ? error.message : 'חילוץ הטקסט נכשל.')
        } finally {
          setProcessingId(null)
          setExtractionProgress(null)
        }
      } else {
        setUploadSuccess('המסמך הועלה בהצלחה.')
        await fetchDocuments()
      }
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'העלאת המסמך נכשלה.')
    } finally {
      setUploading(false)
      setExtractionProgress(null)
    }
  }

  const handleViewDocument = async (document: UploadedDocument) => {
    try {
      const signedUrl = await createDocumentDownloadUrl(document.storage_path)
      window.open(signedUrl, '_blank', 'noopener,noreferrer')
    } catch (error) {
      setDocumentError(error instanceof Error ? error.message : 'פתיחת המסמך נכשלה.')
    }
  }

  const handleDeleteDocument = async (document: UploadedDocument) => {
    if (!window.confirm(`למחוק את "${document.file_name}"?`)) return

    setDeletingId(document.id)
    setDocumentError('')
    try {
      await deleteDocument(document)
      setDocuments((currentDocuments) =>
        currentDocuments.filter((currentDocument) => currentDocument.id !== document.id),
      )
    } catch (error) {
      setDocumentError(error instanceof Error ? error.message : 'מחיקת המסמך נכשלה.')
    } finally {
      setDeletingId(null)
    }
  }

  const handleProcessDocument = async (document: UploadedDocument) => {
    setProcessingId(document.id)
    setExtractionProgress({
      documentId: document.id,
      stage: 'preparing',
      progress: null,
    })
    setDocumentError('')

    setDocuments((currentDocuments) =>
      currentDocuments.map((currentDocument) =>
        currentDocument.id === document.id
          ? { ...currentDocument, processing_status: 'processing', processing_error: null }
          : currentDocument,
      ),
    )

    try {
      const processedDocument = await processDocument(document, (progress) => {
        setExtractionProgress({ ...progress, documentId: document.id })
      })
      setDocuments((currentDocuments) =>
        currentDocuments.map((currentDocument) =>
          currentDocument.id === processedDocument.id ? processedDocument : currentDocument,
        ),
      )
    } catch (error) {
      await fetchDocuments()
      setDocumentError(error instanceof Error ? error.message : 'חילוץ הטקסט נכשל.')
    } finally {
      setProcessingId(null)
      setExtractionProgress(null)
    }
  }

  const handleAnalyzeDocument = async (document: UploadedDocument) => {
    if (analyzingId || !document.extracted_text) return

    setAnalyzingId(document.id)
    setDocuments((currentDocuments) =>
      currentDocuments.map((currentDocument) =>
        currentDocument.id === document.id
          ? {
              ...currentDocument,
              ai_analysis_status: 'processing',
              ai_analysis_error: null,
            }
          : currentDocument,
      ),
    )

    try {
      const result = await analyzeDocument(document.id)
      setDocuments((currentDocuments) =>
        currentDocuments.map((currentDocument) =>
          currentDocument.id === document.id
            ? {
                ...currentDocument,
                summary: result.summary,
                extracted_data: result.extractedData,
                category: result.category,
                ai_suggested_category: result.aiSuggestedCategory,
                ai_analysis_status: 'processed',
                ai_analysis_error: null,
              }
            : currentDocument,
        ),
      )
    } catch (error) {
      const message = error instanceof Error ? error.message : 'ניתוח המסמך נכשל. אפשר לנסות שוב.'
      setDocuments((currentDocuments) =>
        currentDocuments.map((currentDocument) =>
          currentDocument.id === document.id
            ? {
                ...currentDocument,
                ai_analysis_status: 'review',
                ai_analysis_error: message,
              }
            : currentDocument,
        ),
      )
    } finally {
      setAnalyzingId(null)
    }
  }

  return (
    <div id="page-top" className="min-h-dvh bg-slate-50 dark:bg-slate-950" dir="rtl">
      <Sidebar
        open={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        activePage={activePage}
        onNavigate={(page) => setActivePage(page)}
        storageBytes={storageUsage.totalBytes}
        storageHasUnknownSizes={storageUsage.hasUnknownSizes}
        storageLoading={storageLoading}
        storageReady={Boolean(userId && documentsUserId === userId)}
      />

      <div className="lg:mr-64">
        <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 px-4 py-3 backdrop-blur md:px-6 lg:px-8">
          <div className="mx-auto flex max-w-[1400px] items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 lg:hidden"
                aria-label="פתיחת תפריט"
              >
                <Icon name="menu" />
              </button>
              <div className="min-w-0">
                <p className="truncate text-base font-bold text-slate-950 md:text-lg">שלום, {fullName}!</p>
                <p className="hidden text-xs text-slate-500 sm:block">ברוכה הבאה לאזור האישי שלך</p>
              </div>
            </div>

            <div className="flex items-center gap-2 md:gap-3">
              <div className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 shadow-sm sm:flex">
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                  {fullName.slice(0, 2)}
                </span>
                <span>{fullName}</span>
              </div>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                disabled={signingOut}
                className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {signingOut ? 'יוצא...' : 'יציאה'}
              </button>
              <button
                type="button"
                aria-label="העלאת מסמך"
                onClick={() => {
                  setUploadOpen(true)
                  setUploadError('')
                  setUploadSuccess('')
                  setSelectedFile(null)
                }}
                className="flex items-center gap-2 rounded-xl bg-indigo-600 px-3.5 py-2.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition-colors hover:bg-indigo-700 md:px-4"
              >
                <Icon name="upload" className="h-5 w-5" />
                <span className="hidden sm:inline">העלה מסמך</span>
              </button>
            </div>
          </div>
        </header>

        {signOutError && (
          <div role="alert" className="mx-auto mt-4 max-w-[1400px] px-4 md:px-6 lg:px-8">
            <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {signOutError}
            </p>
          </div>
        )}

        {uploadOpen && (
          <div
            ref={uploadDialogRef}
            tabIndex={-1}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 px-4 py-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="upload-dialog-title"
          >
            <div className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 id="upload-dialog-title" className="text-lg font-bold text-slate-950">העלאת מסמך</h2>
                  <p className="mt-1 text-xs text-slate-500">PDF, DOCX, DOC, TXT, JPG, JPEG או PNG עד 10 MB</p>
                </div>
                <button
                  type="button"
                  onClick={closeUploadDialog}
                  disabled={uploading}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
                  aria-label="סגירת חלון העלאה"
                >
                  <Icon name="close" />
                </button>
              </div>

              {uploadError && (
                <div role="alert" className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {uploadError}
                </div>
              )}
              {uploadSuccess && (
                <div role="status" className="mt-4 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
                  {uploadSuccess}
                </div>
              )}
              {uploading && extractionProgress && (
                <div className="mt-4 rounded-xl bg-amber-50 px-4 py-3">
                  <ExtractionProgressIndicator progress={extractionProgress} />
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.doc,.docx,.txt,.jpg,.jpeg,.png,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/plain,image/jpeg,image/png"
                className="hidden"
                onChange={(event) => handleFileSelection(event.target.files?.[0])}
              />

              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                className="mt-5 flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 px-4 py-8 text-slate-600 hover:border-indigo-300 hover:bg-indigo-50/40 disabled:opacity-50"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <Icon name="upload" />
                </span>
                <span className="mt-3 text-sm font-bold">בחירת קובץ מהמחשב</span>
              </button>

              {selectedFile && (
                <div className="mt-4 flex items-center gap-3 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3">
                  <DocumentTypeIcon fileType={selectedFile.type || 'application/octet-stream'} />
                  <div className="min-w-0 flex-1">
                    <p dir="auto" className="truncate text-sm font-bold text-slate-900">{selectedFile.name}</p>
                    <p className="mt-1 text-xs text-slate-500">{formatFileSize(selectedFile.size)}</p>
                  </div>
                </div>
              )}

              <div className="mt-5 flex gap-2">
                <button
                  type="button"
                  onClick={() => void handleUpload()}
                  disabled={!selectedFile || uploading}
                  className="h-11 flex-1 rounded-xl bg-indigo-600 text-sm font-bold text-white disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {uploading ? 'מעלה...' : 'העלאה'}
                </button>
                <button
                  type="button"
                  onClick={closeUploadDialog}
                  disabled={uploading}
                  className="h-11 rounded-xl border border-slate-200 px-4 text-sm font-bold text-slate-600 disabled:opacity-50"
                >
                  ביטול
                </button>
              </div>
            </div>
          </div>
        )}

        {textDocument && (
          <div
            ref={textDialogRef}
            tabIndex={-1}
            className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 px-4 py-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="extracted-text-title"
          >
            <div className="flex max-h-[calc(100dvh-2rem)] w-full max-w-3xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div className="min-w-0">
                  <h2 id="extracted-text-title" className="font-bold text-slate-950">טקסט שחולץ</h2>
                  <p className="mt-1 truncate text-xs text-slate-500">{textDocument.file_name}</p>
                </div>
                <button
                  type="button"
                  onClick={() => setTextDocument(null)}
                  className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
                  aria-label="סגירת הטקסט"
                >
                  <Icon name="close" />
                </button>
              </div>
              <pre dir="auto" className="whitespace-pre-wrap break-words overflow-y-auto px-5 py-5 font-sans text-sm leading-7 text-slate-700">
                {textDocument.extracted_text}
              </pre>
            </div>
          </div>
        )}

        <main className="mx-auto max-w-[1400px] px-4 py-6 md:px-6 lg:px-8 lg:py-8">
          {activePage === 'settings' ? (
            <section dir="rtl" aria-labelledby="settings-title" className="mx-auto max-w-3xl space-y-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">החשבון שלי</p>
                  <h1 id="settings-title" className="mt-1 text-2xl font-bold text-slate-950">הגדרות</h1>
                  <p className="mt-2 text-sm text-slate-500">פרטי החשבון המחובר</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePage('home')}
                  className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 sm:self-auto"
                >
                  <Icon name="chevron" className="h-4 w-4 rotate-180" />
                  חזרה לדף הבית
                </button>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
                <fieldset>
                  <legend className="text-base font-bold text-slate-900">מראה האפליקציה</legend>
                  <p className="mt-1 text-sm text-slate-500">בחרו בין מצב בהיר למצב כהה.</p>
                  <div className="mt-4 grid gap-3 sm:grid-cols-2">
                    {([
                      { value: 'light', label: 'בהיר' },
                      { value: 'dark', label: 'כהה' },
                    ] as const).map((option) => (
                      <label
                        key={option.value}
                        className={`flex cursor-pointer items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold transition-colors ${
                          theme === option.value
                            ? 'border-indigo-500 bg-indigo-50/70 text-indigo-700'
                            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                        }`}
                      >
                        <input
                          type="radio"
                          name="appearance"
                          value={option.value}
                          checked={theme === option.value}
                          onChange={() => setTheme(option.value)}
                          className="h-4 w-4 accent-indigo-600"
                        />
                        {option.label}
                      </label>
                    ))}
                  </div>
                </fieldset>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm sm:p-7">
                <h2 className="text-base font-bold text-slate-900">פרטי החשבון</h2>
                <p className="mt-1 text-sm text-slate-500">הפרטים מוצגים לקריאה בלבד מתוך החשבון המחובר.</p>
                <dl className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3">
                    <dt className="text-xs font-bold text-slate-500">שם משתמש</dt>
                    <dd dir="auto" className="mt-1 break-words text-sm font-semibold text-slate-900">{accountName}</dd>
                  </div>
                  <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/70 px-4 py-3">
                    <dt className="text-xs font-bold text-slate-500">כתובת אימייל</dt>
                    <dd dir="auto" className="mt-1 break-all text-sm font-semibold text-slate-900">{accountEmail}</dd>
                  </div>
                </dl>
              </div>

              <div className="flex justify-start">
                <button
                  type="button"
                  onClick={() => void handleSignOut()}
                  disabled={signingOut}
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-red-600 px-5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {signingOut ? 'מתנתק...' : 'התנתקות מהחשבון'}
                </button>
              </div>
            </section>
          ) : activePage === 'categories' ? (
            <section aria-labelledby="categories-title" className="space-y-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">ניהול אישי</p>
                  <h1 id="categories-title" className="mt-1 text-2xl font-bold text-slate-950">הקטגוריות שלי</h1>
                  <p className="mt-2 text-sm text-slate-500">הקטגוריות השמורות בחשבון שלך</p>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePage('home')}
                  className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 sm:self-auto"
                >
                  <Icon name="chevron" className="h-4 w-4 rotate-180" />
                  חזרה לדף הבית
                </button>
              </div>

              <div className="flex justify-start">
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    aria-expanded={categoryFormOpen}
                    aria-controls="new-category-form"
                    onClick={() => {
                      if (categoryFormOpen) {
                        setCategoryName('')
                        setCategoryCreateError('')
                      }
                      setCategoryFormOpen((isOpen) => !isOpen)
                    }}
                    disabled={categoryCreating}
                    className="inline-flex h-11 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white shadow-sm transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    <Icon name="categories" className="h-4 w-4" />
                    {categoryFormOpen ? 'סגירה' : 'קטגוריה חדשה'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePage('categoryAssignments')}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 text-sm font-bold text-indigo-700 shadow-sm transition-colors hover:bg-indigo-50"
                  >
                    <Icon name="documents" className="h-4 w-4" />
                    שיוך מסמכים
                  </button>
                  <button
                    type="button"
                    onClick={() => setActivePage('categorySuggestions')}
                    className="inline-flex h-11 items-center gap-2 rounded-xl border border-violet-200 bg-white px-4 text-sm font-bold text-violet-700 shadow-sm transition-colors hover:bg-violet-50"
                  >
                    <Icon name="sparkles" className="h-4 w-4" />
                    הצעות AI ({documentsWithCategorySuggestions.length})
                  </button>
                </div>
              </div>

              {categoryFormOpen && (
                <form
                  id="new-category-form"
                  onSubmit={(event) => {
                    void handleCreateCategory(event)
                  }}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm"
                >
                  <label htmlFor="new-category-name" className="block text-sm font-bold text-slate-700">
                    שם הקטגוריה
                  </label>
                  <input
                    id="new-category-name"
                    type="text"
                    value={categoryName}
                    onChange={(event) => {
                      setCategoryName(event.target.value)
                      setCategoryCreateError('')
                    }}
                    disabled={categoryCreating}
                    aria-invalid={Boolean(categoryCreateError)}
                    aria-describedby={categoryCreateError ? 'new-category-error' : undefined}
                    className="mt-2 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-right text-sm text-slate-900 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-50 sm:max-w-md"
                  />
                  {categoryCreateError && (
                    <p id="new-category-error" role="alert" className="mt-2 text-sm text-red-700">
                      {categoryCreateError}
                    </p>
                  )}
                  <div className="mt-4 flex flex-wrap gap-2">
                    <button
                      type="submit"
                      disabled={categoryCreating}
                      className="h-10 rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      {categoryCreating ? 'שומר...' : 'שמירה'}
                    </button>
                    <button
                      type="button"
                      disabled={categoryCreating}
                      onClick={() => {
                        setCategoryFormOpen(false)
                        setCategoryName('')
                        setCategoryCreateError('')
                      }}
                      className="h-10 rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                    >
                      ביטול
                    </button>
                  </div>
                </form>
              )}

              {categoryState.userId !== userId && categoryState.errorUserId !== userId ? (
                <div role="status" aria-live="polite" aria-busy="true" className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-14 text-sm font-bold text-slate-500 shadow-sm">
                  <span aria-hidden="true" className="ml-3 h-5 w-5 animate-spin rounded-full border-2 border-indigo-100 border-t-indigo-600" />
                  טוען קטגוריות...
                </div>
              ) : categoryState.error && categoryState.errorUserId === userId ? (
                <div role="alert" className="rounded-2xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700">
                  טעינת הקטגוריות נכשלה: {categoryState.error}
                </div>
              ) : categoryState.categories.length === 0 ? (
                <div className="flex flex-col items-center rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                    <Icon name="folder" />
                  </span>
                  <h2 className="mt-4 font-bold text-slate-900">עדיין אין קטגוריות</h2>
                  <p className="mt-1 text-sm text-slate-500">קטגוריות שייווצרו עבורך יופיעו כאן.</p>
                </div>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {categoryState.categories.map((category) => (
                    <li
                      key={category.id}
                      className="rounded-2xl border border-slate-200/80 bg-white shadow-sm transition-colors hover:border-indigo-200"
                    >
                      <div className="flex items-center gap-2 p-3">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedCategoryId(category.id)
                            setActivePage('categoryDocuments')
                          }}
                          aria-label={`הצגת המסמכים בקטגוריה ${category.name}`}
                          className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl px-2 py-2 text-right transition-colors hover:bg-indigo-50/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                        >
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                            <Icon name="folder" className="h-5 w-5" />
                          </span>
                          <span className="min-w-0 flex-1">
                            <CategoryBadge
                              name={category.name}
                              category={category}
                              categories={categoryState.categories}
                            />
                          </span>
                          <Icon name="chevron" className="h-4 w-4 shrink-0 text-slate-400" />
                        </button>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingCategoryId(category.id)
                              setEditingCategoryName(category.name)
                              setCategoryEditError('')
                            }}
                            disabled={categoryUpdatingId !== null || categoryDeletingId !== null}
                            aria-label={`עריכת קטגוריה ${category.name}`}
                            className="h-9 rounded-lg border border-slate-200 bg-white px-2.5 text-xs font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            עריכה
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteCategory(category)}
                            disabled={categoryUpdatingId !== null || categoryDeletingId !== null}
                            aria-label={`מחיקת קטגוריה ${category.name}`}
                            title="מחיקת קטגוריה"
                            className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 bg-red-50 text-red-600 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Icon name="trash" className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                      {editingCategoryId === category.id && (
                        <form
                          onSubmit={(event) => {
                            void handleUpdateCategory(event, category)
                          }}
                          className="border-t border-slate-100 p-4"
                        >
                          <label htmlFor={`edit-category-${category.id}`} className="block text-sm font-bold text-slate-700">
                            שם הקטגוריה
                          </label>
                          <input
                            id={`edit-category-${category.id}`}
                            type="text"
                            value={editingCategoryName}
                            onChange={(event) => {
                              setEditingCategoryName(event.target.value)
                              setCategoryEditError('')
                            }}
                            disabled={categoryUpdatingId !== null}
                            aria-invalid={Boolean(categoryEditError)}
                            aria-describedby={categoryEditError ? `edit-category-error-${category.id}` : undefined}
                            className="mt-2 h-10 w-full rounded-lg border border-slate-200 bg-white px-3 text-right text-sm text-slate-900 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100 disabled:bg-slate-50"
                          />
                          {categoryEditError && (
                            <p id={`edit-category-error-${category.id}`} role="alert" className="mt-2 text-sm text-red-700">
                              {categoryEditError}
                            </p>
                          )}
                          <div className="mt-3 flex flex-wrap gap-2">
                            <button
                              type="submit"
                              disabled={categoryUpdatingId !== null}
                              className="h-9 rounded-lg bg-indigo-600 px-3 text-sm font-bold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {categoryUpdatingId === category.id ? 'שומר...' : 'שמירה'}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setEditingCategoryId(null)
                                setEditingCategoryName('')
                                setCategoryEditError('')
                              }}
                              disabled={categoryUpdatingId !== null}
                              className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm font-bold text-slate-600 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              ביטול
                            </button>
                          </div>
                        </form>
                      )}
                      {categoryDeleteErrors[category.id] && (
                        <p role="alert" className="border-t border-red-100 px-4 py-3 text-sm text-red-700">
                          {categoryDeleteErrors[category.id]}
                        </p>
                      )}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : activePage === 'categorySuggestions' ? (
            <section aria-labelledby="category-suggestions-title" className="space-y-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-violet-600">ניהול קטגוריות</p>
                  <h1 id="category-suggestions-title" className="mt-1 text-2xl font-bold text-slate-950">
                    הצעות קטגוריה של AI
                  </h1>
                  <p className="mt-2 text-sm text-slate-500">
                    אשרו הצעה כדי לשייך את המסמך, או דחו אותה כדי להסיר אותה מהרשימה.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePage('categories')}
                  className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 sm:self-auto"
                >
                  <Icon name="chevron" className="h-4 w-4 rotate-180" />
                  חזרה לקטגוריות
                </button>
              </div>

              {categoryState.error && categoryState.errorUserId === userId && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  טעינת הקטגוריות נכשלה: {categoryState.error}
                </div>
              )}
              {documentError && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {documentError}
                </div>
              )}

              {documentsLoading ? (
                <div role="status" aria-live="polite" aria-busy="true" className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-14 text-sm font-bold text-slate-500 shadow-sm">
                  <span aria-hidden="true" className="ml-3 h-5 w-5 animate-spin rounded-full border-2 border-indigo-100 border-t-indigo-600" />
                  טוען מסמכים...
                </div>
              ) : documentsWithCategorySuggestions.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
                  <p className="font-bold text-slate-900">אין הצעות קטגוריה ממתינות</p>
                  <p className="mt-1 text-sm text-slate-500">הצעות מניתוח מסמכים יופיעו כאן.</p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {documentsWithCategorySuggestions.map((document) => {
                    const suggestedName = document.ai_suggested_category?.replace(/\s+/gu, ' ').trim() ?? ''
                    const existingCategory = currentUserCategories.find(
                      (category) => normalizeCategoryName(category.name) === normalizeCategoryName(suggestedName),
                    )
                    const currentCategory = currentUserCategories.find(
                      (category) => category.id === document.category_id,
                    )
                    const isBusy = categorySuggestionDocumentId === document.id

                    return (
                      <li
                        key={document.id}
                        className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm md:p-5"
                      >
                        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
                          <div className="min-w-0 space-y-2">
                            <p dir="auto" className="break-words text-sm font-bold text-slate-900">
                              {document.file_name}
                            </p>
                            <div className="flex flex-wrap items-center gap-2 text-sm">
                              <span className="font-bold text-slate-600">הצעת AI:</span>
                              <CategoryBadge
                                name={suggestedName}
                                category={existingCategory}
                                categories={currentUserCategories}
                              />
                            </div>
                            {document.category_id && (
                              <p className="text-xs leading-5 text-amber-800">
                                המסמך משויך כבר ל
                                {currentCategory ? ` „${currentCategory.name}”` : ' קטגוריה קיימת'}.
                                השיוך הקיים יישמר ולא יוחלף בהצעת AI.
                              </p>
                            )}
                            {!document.category_id && !categoriesLoaded && !categoryState.error && (
                              <p role="status" className="text-xs text-slate-500">טוען קטגוריות לפני אישור...</p>
                            )}
                            {categorySuggestionErrors[document.id] && (
                              <p role="alert" className="text-xs leading-5 text-red-700">
                                {categorySuggestionErrors[document.id]}
                              </p>
                            )}
                          </div>
                          <div className="flex shrink-0 flex-wrap gap-2 md:justify-end">
                            <button
                              type="button"
                              onClick={() => void handleAcceptCategorySuggestion(document)}
                              disabled={Boolean(categorySuggestionDocumentId) || Boolean(document.category_id) || !categoriesLoaded}
                              title={document.category_id
                                ? 'השיוך הקיים נשמר ולא יוחלף'
                                : !categoriesLoaded
                                  ? 'ממתין לטעינת הקטגוריות'
                                  : existingCategory
                                    ? 'אשרו כדי לשייך לקטגוריה הקיימת'
                                    : 'אשרו כדי ליצור קטגוריה ולשייך אליה את המסמך'}
                              className="inline-flex h-10 items-center justify-center rounded-xl bg-indigo-600 px-4 text-sm font-bold text-white transition-colors hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {isBusy ? 'שומר...' : existingCategory ? 'אישור ושיוך' : 'אישור ויצירת קטגוריה'}
                            </button>
                            <button
                              type="button"
                              onClick={() => void handleRejectCategorySuggestion(document.id)}
                              disabled={Boolean(categorySuggestionDocumentId)}
                              className="inline-flex h-10 items-center justify-center rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              דחייה
                            </button>
                          </div>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          ) : activePage === 'categoryAssignments' ? (
            <section aria-labelledby="category-assignments-title" className="space-y-5">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                <div>
                  <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">ניהול קטגוריות</p>
                  <h1 id="category-assignments-title" className="mt-1 text-2xl font-bold text-slate-950">
                    שיוך מסמכים לקטגוריות
                  </h1>
                  <p className="mt-2 text-sm text-slate-500">
                    בחרו קטגוריה לכל מסמך או הסירו שיוך קיים.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setActivePage('categories')}
                  className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 sm:self-auto"
                >
                  <Icon name="chevron" className="h-4 w-4 rotate-180" />
                  חזרה לקטגוריות
                </button>
              </div>

              {categoryState.error && categoryState.errorUserId === userId && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  טעינת הקטגוריות נכשלה: {categoryState.error}
                </div>
              )}
              {categoriesLoaded && currentUserCategories.length === 0 && (
                <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
                  עדיין אין קטגוריות. צרו קטגוריה לפני שיוך מסמכים.
                </div>
              )}
              {!categoriesLoaded && !categoryState.error && (
                <div role="status" aria-live="polite" className="text-sm text-slate-500">
                  טוען קטגוריות...
                </div>
              )}
              {documentError && (
                <div role="alert" className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {documentError}
                </div>
              )}

              {documentsLoading ? (
                <div role="status" aria-live="polite" aria-busy="true" className="flex items-center justify-center rounded-2xl border border-slate-200 bg-white py-14 text-sm font-bold text-slate-500 shadow-sm">
                  <span aria-hidden="true" className="ml-3 h-5 w-5 animate-spin rounded-full border-2 border-indigo-100 border-t-indigo-600" />
                  טוען מסמכים...
                </div>
              ) : documents.length === 0 ? (
                <div className="rounded-2xl border border-slate-200 bg-white px-6 py-14 text-center shadow-sm">
                  <p className="font-bold text-slate-900">אין מסמכים לשיוך</p>
                  <p className="mt-1 text-sm text-slate-500">מסמכים שתעלו יופיעו כאן.</p>
                </div>
              ) : (
                <ul className="space-y-3">
                  {documents.map((document) => (
                    <li
                      key={document.id}
                      className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-sm md:p-5"
                    >
                      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div className="flex min-w-0 items-center gap-3">
                          <DocumentTypeIcon fileType={document.file_type} />
                          <div className="min-w-0">
                            <p dir="auto" className="break-words text-sm font-bold text-slate-900">
                              {document.file_name}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              {formatFileSize(document.file_size)} · {formatDocumentDate(document.created_at)}
                            </p>
                          </div>
                        </div>
                        <DocumentCategoryAssignment
                          document={document}
                          categories={currentUserCategories}
                          categoriesLoaded={categoriesLoaded}
                          disabled={categoryAssignmentDocumentId !== null}
                          saving={categoryAssignmentDocumentId === document.id}
                          error={categoryAssignmentErrors[document.id]}
                          onChange={(documentId, categoryId) => {
                            void handleDocumentCategoryChange(documentId, categoryId)
                          }}
                        />
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ) : (
            <>
              {activePage === 'categoryDocuments' && (
                <section aria-labelledby="category-documents-title" className="mb-6">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
                    <div>
                      <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">מסמכים לפי קטגוריה</p>
                      <h1 id="category-documents-title" className="mt-1 text-2xl font-bold text-slate-950">
                        {selectedCategory?.name ?? 'מסמכי הקטגוריה'}
                      </h1>
                      <p
                        role="status"
                        aria-live="polite"
                        aria-busy={documentsLoading}
                        className="mt-2 text-sm text-slate-500"
                      >
                        {documentsLoading
                          ? 'טוען מסמכים...'
                          : displayedDocuments.length === 1
                            ? 'מסמך אחד'
                            : `${displayedDocuments.length} מסמכים`}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActivePage('categories')}
                      className="inline-flex h-11 items-center justify-center gap-2 self-start rounded-xl border border-slate-200 bg-white px-4 text-sm font-bold text-slate-700 shadow-sm transition-colors hover:bg-slate-50 sm:self-auto"
                    >
                      <Icon name="chevron" className="h-4 w-4 rotate-180" />
                      חזרה לרשימת הקטגוריות
                    </button>
                  </div>
                </section>
              )}
              {activePage === 'home' && (
                <>
          <section aria-labelledby="overview-title">
            <div className="mb-4 flex items-end justify-between">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-indigo-600">סקירה כללית</p>
                <h1 id="overview-title" className="mt-1 text-2xl font-bold text-slate-950">לוח בקרה</h1>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard
                title="סה״כ מסמכים"
                value={String(documents.length)}
                note={documentsLoading ? 'טוען מסמכים...' : 'מסמכים שנשמרו בחשבונך'}
                icon="documents"
                iconClass="bg-indigo-50 text-indigo-600"
              />
              <StatCard
                title="מסמכים שנותחו"
                value={String(documents.filter((document) => document.ai_analysis_status === 'processed').length)}
                note="מסמכים שהושלם עבורם ניתוח"
                icon="sparkles"
                iconClass="bg-emerald-50 text-emerald-600"
              />
              <StatCard
                title="ממתינים לעיבוד"
                value={String(documents.filter((document) => document.ai_analysis_status !== 'processed').length)}
                note="ממתינים או בתהליך ניתוח"
                icon="clock"
                iconClass="bg-amber-50 text-amber-600"
              />

              <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">קטגוריות</p>
                    <p className="mt-2 text-3xl font-bold text-slate-950">
                      {categoryState.userId === userId ? categoryState.categories.length : 0}
                    </p>
                  </div>
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                    <Icon name="folder" className="h-5 w-5" />
                  </span>
                </div>
                <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-slate-100">
                  <span className="h-full w-full rounded-full bg-indigo-500" />
                </div>
                {categoryState.error && categoryState.errorUserId === userId && (
                  <p role="alert" className="mt-3 text-sm text-red-700">
                    {categoryState.error}
                  </p>
                )}
              </article>
            </div>
          </section>

          <section
            id="document-search-section"
            className="mt-6 scroll-mt-24"
            aria-labelledby="search-title"
          >
            <div className="overflow-hidden rounded-2xl border border-indigo-100 bg-gradient-to-br from-indigo-50 via-white to-violet-50 p-5 shadow-sm md:p-6">
              <div className="flex items-start gap-3">
                <span className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-indigo-600 text-white shadow-lg shadow-indigo-200 sm:flex">
                  <Icon name="sparkles" className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 id="search-title" className="text-lg font-bold text-slate-950">חיפוש חכם במסמכים</h2>
                  <p className="mt-1 text-sm text-slate-500">חפשי במסמכים שלך באמצעות תיאור בשפה טבעית</p>
                </div>
              </div>

              <form className="mt-5 flex flex-col gap-2 sm:flex-row" onSubmit={(event) => event.preventDefault()}>
                <label className="sr-only" htmlFor="smart-search">חיפוש חכם</label>
                <div className="relative flex-1">
                  <Icon name="search" className="pointer-events-none absolute right-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                  <input
                    id="smart-search"
                    type="search"
                    value={searchQuery}
                    onChange={(event) => setSearchQuery(event.target.value)}
                    placeholder="לדוגמה: חשבוניות משנת 2025 או מסמכים מחברת הביטוח"
                    className="h-12 w-full rounded-xl border border-slate-200 bg-white pr-11 pl-4 text-sm text-slate-900 shadow-sm outline-none placeholder:text-slate-400 focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                  />
                </div>
                <button
                  type="submit"
                  className="h-12 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white shadow-md shadow-indigo-200 transition-colors hover:bg-indigo-700"
                >
                  חיפוש
                </button>
              </form>

              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <label className="text-xs font-bold text-slate-600" htmlFor="document-type-filter">
                  סוג המסמך
                  <select
                    id="document-type-filter"
                    value={selectedDocumentType}
                    onChange={(event) => setSelectedDocumentType(event.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                  >
                    <option value="">כל הסוגים</option>
                    {documentTypes.map((documentType) => (
                      <option key={documentType} value={documentType}>{documentType}</option>
                    ))}
                  </select>
                </label>

                <label className="text-xs font-bold text-slate-600" htmlFor="document-year-filter">
                  שנת המסמך
                  <select
                    id="document-year-filter"
                    value={selectedYear}
                    onChange={(event) => setSelectedYear(event.target.value)}
                    className="mt-1 h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm font-normal text-slate-800 outline-none focus:border-indigo-400 focus:ring-4 focus:ring-indigo-100"
                  >
                    <option value="">כל השנים</option>
                    {documentYears.map((year) => (
                      <option key={year} value={year}>{year}</option>
                    ))}
                  </select>
                </label>
                {hasActiveDocumentFilters && (
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('')
                      setSelectedDocumentType('')
                      setSelectedYear('')
                    }}
                    className="justify-self-start text-xs font-bold text-indigo-700 hover:text-indigo-900 sm:col-span-2"
                  >
                    ניקוי החיפוש והמסננים
                  </button>
                )}
              </div>
            </div>
          </section>
                </>
              )}

          <section
            id="documents-section"
            className="mt-6 scroll-mt-24"
            aria-labelledby="recent-title"
          >
            <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 md:px-6">
                <div>
                  <h2 id="recent-title" className="text-lg font-bold text-slate-950">
                    {activePage === 'categoryDocuments'
                      ? 'מסמכים בקטגוריה'
                      : hasActiveDocumentFilters
                        ? 'תוצאות חיפוש'
                        : 'מסמכים אחרונים'}
                  </h2>
                  <p role="status" aria-live="polite" className="mt-1 text-xs text-slate-500">
                    {activePage === 'categoryDocuments'
                      ? displayedDocuments.length === 1
                        ? 'מסמך אחד משויך לקטגוריה'
                        : `${displayedDocuments.length} מסמכים משויכים לקטגוריה`
                      : hasActiveDocumentFilters
                        ? `נמצאו ${filteredDocuments.length} מתוך ${documents.length} מסמכים`
                        : 'מסמכים שנוספו לחשבונך'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => void fetchDocuments()}
                  disabled={documentsLoading}
                  aria-label="רענון רשימת המסמכים"
                  aria-busy={documentsLoading}
                  className="inline-flex h-9 w-28 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-indigo-100 bg-indigo-50 px-2 text-xs font-bold text-indigo-700 transition-colors hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Icon name="refresh" className={`h-4 w-4${documentsLoading ? ' animate-spin' : ''}`} />
                  <span>רענון</span>
                </button>
              </div>

              {documentError && (
                <div role="alert" className="mx-5 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 md:mx-6">
                  {documentError}
                </div>
              )}

              {documentsLoading ? (
                <div role="status" aria-live="polite" aria-busy="true" className="flex items-center justify-center py-14 text-sm font-bold text-slate-500">
                  <span aria-hidden="true" className="ml-3 h-5 w-5 animate-spin rounded-full border-2 border-indigo-100 border-t-indigo-600" />
                  טוען מסמכים...
                </div>
              ) : activePage === 'categoryDocuments' && displayedDocuments.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-14 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-sky-50 text-sky-600">
                    <Icon name="folder" />
                  </span>
                  <p className="mt-4 font-bold text-slate-900">אין מסמכים בקטגוריה זו</p>
                  <p className="mt-1 text-sm text-slate-500">מסמכים שתשייכו לקטגוריה יופיעו כאן.</p>
                </div>
              ) : documents.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-14 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-slate-100 text-slate-500">
                    <Icon name="documents" />
                  </span>
                  <p className="mt-4 font-bold text-slate-900">עדיין אין מסמכים</p>
                  <p className="mt-1 text-sm text-slate-500">העלו את המסמך הראשון שלכם כדי להתחיל.</p>
                  <button
                    type="button"
                    onClick={() => setUploadOpen(true)}
                    className="mt-4 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white"
                  >
                    העלאת מסמך
                  </button>
                </div>
              ) : displayedDocuments.length === 0 ? (
                <div className="flex flex-col items-center px-6 py-14 text-center">
                  <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
                    <Icon name="search" />
                  </span>
                  <p className="mt-4 font-bold text-slate-900">לא נמצאו מסמכים מתאימים</p>
                  <p className="mt-1 text-sm text-slate-500">אפשר לשנות את מילות החיפוש או להסיר מסננים.</p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearchQuery('')
                      setSelectedDocumentType('')
                      setSelectedYear('')
                    }}
                    className="mt-4 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-bold text-white"
                  >
                    הצגת כל המסמכים
                  </button>
                </div>
              ) : (
                <>
                  <div className="hidden overflow-x-auto md:block">
                    <table className="w-full border-collapse text-right">
                      <thead>
                        <tr className="border-b border-slate-100 bg-slate-50/60 text-xs font-medium text-slate-500">
                          <th className="px-6 py-3">שם המסמך</th>
                          <th className="px-4 py-3">סוג קובץ</th>
                          <th className="px-4 py-3">גודל</th>
                          <th className="px-4 py-3">תאריך העלאה</th>
                          <th className="px-4 py-3">חילוץ טקסט</th>
                          <th className="w-64 px-4 py-3">קטגוריה</th>
                          <th className="w-56 px-4 py-3">פעולות</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {displayedDocuments.map((document) => (
                          <Fragment key={document.id}>
                          <tr className="text-sm text-slate-700 transition-colors hover:bg-slate-50/70">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <DocumentTypeIcon fileType={document.file_type} />
                                <span dir="auto" className="max-w-64 truncate font-bold text-slate-900">{document.file_name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-4 text-slate-500">{document.file_name.split('.').pop()?.toUpperCase() ?? 'קובץ'}</td>
                            <td className="px-4 py-4 text-slate-500">{formatFileSize(document.file_size)}</td>
                            <td className="px-4 py-4 text-slate-500" dir="ltr">{formatDocumentDate(document.created_at)}</td>
                            <td className="px-4 py-4">
                              <ProcessingStatus
                                document={document}
                                processing={processingId === document.id}
                                progress={extractionProgress?.documentId === document.id ? extractionProgress : undefined}
                              />
                              {document.processing_error && (
                                <p className="mt-1 max-w-44 text-xs leading-5 text-red-600">
                                  {document.processing_error}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-4 align-middle">
                              <DocumentCategoryLabel
                                document={document}
                                categories={currentUserCategories}
                                categoriesLoaded={categoriesLoaded}
                              />
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex flex-wrap items-center gap-2">
                                {document.extracted_text && (
                                  <button
                                    type="button"
                                    onClick={() => setTextDocument(document)}
                                    aria-label={`הצגת הטקסט שחולץ מתוך ${document.file_name}`}
                                    title="הצגת הטקסט שחולץ"
                                    className="inline-flex h-9 w-28 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-emerald-100 bg-emerald-50 px-2 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-100"
                                  >
                                    <Icon name="document" className="h-4 w-4" />
                                    <span>טקסט</span>
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => void handleAnalyzeDocument(document)}
                                  disabled={!document.extracted_text || analyzingId !== null}
                                  aria-busy={analyzingId === document.id}
                                  aria-label={
                                    analyzingId === document.id
                                      ? 'מנתח מסמך'
                                      : document.ai_analysis_status === 'review'
                                        ? 'ניסיון חוזר לניתוח'
                                        : document.ai_analysis_status === 'processed'
                                          ? 'ניתוח מסמך מחדש'
                                          : 'ניתוח מסמך'
                                  }
                                  title={!document.extracted_text ? 'יש לחלץ תחילה את הטקסט מהמסמך' : undefined}
                                  className="inline-flex h-9 w-28 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <Icon name="sparkles" className="h-4 w-4" />
                                  {analyzingId === document.id
                                    ? 'מנתח...'
                                    : document.ai_analysis_status === 'review'
                                      ? 'נסה שוב'
                                      : document.ai_analysis_status === 'processed'
                                        ? 'נתח שוב'
                                        : 'נתח מסמך'}
                                </button>
                                {(document.summary || document.ai_analysis_error) && hiddenAnalysisIds.has(document.id) && (
                                  <button
                                    type="button"
                                    onClick={() => setAnalysisResultVisibility(document.id, true)}
                                    aria-label="הצג תוצאות ניתוח"
                                    title="הצג תוצאות ניתוח"
                                    className="inline-flex h-9 w-28 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-indigo-200 bg-indigo-50 px-1 text-[10px] font-bold tracking-tight text-indigo-700 shadow-sm transition-colors hover:border-indigo-300 hover:bg-indigo-100 hover:text-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                                  >
                                    הצג תוצאות ניתוח
                                  </button>
                                )}
                                {(document.processing_status === 'pending' || document.processing_status === 'review') && (
                                  <button
                                    type="button"
                                    onClick={() => void handleProcessDocument(document)}
                                    disabled={processingId === document.id}
                                    className="inline-flex h-9 w-28 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-amber-100 bg-amber-50 px-2.5 text-xs font-bold text-amber-800 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                                  >
                                    {document.processing_status === 'review' ? 'ניסיון חוזר' : 'חילוץ'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => void handleViewDocument(document)}
                                  aria-label={`צפייה במסמך ${document.file_name}`}
                                  title="צפייה במסמך"
                                  className="inline-flex h-9 w-28 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50"
                                >
                                  <Icon name="eye" className="h-4 w-4" />
                                  <span>צפייה</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteDocument(document)}
                                  disabled={deletingId === document.id}
                                  aria-label={
                                    deletingId === document.id
                                      ? `מוחק את ${document.file_name}`
                                      : `מחיקת מסמך ${document.file_name}`
                                  }
                                  title={deletingId === document.id ? 'מוחק...' : 'מחיקת מסמך'}
                                  className="inline-flex h-9 w-28 shrink-0 items-center justify-center rounded-lg border border-red-100 bg-red-50 p-0 text-red-600 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <Icon name="trash" className="h-4 w-4" />
                                </button>
                              </div>
                            </td>
                          </tr>
                          {(document.summary || document.ai_analysis_error) && !hiddenAnalysisIds.has(document.id) && (
                            <tr>
                              <td colSpan={7} className="px-6 pb-4">
                                <AnalysisResult
                                  document={document}
                                  onClose={() => setAnalysisResultVisibility(document.id, false)}
                                />
                              </td>
                            </tr>
                          )}
                          </Fragment>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="divide-y divide-slate-100 md:hidden">
                    {displayedDocuments.map((document) => (
                      <article key={document.id} className="p-4">
                        <div className="flex items-start gap-3">
                          <DocumentTypeIcon fileType={document.file_type} />
                          <div className="min-w-0 flex-1">
                            <p dir="auto" className="truncate font-bold text-slate-900">{document.file_name}</p>
                            <p className="mt-1 text-xs text-slate-500">
                              {formatFileSize(document.file_size)} · {formatDocumentDate(document.created_at)}
                            </p>
                            <div className="mt-2">
                              <ProcessingStatus
                                document={document}
                                processing={processingId === document.id}
                                progress={extractionProgress?.documentId === document.id ? extractionProgress : undefined}
                              />
                            </div>
                            {document.processing_error && (
                              <p className="mt-1 text-xs text-red-600">{document.processing_error}</p>
                            )}
                          </div>
                        </div>
                        <div className="mt-3 flex items-center gap-2 rounded-lg border border-sky-100 bg-sky-50/60 px-3 py-2">
                          <span className="text-xs font-bold text-slate-600">קטגוריה:</span>
                          <DocumentCategoryLabel
                            document={document}
                            categories={currentUserCategories}
                            categoriesLoaded={categoriesLoaded}
                          />
                        </div>
                        <div className="mt-3 flex flex-wrap justify-end gap-2">
                          {document.extracted_text && (
                            <button
                              type="button"
                              onClick={() => setTextDocument(document)}
                              aria-label={`הצגת הטקסט שחולץ מתוך ${document.file_name}`}
                              title="הצגת הטקסט שחולץ"
                              className="inline-flex h-9 w-28 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-emerald-100 bg-emerald-50 px-2 text-xs font-bold text-emerald-700 transition-colors hover:bg-emerald-100"
                            >
                              <Icon name="document" className="h-4 w-4" />
                              <span>טקסט</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleAnalyzeDocument(document)}
                            disabled={!document.extracted_text || analyzingId !== null}
                            aria-busy={analyzingId === document.id}
                            aria-label={
                              analyzingId === document.id
                                ? 'מנתח מסמך'
                                : document.ai_analysis_status === 'review'
                                  ? 'ניסיון חוזר לניתוח'
                                  : document.ai_analysis_status === 'processed'
                                    ? 'ניתוח מסמך מחדש'
                                    : 'ניתוח מסמך'
                            }
                            title={!document.extracted_text ? 'יש לחלץ תחילה את הטקסט מהמסמך' : undefined}
                            className="inline-flex h-9 w-28 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-violet-600 px-2 text-xs font-bold text-white shadow-sm transition-colors hover:bg-violet-700 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Icon name="sparkles" className="h-4 w-4" />
                            {analyzingId === document.id
                              ? 'מנתח...'
                              : document.ai_analysis_status === 'review'
                                ? 'נסה שוב'
                                : document.ai_analysis_status === 'processed'
                                  ? 'נתח שוב'
                                  : 'נתח מסמך'}
                          </button>
                          {(document.summary || document.ai_analysis_error) && hiddenAnalysisIds.has(document.id) && (
                            <button
                                  type="button"
                                  onClick={() => setAnalysisResultVisibility(document.id, true)}
                                  aria-label="הצג תוצאות ניתוח"
                                  title="הצג תוצאות ניתוח"
                                  className="inline-flex h-9 w-28 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-indigo-200 bg-indigo-50 px-1 text-[10px] font-bold tracking-tight text-indigo-700 shadow-sm transition-colors hover:border-indigo-300 hover:bg-indigo-100 hover:text-indigo-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2"
                            >
                                  הצג תוצאות ניתוח
                            </button>
                          )}
                          {(document.processing_status === 'pending' || document.processing_status === 'review') && (
                            <button
                              type="button"
                              onClick={() => void handleProcessDocument(document)}
                              disabled={processingId === document.id}
                              className="inline-flex h-9 w-28 shrink-0 items-center justify-center whitespace-nowrap rounded-lg border border-amber-100 bg-amber-50 px-2.5 text-xs font-bold text-amber-800 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              {document.processing_status === 'review' ? 'ניסיון חוזר' : 'חילוץ'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleViewDocument(document)}
                            aria-label={`צפייה במסמך ${document.file_name}`}
                            title="צפייה במסמך"
                            className="inline-flex h-9 w-28 shrink-0 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2 text-xs font-bold text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50"
                          >
                            <Icon name="eye" className="h-4 w-4" />
                            <span>צפייה</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteDocument(document)}
                            disabled={deletingId === document.id}
                            aria-label={
                              deletingId === document.id
                                ? `מוחק את ${document.file_name}`
                                : `מחיקת מסמך ${document.file_name}`
                            }
                            title={deletingId === document.id ? 'מוחק...' : 'מחיקת מסמך'}
                            className="inline-flex h-9 w-28 shrink-0 items-center justify-center rounded-lg border border-red-100 bg-red-50 p-0 text-red-600 transition-colors hover:bg-red-100 disabled:cursor-not-allowed disabled:opacity-50"
                          >
                            <Icon name="trash" className="h-4 w-4" />
                          </button>
                        </div>
                        {(document.summary || document.ai_analysis_error) && !hiddenAnalysisIds.has(document.id) && (
                          <AnalysisResult
                            document={document}
                            onClose={() => setAnalysisResultVisibility(document.id, false)}
                          />
                        )}
                      </article>
                    ))}
                  </div>
                </>
              )}
            </article>
          </section>
            </>
          )}
        </main>
      </div>
    </div>
  )
}

export default Dashboard
