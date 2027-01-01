import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Upload as UploadIcon, FileText, CheckCircle2, Mic, Video, ArrowRight, FileDown, BookOpen, Loader2, Zap } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { Progress } from '@/components/ui/Progress';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { meetingService, type DuplicateMeetingInfo, type UploadDuplicateError } from '@/services';
import { useSubscription } from '@/hooks/useAuth';
import { useAppDispatch } from '@/store/hooks';
import { addToast } from '@/store/slices/uiSlice';
import { apiClient } from '@/services/api.client';
import { retryWithBackoff, isNetworkError, describeNetworkError } from '@/utils/retry.utils';

const GRAD = '#5B3FD6';
const GRAD2 = '#8B5CF6';
const AMBER_TINT = 'var(--accent-muted)';

interface FileUploadState {
  file: File | null;
  uploading: boolean;
  progress: number;
  error: string | null;
  exportUrl: string | null;
  meetingId: string | null;
}

const Upload: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const dispatch = useAppDispatch();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [meetingTitle, setMeetingTitle] = useState('');
  const { data: subscription } = useSubscription();
  const [uploadState, setUploadState] = useState<FileUploadState>({
    file: null, uploading: false, progress: 0, error: null, exportUrl: null, meetingId: null,
  });
  const [drag, setDrag] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [duplicateMeeting, setDuplicateMeeting] = useState<DuplicateMeetingInfo | null>(null);
  const [limitReached, setLimitReached] = useState(false);
  const [processingMode, setProcessingMode] = useState<'tasks' | 'minutes' | 'both' | null>(null);
  const [completedMode, setCompletedMode] = useState<'tasks' | 'minutes' | 'both' | null>(null);
  const [processing, setProcessing] = useState(false);
  const lastNudgedCount = useRef<number | null>(null);

  const acceptedExtensions = '.mp3,.wav,.m4a,.aac,.mp4,.mpeg,.mov,.avi,.txt';
  const audioExtensions = ['mp3', 'wav', 'm4a', 'aac', 'mpeg'];
  const videoExtensions = ['mp4', 'mov', 'avi'];

  const getSummaryMode = (): string => {
    try {
      const saved = localStorage.getItem('meetiva_general_prefs');
      if (saved) {
        const prefs = JSON.parse(saved);
        const val: string = prefs.summaryLength || '';
        if (val.startsWith('Brief')) return 'brief';
        if (val.startsWith('Detailed')) return 'detailed';
      }
    } catch { /* ignore */ }
    return 'standard';
  };

  const getFileCategory = (file: File): 'audio' | 'video' | 'text' => {
    const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
    if (audioExtensions.includes(ext)) return 'audio';
    if (videoExtensions.includes(ext)) return 'video';
    return 'text';
  };

  useEffect(() => {
    if (!subscription || subscription.isSubscribed) return;
    if (subscription.meetingCountThisMonth === 0) { lastNudgedCount.current = null; return; }
    if (subscription.meetingsRemaining === 1 && lastNudgedCount.current !== 1) {
      lastNudgedCount.current = 1;
      dispatch(addToast({ type: 'warning', message: 'You have 1 meeting remaining this month. Upgrade to Team for unlimited meetings.', duration: 8000 }));
    }
  }, [subscription, dispatch]);

  useEffect(() => {
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      if (uploadState.uploading) { e.preventDefault(); e.returnValue = ''; }
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [uploadState.uploading]);

  const validateFile = (file: File): string | null => {
    const maxSize = 25 * 1024 * 1024;
    if (file.size > maxSize) return 'File size must be less than 25MB.';
    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    const validExtensions = ['mp3', 'wav', 'm4a', 'aac', 'mp4', 'mpeg', 'mov', 'avi', 'txt'];
    if (!fileExtension || !validExtensions.includes(fileExtension)) return 'Upload an audio, video, or .txt transcript file.';
    return null;
  };

  const handleFile = (file: File) => {
    const error = validateFile(file);
    if (error) { setUploadState({ file: null, uploading: false, progress: 0, error, exportUrl: null, meetingId: null }); return; }
    setUploadState({ file, uploading: false, progress: 0, error: null, exportUrl: null, meetingId: null });
    if (!meetingTitle) setMeetingTitle(file.name.replace(/\.[^/.]+$/, ''));
  };

  const processMeeting = async (mode: 'tasks' | 'minutes' | 'both') => {
    setProcessingMode(mode);
    setProcessing(true);
    try {
      const result = await apiClient.post<{ minutesExportUrl?: string; actionItemsExportUrl?: string }>(
        `/meetings/${uploadState.meetingId}/process`,
        { mode },
      );
      setCompletedMode(mode);
      setUploadState(prev => ({ ...prev, exportUrl: (mode === 'minutes' ? result.minutesExportUrl : result.actionItemsExportUrl) ?? null }));
    } catch (error) {
      setUploadState(prev => ({ ...prev, error: (error as { message?: string })?.message || 'Processing failed' }));
    } finally {
      setProcessing(false);
      setProcessingMode(null);
    }
  };

  const handleUpload = async () => {
    if (!uploadState.file) return;
    try {
      setDuplicateMeeting(null);
      setLimitReached(false);
      setCompletedMode(null);
      setUploadState((prev) => ({ ...prev, uploading: true, error: null, exportUrl: null, meetingId: null }));
      const result = await retryWithBackoff(() =>
        meetingService.uploadMeetingFile(uploadState.file!, meetingTitle || uploadState.file!.name,
          `Meeting uploaded on ${new Date().toLocaleDateString()}`, undefined,
          (progress) => setUploadState((prev) => ({ ...prev, progress })),
          getSummaryMode()),
        { maxAttempts: 3 }
      );
      setUploadState((prev) => ({ ...prev, uploading: false, progress: 100, meetingId: result.data.id }));
      await queryClient.invalidateQueries({ queryKey: ['meetings'] });
    } catch (error) {
      if ((error as UploadDuplicateError)?.code === 'MEETING_DUPLICATE') {
        setUploadState((prev) => ({ ...prev, uploading: false, error: null }));
        setDuplicateMeeting((error as UploadDuplicateError).existingMeeting);
        return;
      }
      if ((error as { code?: string })?.code === 'MEETING_LIMIT_REACHED') {
        setUploadState((prev) => ({ ...prev, uploading: false, error: null }));
        setLimitReached(true);
        return;
      }
      const errorMessage = isNetworkError(error)
        ? `Upload failed — ${describeNetworkError(error)}`
        : (error instanceof Error ? error.message : 'Failed to upload file.');
      setUploadState((prev) => ({ ...prev, uploading: false, error: errorMessage }));
    }
  };

  const clearFile = () => {
    if (uploadState.uploading) { setShowCancelDialog(true); return; }
    setUploadState({ file: null, uploading: false, progress: 0, error: null, exportUrl: null, meetingId: null });
    setDuplicateMeeting(null);
    setLimitReached(false);
    setCompletedMode(null);
    setMeetingTitle('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return `${Math.round((bytes / Math.pow(k, i)) * 100) / 100} ${sizes[i]}`;
  };

  const formats = ['MP4', 'MP3', 'M4A', 'WAV', 'TXT', 'PDF', 'MOV', 'AVI'];

  return (
    <div className="h-full flex flex-col min-h-0 bg-background">
      <div className="max-w-5xl mx-auto w-full p-7 pb-0 flex flex-col min-h-0">
        <ConfirmDialog isOpen={showCancelDialog}
          onOpenChange={(open) => setShowCancelDialog(open)}
          title="Cancel Upload?"
          description="Upload is in progress. Are you sure you want to cancel? All progress will be lost."
          confirmText="Yes, Cancel" cancelText="Continue Upload" variant="default"
          onConfirm={clearFile} onCancel={() => setShowCancelDialog(false)} />

        <div className="mb-4">
          <h1 className="text-xl font-bold text-foreground tracking-tight">Upload Meeting</h1>
          <p className="text-sm font-normal text-muted-foreground mt-1">Drop a recording or paste a call link to start extracting insights.</p>
        </div>

        <div className="flex flex-col lg:flex-row gap-6 flex-1 min-h-0">
          <div className="lg:w-3/5 space-y-4">
            <div className="rounded-lg border border-border p-5">
              <label htmlFor="upload-meeting-title" className="block text-[11px] font-bold text-foreground uppercase tracking-widest mb-2">Meeting title</label>
              <Input
                id="upload-meeting-title"
                placeholder="e.g. Q3 Planning Session, Engineering Standup"
                value={meetingTitle}
                onChange={(e) => setMeetingTitle(e.target.value)}
                disabled={uploadState.uploading}
              />
            </div>

            <div
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={(e) => { e.preventDefault(); setDrag(false); const f = e.dataTransfer.files[0]; if (f) handleFile(f); }}
              onClick={() => fileInputRef.current?.click()}
              className={`rounded-2xl border-2 border-dashed p-12 text-center cursor-pointer transition-all ${drag ? 'border-primary bg-accent/5' : 'border-border hover:border-primary/50 hover:bg-muted'}`}
            >
              <input ref={fileInputRef} type="file" className="hidden" accept={acceptedExtensions} onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }} disabled={uploadState.uploading} />

              {!uploadState.file ? (
                <>
                  <div className="w-14 h-14 rounded-xl flex items-center justify-center mx-auto mb-4" style={{ background: AMBER_TINT }}>
                    <UploadIcon size={22} className="text-primary" />
                  </div>
                  <div className="text-base font-bold text-foreground mb-1">Drop your recording here</div>
                  <p className="text-sm font-normal text-muted-foreground mb-5 max-w-xs mx-auto leading-relaxed">
                    Drag and drop your file here, or click to select from your computer.
                  </p>
                  <div className="flex items-center justify-center gap-2 flex-wrap mb-6">
                    {formats.map((f) => (
                      <span key={f} className="px-3 py-1 rounded-lg text-[11px] font-semibold border border-border bg-muted text-muted-foreground">{f}</span>
                    ))}
                  </div>
                  <button onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-6 py-3 text-sm rounded-full font-bold text-white transition-all duration-150 hover:opacity-90 hover:scale-[1.015] active:scale-[0.985] cursor-pointer select-none"
                    style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>
                    Select file
                  </button>
                </>
              ) : (
                <div className="space-y-4">
                  <div className="w-14 h-14 rounded-xl flex items-center justify-center mx-auto mb-2" style={{ background: AMBER_TINT }}>
                    {getFileCategory(uploadState.file) === 'audio' ? <Mic size={22} className="text-primary" /> :
                     getFileCategory(uploadState.file) === 'video' ? <Video size={22} className="text-primary" /> :
                     <FileText size={22} className="text-primary" />}
                  </div>
                  <div className="text-base font-bold text-foreground">{uploadState.file.name}</div>
                  <div className="text-sm text-muted-foreground">{formatFileSize(uploadState.file.size)} &bull; {getFileCategory(uploadState.file)} file</div>
                  {!uploadState.uploading && (
                    <button onClick={(e) => { e.stopPropagation(); clearFile(); }}
                      className="inline-flex items-center gap-2 px-4 py-2 text-xs rounded-full font-semibold border border-border bg-card transition-all duration-150 hover:border-primary/50 cursor-pointer select-none"
                      style={{ color: 'var(--primary)' }}>
                      Change file
                    </button>
                  )}
                </div>
              )}
            </div>

            {uploadState.uploading && (
              <div className="rounded-lg border border-border p-5">
                <div className="flex items-center justify-between mb-2 text-sm">
                  <span className="text-foreground font-semibold">{getFileCategory(uploadState.file!) === 'text' ? 'Uploading...' : 'Uploading and transcribing...'}</span>
                  <span className="text-muted-foreground">{Math.round(uploadState.progress)}%</span>
                </div>
                <Progress value={uploadState.progress} />
              </div>
            )}

            {uploadState.error && (
              <div className="rounded-lg border border-destructive/20 p-5">
                <p className="text-sm font-semibold text-destructive">{uploadState.error}</p>
              </div>
            )}

            {duplicateMeeting && (
              <div className="rounded-lg border border-amber-200 p-5">
                <p className="text-sm font-semibold text-foreground">This meeting already exists.</p>
                <p className="text-sm text-muted-foreground mt-1">Existing meeting: {duplicateMeeting.title}</p>
                <button onClick={() => navigate(`/dashboard/meetings/${duplicateMeeting.id}`)}
                  className="mt-3 inline-flex items-center gap-2 px-4 py-2 text-xs rounded-full font-semibold border border-border bg-card transition-all duration-150 hover:border-primary/50 cursor-pointer select-none"
                  style={{ color: 'var(--primary)' }}>Open existing meeting</button>
              </div>
            )}

            {limitReached && (
              <div className="rounded-lg border border-primary/30 p-5">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: 'var(--muted)' }}>
                    <Zap size={18} className="text-primary" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-bold text-foreground">You&apos;ve reached your free meeting limit</p>
                    <p className="text-sm text-muted-foreground mt-1">
                      You&apos;ve used all {subscription?.monthlyLimit ?? 5} free meetings this month. Upgrade to Team for
                      unlimited meetings, team collaboration, and calendar sync.
                    </p>
                    <div className="flex flex-wrap gap-2 mt-4">
                      <button onClick={() => navigate('/dashboard/upgrade')}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs rounded-full font-bold text-white transition-all duration-150 hover:opacity-90 cursor-pointer select-none"
                        style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>
                        <Zap size={13} /> Upgrade to Team
                      </button>
                      <button onClick={() => setLimitReached(false)}
                        className="inline-flex items-center gap-2 px-4 py-2 text-xs rounded-full font-semibold border border-border bg-card transition-all duration-150 hover:border-primary/50 cursor-pointer select-none"
                        style={{ color: 'var(--primary)' }}>
                        Not now
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {processing && (
              <div className="rounded-lg border border-border p-5">
                <div className="flex items-center justify-center gap-3 text-sm">
                  <Loader2 size={16} className="animate-spin text-primary" />
                  <span className="text-foreground font-semibold">
                    {processingMode === 'tasks' ? 'Extracting tasks...' : processingMode === 'minutes' ? 'Generating minutes...' : 'Processing meeting...'}
                  </span>
                </div>
              </div>
            )}

            {uploadState.meetingId && !processing && !uploadState.exportUrl && (
              <div className="rounded-2xl border border-border p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'var(--success-muted)' }}>
                    <CheckCircle2 size={22} className="text-success" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-base font-bold text-foreground">Meeting uploaded successfully</h3>
                    <p className="text-sm text-muted-foreground mt-1">What would you like to do with this meeting?</p>
                    <div className="flex flex-wrap gap-3 mt-5">
                      <button onClick={() => processMeeting('tasks')}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-xs rounded-full font-bold text-white transition-all duration-150 hover:opacity-90 cursor-pointer select-none"
                        style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>
                        <FileDown size={13} /> Extract Tasks
                      </button>
                      <button onClick={() => processMeeting('minutes')}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-xs rounded-full font-semibold border border-border bg-card transition-all duration-150 hover:border-primary/50 cursor-pointer select-none"
                        style={{ color: 'var(--primary)' }}>
                        <BookOpen size={13} /> Generate Minutes
                      </button>
                      <button onClick={() => processMeeting('both')}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-xs rounded-full font-semibold border border-border bg-card transition-all duration-150 hover:border-primary/50 cursor-pointer select-none"
                        style={{ color: 'var(--muted-foreground)' }}
                        onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = 'var(--primary)'; }}
                        onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = 'var(--muted-foreground)'; }}>
                        Do Both
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {uploadState.exportUrl && uploadState.meetingId && !processing && (
              <div className="rounded-2xl border border-border p-6">
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: 'var(--success-muted)' }}>
                    <CheckCircle2 size={22} className="text-success" />
                  </div>
                  <div className="flex-1">
                    <h3 className="text-base font-bold text-foreground">Done!</h3>
                    <p className="text-sm text-muted-foreground mt-1">
                      {completedMode === 'tasks' ? 'Tasks extracted successfully.' :
                       completedMode === 'minutes' ? 'Minutes generated successfully.' :
                       'Tasks extracted and minutes generated successfully.'}
                    </p>
                    <div className="flex flex-wrap gap-3 mt-5">
                      <button onClick={() => navigate(`/dashboard/meetings/${uploadState.meetingId}`)}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-xs rounded-full font-bold text-white transition-all duration-150 hover:opacity-90 cursor-pointer select-none"
                        style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>
                        Open meeting
                      </button>
                      <button onClick={() => navigate('/dashboard/minutes')}
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-xs rounded-full font-semibold border border-border bg-card transition-all duration-150 hover:border-primary/50 cursor-pointer select-none"
                        style={{ color: 'var(--primary)' }}>
                        View minutes
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {uploadState.file && !uploadState.uploading && !uploadState.exportUrl && !uploadState.meetingId && !limitReached && (
              <div className="flex justify-center pt-2">
                <button onClick={handleUpload}
                  className="inline-flex items-center gap-2 px-8 py-3 text-sm rounded-full font-bold text-white transition-all duration-150 hover:opacity-90 hover:scale-[1.015] active:scale-[0.985] cursor-pointer select-none"
                  style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>
                  <ArrowRight size={15} /> Upload &amp; process
                </button>
              </div>
            )}
          </div>

          <div className="lg:w-2/5 space-y-4 overflow-y-auto min-h-0 pl-1">
            <div className="rounded-lg border border-border p-5">
              <div className="text-sm font-bold text-foreground mb-5">What happens next</div>
              <div className="space-y-5">
                {[
                  { n: '1', title: 'Upload or connect', desc: 'Drop a recording, transcript, or paste a Zoom / Meet link.' },
                  { n: '2', title: 'AI extracts the signal', desc: 'Summaries, decisions, tasks, and priorities appear automatically.' },
                  { n: '3', title: 'Momentum keeps moving', desc: 'Calendar sync and ownership keep the whole team aligned.' },
                ].map((step) => (
                  <div key={step.n} className="flex gap-4">
                    <div className="w-7 h-7 rounded-lg flex items-center justify-center text-xs font-bold text-white flex-shrink-0"
                      style={{ background: `linear-gradient(135deg, ${GRAD}, ${GRAD2})` }}>
                      {step.n}
                    </div>
                    <div>
                      <div className="text-sm font-semibold text-foreground">{step.title}</div>
                      <div className="text-xs text-muted-foreground mt-0.5 leading-snug">{step.desc}</div>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-lg border border-border p-5">
              <div className="text-sm font-bold text-foreground mb-4">Supported formats</div>
              <div className="flex flex-wrap gap-2">
                {formats.map((f) => (
                  <span key={f} className="px-2.5 py-1 rounded-lg text-[11px] font-semibold border border-border text-primary" style={{ background: AMBER_TINT }}>{f}</span>
                ))}
              </div>
              <p className="mt-3 text-xs text-muted-foreground">Max 25 MB. Uploads are processed securely.</p>
            </div>

            <div className="rounded-lg border border-border p-5">
              <div className="text-sm font-bold text-foreground mb-4">Meeting credits</div>
              {!subscription ? (
                <div className="flex items-center justify-center py-4">
                  <div className="h-5 w-5 animate-spin rounded-full border-2 border-primary border-t-transparent" />
                </div>
              ) : subscription.isSubscribed ? (
                <>
                  <div className="rounded-lg p-4 text-center" style={{ background: `${GRAD}10` }}>
                    <p className="text-2xl font-bold text-foreground">Unlimited</p>
                    <p className="mt-1 text-sm text-primary">You&apos;re on the {subscription.tier} plan</p>
                  </div>
                  <p className="mt-3 text-xs text-muted-foreground text-center">No meeting limits — upload as many as you need.</p>
                </>
              ) : (
                <>
                  <div className="rounded-lg p-4 text-center" style={{ background: 'var(--muted)' }}>
                    <p className="text-xs text-muted-foreground uppercase tracking-wider">Free tier — {subscription.monthlyLimit} meetings/month</p>
                    <p className="mt-3 text-4xl font-bold tracking-tight text-foreground">{subscription.meetingsRemaining}</p>
                    <p className="mt-1 text-sm text-muted-foreground">remaining this month</p>
                  </div>
                  <div className="flex h-2 overflow-hidden rounded-lg bg-muted mt-4">
                    <div className="rounded-full transition-all duration-500"
                      style={{ width: `${Math.max(0, Math.min(100, (subscription.meetingCountThisMonth / subscription.monthlyLimit) * 100))}%`, background: `linear-gradient(90deg, ${GRAD}, ${GRAD2})` }} />
                  </div>
                  <p className="text-xs text-muted-foreground mt-1">{subscription.meetingCountThisMonth} of {subscription.monthlyLimit} used</p>
                  <button onClick={() => navigate('/dashboard/upgrade')}
                    className="mt-3 w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-xs rounded-full font-semibold border border-border bg-card transition-all duration-150 hover:border-primary/50 cursor-pointer select-none"
                    style={{ color: 'var(--primary)' }}>
                    Upgrade to Team
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Upload;
