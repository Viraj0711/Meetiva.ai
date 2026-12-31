'use client';

import {
  AlertCircle,
  CheckCircle2,
  FileArchive,
  FileAudio,
  FileCode2,
  FileIcon,
  FileImage,
  FileSpreadsheet,
  FileText,
  FileVideo,
  Loader2,
  RotateCcw,
  UploadCloud,
  X,
} from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useCallback, useId, useRef, useState } from 'react';
import { Tooltip } from '@/components/motion/tooltip';
import { EASE_OUT } from '@/lib/ease';
import { useLocale, useMessages } from '@/lib/i18n';
import { cn } from '@/lib/utils';
import {
  createFileUploadItem,
  fileUploadMessages,
  type FileUploadClassNames,
  type FileUploadItem,
  type FileUploadMessages,
  type FileUploadProps,
  type FileUploadStatus,
} from './file-upload.types';

export { createFileUploadItem };
export type { FileUploadItem };

type Translate = (
  key: string,
  values?: Record<string, string | number>,
) => string;

const ROW_TRANSITION = { duration: 0.22, ease: EASE_OUT } as const;
const FAST_TRANSITION = { duration: 0.16, ease: EASE_OUT } as const;

const STATUS_TONE: Record<FileUploadStatus, string> = {
  queued: 'text-muted-foreground',
  uploading: 'text-foreground',
  success: 'text-emerald-600 dark:text-emerald-400',
  error: 'text-destructive',
};

function clampProgress(value: number | undefined, status: FileUploadStatus) {
  if (status === 'success') return 100;
  if (value === undefined || Number.isNaN(value)) return 0;
  return Math.max(0, Math.min(100, value));
}

const UNITS = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'] as const;

/** `locale` localizes digits and unit names; without it the English `KB`/`MB` form stays. */
function formatBytes(bytes: number, locale?: string) {
  const positive = Number.isFinite(bytes) && bytes > 0;
  const exponent = positive
    ? Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), UNITS.length - 1)
    : 0;
  const value = positive ? bytes / 1024 ** exponent : 0;
  const digits = value >= 10 || exponent === 0 ? 0 : 1;

  if (!locale) {
    return `${value.toFixed(digits)} ${['B', 'KB', 'MB', 'GB', 'TB'][exponent]}`;
  }
  return new Intl.NumberFormat(locale, {
    style: 'unit',
    unit: UNITS[exponent],
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  }).format(value);
}

function fileKind(item: FileUploadItem) {
  const extension = item.name.includes('.')
    ? item.name.split('.').pop()
    : undefined;

  if (extension) return extension.toUpperCase();
  if (item.type) return item.type.split('/').pop()?.toUpperCase();
  return 'FILE';
}

function FileLeadingIcon({ item, className }: { item: FileUploadItem; className?: string }) {
  const extension = item.name.includes('.')
    ? item.name.split('.').pop()?.toLowerCase()
    : undefined;
  const type = item.type ?? '';

  if (type.startsWith('image/')) return <FileImage className={className} />;
  if (type.startsWith('video/')) return <FileVideo className={className} />;
  if (type.startsWith('audio/')) return <FileAudio className={className} />;
  if (
    type.includes('zip') ||
    type.includes('compressed') ||
    ['zip', 'rar', '7z', 'tar', 'gz'].includes(extension ?? '')
  ) {
    return <FileArchive className={className} />;
  }
  if (
    type.includes('spreadsheet') ||
    type.includes('excel') ||
    ['csv', 'xls', 'xlsx'].includes(extension ?? '')
  ) {
    return <FileSpreadsheet className={className} />;
  }
  if (
    type.includes('pdf') ||
    type.startsWith('text/') ||
    ['pdf', 'doc', 'docx', 'md', 'txt'].includes(extension ?? '')
  ) {
    return <FileText className={className} />;
  }
  if (
    [
      'css',
      'html',
      'js',
      'jsx',
      'json',
      'mdx',
      'ts',
      'tsx',
      'xml',
      'yaml',
      'yml',
    ].includes(extension ?? '')
  ) {
    return <FileCode2 className={className} />;
  }

  return <FileIcon className={className} />;
}

function StatusIcon({
  status,
  reduce,
  t,
}: {
  status: FileUploadStatus;
  reduce: boolean;
  t: Translate;
}) {
  const iconClassName = 'h-4 w-4';

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.span
        key={status}
        initial={
          reduce
            ? { opacity: 0 }
            : { opacity: 0, transform: 'translateY(4px)' }
        }
        animate={{ opacity: 1, transform: 'translateY(0px)' }}
        exit={
          reduce
            ? { opacity: 0 }
            : { opacity: 0, transform: 'translateY(-4px)' }
        }
        transition={FAST_TRANSITION}
        className={cn('grid h-6 w-6 place-items-center', STATUS_TONE[status])}
      >
        {status === 'success' ? (
          <CheckCircle2 className={iconClassName} />
        ) : status === 'error' ? (
          <AlertCircle className={iconClassName} />
        ) : status === 'uploading' ? (
          <Loader2 className={cn(iconClassName, 'motion-safe:animate-spin')} />
        ) : (
          <FileIcon className={iconClassName} />
        )}
        <span className="sr-only">{t(status)}</span>
      </motion.span>
    </AnimatePresence>
  );
}

function FileUploadRow({
  item,
  onRemove,
  onRetry,
  classNames,
  t,
}: {
  item: FileUploadItem;
  onRemove: (item: FileUploadItem) => void;
  onRetry: (item: FileUploadItem) => void;
  classNames?: FileUploadClassNames;
  t: Translate;
}) {
  const reduce = useReducedMotion() ?? false;
  const { locale } = useLocale();
  const status = item.status ?? 'queued';
  const progress = clampProgress(item.progress, status);
  const progressRatio = progress / 100;
  const showProgress = status === 'uploading' || status === 'success';

  return (
    <motion.li
      layout={!reduce}
      initial={
        reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateY(8px)' }
      }
      animate={{ opacity: 1, transform: 'translateY(0px)' }}
      exit={
        reduce ? { opacity: 0 } : { opacity: 0, transform: 'translateY(-6px)' }
      }
      transition={ROW_TRANSITION}
      className={cn(
        'relative overflow-hidden rounded-2xl border border-border bg-background p-3',
        classNames?.item,
      )}
    >
      <div className="flex items-center gap-3">
        <div
          className={cn(
            'grid h-11 w-11 shrink-0 place-items-center rounded-full bg-muted text-muted-foreground',
            classNames?.leading,
          )}
        >
          <FileLeadingIcon item={item} className="h-5 w-5" />
        </div>

        <div className={cn('min-w-0 flex-1', classNames?.content)}>
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p
                className={cn(
                  'truncate text-sm font-medium text-foreground',
                  classNames?.name,
                )}
              >
                {item.name}
              </p>
              <p
                className={cn(
                  'mt-0.5 text-xs text-muted-foreground',
                  classNames?.meta,
                )}
              >
                {fileKind(item)} · {formatBytes(item.size, locale)}
                {status === 'error' && item.error ? ` · ${item.error}` : null}
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-1">
              <StatusIcon status={status} reduce={reduce} t={t} />
              {status === 'error' ? (
                <Tooltip content={t('retry', { name: item.name })} side="top">
                  <button
                    type="button"
                    onClick={() => onRetry(item)}
                    aria-label={t('retry', { name: item.name })}
                    className={cn(
                      'grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground active:scale-95',
                      classNames?.action,
                    )}
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                  </button>
                </Tooltip>
              ) : null}
              <Tooltip content={t('remove', { name: item.name })} side="top">
                <button
                  type="button"
                  onClick={() => onRemove(item)}
                  aria-label={t('remove', { name: item.name })}
                  className={cn(
                    'grid h-7 w-7 place-items-center rounded-full text-muted-foreground transition-colors duration-150 hover:bg-muted hover:text-foreground active:scale-95',
                    classNames?.action,
                  )}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </Tooltip>
            </div>
          </div>

          {showProgress ? (
            <div
              role="progressbar"
              aria-valuemin={0}
              aria-valuemax={100}
              aria-valuenow={Math.round(progress)}
              aria-label={t('progress', { name: item.name })}
              className={cn(
                'mt-3 h-1.5 overflow-hidden rounded-full bg-muted',
                classNames?.progress,
              )}
            >
              <motion.div
                className={cn(
                  'h-full rounded-full',
                  status === 'success'
                    ? 'bg-success'
                    : 'bg-primary',
                )}
                style={{
                  transformOrigin: 'left',
                  transform: reduce ? `scaleX(${progressRatio})` : undefined,
                }}
                initial={false}
                animate={
                  reduce ? undefined : { transform: `scaleX(${progressRatio})` }
                }
                transition={{ duration: 0.28, ease: EASE_OUT }}
              />
            </div>
          ) : null}
        </div>
      </div>
    </motion.li>
  );
}

export function FileUpload({
  value,
  defaultValue,
  onValueChange,
  onFilesAdded,
  onRemove,
  onRetry,
  accept,
  multiple = true,
  maxFiles,
  disabled = false,
  variant = 'default',
  title,
  description,
  browseLabel,
  labels,
  className,
  classNames,
}: FileUploadProps) {
  const t = useMessages('fileUpload', fileUploadMessages as FileUploadMessages, labels);
  const inputId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const dragDepthRef = useRef(0);
  const reduce = useReducedMotion() ?? false;

  const [internalValue, setInternalValue] = useState(defaultValue ?? []);
  const isControlled = value !== undefined;
  const items = value ?? internalValue;

  const setItems = useCallback(
    (next: FileUploadItem[]) => {
      if (!isControlled) {
        setInternalValue(next);
      }

      onValueChange?.(next);
    },
    [isControlled, onValueChange],
  );

  const [dragging, setDragging] = useState(false);

  const commit = useCallback(
    (next: FileUploadItem[]) => {
      setItems(next);
    },
    [setItems],
  );

  const addFiles = useCallback(
    (incomingFiles: File[]) => {
      if (disabled || incomingFiles.length === 0) return;

      const remainingSlots =
        maxFiles === undefined ? incomingFiles.length : maxFiles - items.length;
      if (remainingSlots <= 0) return;

      const files = incomingFiles.slice(
        0,
        multiple ? remainingSlots : Math.min(1, remainingSlots),
      );
      const added = files.map((file, index) => createFileUploadItem(file, index));

      if (added.length === 0) return;

      commit([...items, ...added]);
      onFilesAdded?.(added, files);
    },
    [commit, disabled, items, maxFiles, multiple, onFilesAdded],
  );

  const removeItem = useCallback(
    (item: FileUploadItem) => {
      commit(items.filter((entry) => entry.id !== item.id));
      onRemove?.(item);
    },
    [commit, items, onRemove],
  );

  const retryItem = useCallback(
    (item: FileUploadItem) => {
      const retryingItem = {
        ...item,
        error: undefined,
        progress: 0,
        status: 'uploading' as const,
      };

      commit(
        items.map((entry) => (entry.id === item.id ? retryingItem : entry)),
      );
      onRetry?.(retryingItem);
    },
    [commit, items, onRetry],
  );

  const resetDrag = useCallback(() => {
    dragDepthRef.current = 0;
    setDragging(false);
  }, []);

  const maxReached = maxFiles !== undefined && items.length >= maxFiles;
  const centered = variant === 'centered';

  return (
    <div className={cn('w-full space-y-3', className, classNames?.root)}>
      <input
        ref={inputRef}
        id={inputId}
        type="file"
        aria-label={t('input')}
        accept={accept}
        multiple={multiple}
        disabled={disabled || maxReached}
        tabIndex={-1}
        className="sr-only"
        onChange={(event) => {
          addFiles(Array.from(event.currentTarget.files ?? []));
          event.currentTarget.value = '';
        }}
      />

      <button
        type="button"
        disabled={disabled || maxReached}
        data-dragging={dragging}
        onClick={() => inputRef.current?.click()}
        onDragEnter={(event) => {
          if (disabled || maxReached) return;
          event.preventDefault();
          dragDepthRef.current += 1;
          setDragging(true);
        }}
        onDragOver={(event) => {
          if (disabled || maxReached) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = 'copy';
          setDragging(true);
        }}
        onDragLeave={(event) => {
          if (disabled || maxReached) return;
          event.preventDefault();
          dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
          if (dragDepthRef.current === 0) setDragging(false);
        }}
        onDrop={(event) => {
          if (disabled || maxReached) return;
          event.preventDefault();
          resetDrag();
          addFiles(Array.from(event.dataTransfer.files));
        }}
        className={cn(
          'group relative flex w-full overflow-hidden rounded-2xl border border-dashed border-border bg-background outline-none',
          'transition-[border-color,transform] duration-200 active:scale-[0.99]',
          'hover:border-foreground/40 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background',
          'data-[dragging=true]:border-foreground',
          'disabled:pointer-events-none disabled:opacity-55',
          centered
            ? 'min-h-56 flex-col items-center justify-center gap-3 p-7 text-center'
            : 'items-center gap-4 p-5 text-left',
          classNames?.dropzone,
        )}
      >
        <motion.span
          aria-hidden="true"
          className={cn(
            'grid shrink-0 place-items-center bg-muted text-foreground',
            centered
              ? 'h-16 w-16 rounded-full border border-border'
              : 'h-14 w-14 rounded-full',
          )}
          animate={
            reduce
              ? undefined
              : {
                  transform: dragging
                    ? 'translateY(-2px)'
                    : 'translateY(0px)',
                }
          }
          transition={FAST_TRANSITION}
        >
          <UploadCloud className={centered ? 'h-7 w-7' : 'h-6 w-6'} />
        </motion.span>

        <span className={cn('min-w-0', centered ? 'max-w-xs' : 'flex-1')}>
          <span
            className={cn(
              'block font-medium text-foreground',
              centered ? 'text-base' : 'text-sm',
            )}
          >
            {maxReached ? t('limitTitle') : (title ?? t('title'))}
          </span>
          <span
            className={cn(
              'block text-xs text-muted-foreground',
              centered ? 'mt-1 leading-5' : 'mt-0.5',
            )}
          >
            {maxReached
              ? t('limitDescription', { count: items.length, max: maxFiles ?? 0 })
              : (description ?? t('description'))}
          </span>
        </span>

        <span
          className={cn(
            'shrink-0 rounded-full border border-border text-xs font-medium text-foreground transition-colors duration-150 group-hover:bg-muted',
            centered ? 'mt-1 px-4 py-2' : 'px-3.5 py-2',
          )}
        >
          {browseLabel ?? t('browse')}
        </span>
      </button>

      <ul className={cn('space-y-2', classNames?.queue)}>
        <AnimatePresence initial={false}>
          {items.map((item) => (
            <FileUploadRow
              key={item.id}
              item={item}
              onRemove={removeItem}
              onRetry={retryItem}
              classNames={classNames}
              t={t}
            />
          ))}
        </AnimatePresence>
      </ul>
    </div>
  );
}
