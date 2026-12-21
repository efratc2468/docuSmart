import { useEffect, useRef, useState, type ReactNode } from 'react'
import { useAuth } from './auth/AuthContext'
import {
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
import { getExtractableDocumentType } from './lib/extraction'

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
  active?: boolean
}

const navigationItems: NavigationItem[] = [
  { label: 'דף הבית', icon: 'home', active: true },
  { label: 'המסמכים שלי', icon: 'documents' },
  { label: 'חיפוש חכם', icon: 'search' },
  { label: 'קטגוריות', icon: 'categories' },
  { label: 'הגדרות', icon: 'settings' },
]

function Sidebar({ open, onClose }: { open: boolean; onClose: () => void }) {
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
        className={`fixed right-0 top-0 z-50 flex h-dvh w-64 flex-col border-l border-slate-200 bg-white px-4 py-5 transition-transform duration-200 lg:translate-x-0 ${
          open ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        <div className="flex h-12 items-center justify-between px-2">
          <a href="#" className="flex items-center gap-3 text-slate-900" aria-label="DocuSmart - דף הבית">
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
            <a
              key={item.label}
              href="#"
              className={`flex items-center gap-3 rounded-xl px-3 py-3 text-sm font-medium transition-colors ${
                item.active
                  ? 'bg-indigo-50 text-indigo-700'
                  : 'text-slate-600 hover:bg-slate-50 hover:text-slate-950'
              }`}
            >
              <Icon name={item.icon} className="h-5 w-5" />
              <span>{item.label}</span>
            </a>
          ))}
        </nav>

        <div className="mt-auto rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4">
          <div className="flex items-center gap-2 text-indigo-700">
            <Icon name="sparkles" className="h-5 w-5" />
            <span className="text-sm font-bold">שטח אחסון</span>
          </div>
          <p className="mt-2 text-xs text-slate-500">2.4 GB מתוך 10 GB בשימוש</p>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-indigo-100">
            <div className="h-full w-[24%] rounded-full bg-indigo-600" />
          </div>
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

function ProcessingStatus({ document, processing }: { document: UploadedDocument; processing: boolean }) {
  if (processing || document.processing_status === 'processing') {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-700 ring-1 ring-inset ring-amber-600/10">
        <span className="h-2 w-2 animate-pulse rounded-full bg-amber-500" />
        מחלץ טקסט...
      </span>
    )
  }

  if (document.processing_status === 'processed') {
    return (
      <span className="inline-flex rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-bold text-emerald-700 ring-1 ring-inset ring-emerald-600/10">
        הטקסט מוכן
      </span>
    )
  }

  if (document.processing_status === 'review') {
    return (
      <span className="inline-flex rounded-full bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700 ring-1 ring-inset ring-red-600/10">
        נכשל
      </span>
    )
  }

  return (
    <span className="inline-flex rounded-full bg-slate-100 px-2.5 py-1 text-xs font-bold text-slate-600 ring-1 ring-inset ring-slate-500/10">
      ממתין
    </span>
  )
}

function Dashboard() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const { user, signOut } = useAuth()
  const [documents, setDocuments] = useState<UploadedDocument[]>([])
  const [documentsLoading, setDocumentsLoading] = useState(true)
  const [documentError, setDocumentError] = useState('')
  const [uploadOpen, setUploadOpen] = useState(false)
  const [selectedFile, setSelectedFile] = useState<File | null>(null)
  const [uploadError, setUploadError] = useState('')
  const [uploadSuccess, setUploadSuccess] = useState('')
  const [uploading, setUploading] = useState(false)
  const [deletingId, setDeletingId] = useState<string | null>(null)
  const [processingId, setProcessingId] = useState<string | null>(null)
  const [textDocument, setTextDocument] = useState<UploadedDocument | null>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const userId = user?.id
  const fullName =
    typeof user?.user_metadata.full_name === 'string'
      ? user.user_metadata.full_name
      : user?.email?.split('@')[0] ?? 'משתמש'

  const handleSignOut = async () => {
    await signOut()
  }

  const fetchDocuments = async () => {
    if (!user) return

    setDocumentsLoading(true)
    setDocumentError('')
    try {
      const userDocuments = await fetchUserDocuments(user.id)
      setDocuments(userDocuments)
    } catch (error) {
      setDocumentError(error instanceof Error ? error.message : 'טעינת המסמכים נכשלה.')
    } finally {
      setDocumentsLoading(false)
    }
  }

  useEffect(() => {
    if (!userId) {
      return
    }

    let active = true

    void fetchUserDocuments(userId)
      .then((userDocuments) => {
        if (active) setDocuments(userDocuments)
      })
      .catch((error) => {
        if (active) {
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
        setDocuments((currentDocuments) =>
          currentDocuments.map((document) =>
            document.id === uploadedDocument.id
              ? { ...document, processing_status: 'processing' }
              : document,
          ),
        )

        try {
          const processedDocument = await processDocument(uploadedDocument)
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
        }
      } else {
        setUploadSuccess('המסמך הועלה בהצלחה.')
        await fetchDocuments()
      }
    } catch (error) {
      setUploadError(error instanceof Error ? error.message : 'העלאת המסמך נכשלה.')
    } finally {
      setUploading(false)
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
    setDocumentError('')

    setDocuments((currentDocuments) =>
      currentDocuments.map((currentDocument) =>
        currentDocument.id === document.id
          ? { ...currentDocument, processing_status: 'processing', processing_error: null }
          : currentDocument,
      ),
    )

    try {
      const processedDocument = await processDocument(document)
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
    }
  }

  return (
    <div className="min-h-dvh bg-slate-50" dir="rtl">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />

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
              <button
                type="button"
                className="hidden items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm font-medium text-slate-700 shadow-sm transition-colors hover:bg-slate-50 sm:flex"
              >
                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700">
                  {fullName.slice(0, 2)}
                </span>
                <span>{fullName}</span>
              </button>
              <button
                type="button"
                onClick={() => void handleSignOut()}
                className="rounded-xl border border-slate-200 px-3 py-2.5 text-sm font-bold text-slate-600 shadow-sm transition-colors hover:bg-slate-50"
              >
                יציאה
              </button>
              <button
                type="button"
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

        {uploadOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 px-4 backdrop-blur-sm" role="dialog" aria-modal="true">
            <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-5 shadow-2xl sm:p-6">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-slate-950">העלאת מסמך</h2>
                  <p className="mt-1 text-xs text-slate-500">PDF, DOCX, DOC, TXT, JPG, JPEG או PNG עד 10 MB</p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!uploading) setUploadOpen(false)
                  }}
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
                    <p className="truncate text-sm font-bold text-slate-900">{selectedFile.name}</p>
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
                  onClick={() => setUploadOpen(false)}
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
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/40 px-4 backdrop-blur-sm" role="dialog" aria-modal="true">
            <div className="flex max-h-[80dvh] w-full max-w-3xl flex-col rounded-2xl border border-slate-200 bg-white shadow-2xl">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
                <div className="min-w-0">
                  <h2 className="font-bold text-slate-950">טקסט שחולץ</h2>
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
              <pre className="whitespace-pre-wrap break-words overflow-y-auto px-5 py-5 font-sans text-sm leading-7 text-slate-700">
                {textDocument.extracted_text}
              </pre>
            </div>
          </div>
        )}

        <main className="mx-auto max-w-[1400px] px-4 py-6 md:px-6 lg:px-8 lg:py-8">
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
                value={String(documents.filter((document) => document.processing_status === 'processed').length)}
                note="מסמכים שעברו עיבוד"
                icon="sparkles"
                iconClass="bg-emerald-50 text-emerald-600"
              />
              <StatCard
                title="ממתינים לעיבוד"
                value={String(documents.filter((document) => document.processing_status !== 'processed').length)}
                note="ממתינים או בעיבוד"
                icon="clock"
                iconClass="bg-amber-50 text-amber-600"
              />

              <article className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm">
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-slate-500">קטגוריות</p>
                    <p className="mt-2 text-3xl font-bold text-slate-950">1</p>
                  </div>
                  <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                    <Icon name="folder" className="h-5 w-5" />
                  </span>
                </div>
                <div className="mt-4 flex h-2 overflow-hidden rounded-full bg-slate-100">
                  <span className="h-full w-full rounded-full bg-indigo-500" />
                </div>
              </article>
            </div>
          </section>

          <section className="mt-6" aria-labelledby="search-title">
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
                    placeholder="חפשי מסמך לפי תיאור חופשי, למשל: אישורי מס הכנסה משנת 2024"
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
            </div>
          </section>

          <section className="mt-6" aria-labelledby="recent-title">
            <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
              <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4 md:px-6">
                <div>
                  <h2 id="recent-title" className="text-lg font-bold text-slate-950">מסמכים אחרונים</h2>
                  <p className="mt-1 text-xs text-slate-500">מסמכים שנוספו לחשבונך</p>
                </div>
                <button
                  type="button"
                  onClick={() => void fetchDocuments()}
                  disabled={documentsLoading}
                  className="text-sm font-bold text-indigo-600 hover:text-indigo-800 disabled:opacity-50"
                >
                  רענון
                </button>
              </div>

              {documentError && (
                <div role="alert" className="mx-5 mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 md:mx-6">
                  {documentError}
                </div>
              )}

              {documentsLoading ? (
                <div className="flex items-center justify-center py-14 text-sm font-bold text-slate-500">
                  <span className="ml-3 h-5 w-5 animate-spin rounded-full border-2 border-indigo-100 border-t-indigo-600" />
                  טוען מסמכים...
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
                          <th className="w-28 px-4 py-3">פעולות</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {documents.map((document) => (
                          <tr key={document.id} className="text-sm text-slate-700 transition-colors hover:bg-slate-50/70">
                            <td className="px-6 py-4">
                              <div className="flex items-center gap-3">
                                <DocumentTypeIcon fileType={document.file_type} />
                                <span className="max-w-64 truncate font-bold text-slate-900">{document.file_name}</span>
                              </div>
                            </td>
                            <td className="px-4 py-4 text-slate-500">{document.file_name.split('.').pop()?.toUpperCase() ?? 'קובץ'}</td>
                            <td className="px-4 py-4 text-slate-500">{formatFileSize(document.file_size)}</td>
                            <td className="px-4 py-4 text-slate-500" dir="ltr">{formatDocumentDate(document.created_at)}</td>
                            <td className="px-4 py-4">
                              <ProcessingStatus
                                document={document}
                                processing={processingId === document.id}
                              />
                              {document.processing_error && (
                                <p className="mt-1 max-w-44 text-xs leading-5 text-red-600">
                                  {document.processing_error}
                                </p>
                              )}
                            </td>
                            <td className="px-4 py-4">
                              <div className="flex items-center gap-1">
                                {document.extracted_text && (
                                  <button
                                    type="button"
                                    onClick={() => setTextDocument(document)}
                                    className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-emerald-700 hover:bg-emerald-50"
                                  >
                                    טקסט
                                  </button>
                                )}
                                {(document.processing_status === 'pending' || document.processing_status === 'review') && (
                                  <button
                                    type="button"
                                    onClick={() => void handleProcessDocument(document)}
                                    disabled={processingId === document.id}
                                    className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-amber-700 hover:bg-amber-50 disabled:opacity-50"
                                  >
                                    {document.processing_status === 'review' ? 'ניסיון חוזר' : 'חילוץ'}
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => void handleViewDocument(document)}
                                  className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-indigo-600 hover:bg-indigo-50"
                                >
                                  צפייה
                                </button>
                                <button
                                  type="button"
                                  onClick={() => void handleDeleteDocument(document)}
                                  disabled={deletingId === document.id}
                                  className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-red-600 hover:bg-red-50 disabled:opacity-50"
                                >
                                  {deletingId === document.id ? 'מוחק...' : 'מחיקה'}
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="divide-y divide-slate-100 md:hidden">
                    {documents.map((document) => (
                      <article key={document.id} className="p-4">
                        <div className="flex items-start gap-3">
                          <DocumentTypeIcon fileType={document.file_type} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate font-bold text-slate-900">{document.file_name}</p>
                            <p className="mt-1 text-xs text-slate-500">
                              {formatFileSize(document.file_size)} · {formatDocumentDate(document.created_at)}
                            </p>
                            <div className="mt-2">
                              <ProcessingStatus
                                document={document}
                                processing={processingId === document.id}
                              />
                            </div>
                            {document.processing_error && (
                              <p className="mt-1 text-xs text-red-600">{document.processing_error}</p>
                            )}
                          </div>
                        </div>
                        <div className="mt-3 flex justify-end gap-2">
                          {document.extracted_text && (
                            <button
                              type="button"
                              onClick={() => setTextDocument(document)}
                              className="rounded-lg bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-700"
                            >
                              טקסט
                            </button>
                          )}
                          {(document.processing_status === 'pending' || document.processing_status === 'review') && (
                            <button
                              type="button"
                              onClick={() => void handleProcessDocument(document)}
                              disabled={processingId === document.id}
                              className="rounded-lg bg-amber-50 px-3 py-2 text-xs font-bold text-amber-700 disabled:opacity-50"
                            >
                              {document.processing_status === 'review' ? 'ניסיון חוזר' : 'חילוץ'}
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => void handleViewDocument(document)}
                            className="rounded-lg bg-indigo-50 px-3 py-2 text-xs font-bold text-indigo-700"
                          >
                            צפייה
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleDeleteDocument(document)}
                            disabled={deletingId === document.id}
                            className="rounded-lg bg-red-50 px-3 py-2 text-xs font-bold text-red-700 disabled:opacity-50"
                          >
                            {deletingId === document.id ? 'מוחק...' : 'מחיקה'}
                          </button>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </article>
          </section>
        </main>
      </div>
    </div>
  )
}

export default Dashboard
