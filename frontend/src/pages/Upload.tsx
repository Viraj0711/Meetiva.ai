import React, { useState, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { Check, Calendar, FileText } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { meetingService } from '@/services';
import { useSubscription } from '@/hooks/useAuth';
import { FileUpload, type FileUploadItem } from '@/components/motion/file-upload';
import { toast } from 'sonner';

type ProcessMode = 'tasks' | 'minutes' | 'both';

const UploadPage: React.FC = () => {
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { data: subscription } = useSubscription();
  const [mode, setMode] = useState<ProcessMode>('both');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [uploadedFile, setUploadedFile] = useState<FileUploadItem | null>(null);
  const fileRef = useRef<FileUploadItem | null>(null);

  const isFree = subscription?.tier === 'free';
  const meetingCount = subscription?.meetingCountThisMonth || 0;
  const meetingLimit = subscription?.monthlyLimit || 5;
  const atLimit = isFree && meetingCount >= meetingLimit;

  const handleUpload = async () => {
    const file = fileRef.current?.file;
    if (!file) return;
    if (atLimit) {
      navigate('/dashboard/upgrade');
      return;
    }

    setUploading(true);
    setProgress(0);
    try {
      const summaryLength = mode === 'tasks' ? 'brief' : mode === 'minutes' ? 'detailed' : 'standard';
      const result = await meetingService.uploadMeetingFile(
        file,
        file.name.replace(/\.[^/.]+$/, ''),
        undefined,
        undefined,
        (p) => setProgress(p),
        summaryLength,
      );
      await queryClient.invalidateQueries({ queryKey: ['meetings'] });
      toast.success('Upload complete.');
      navigate(`/dashboard/meetings/${result.data.id}`);
    } catch (err) {
      const e = err as { message?: string };
      toast.error(e?.message || 'Upload failed.');
    } finally {
      setUploading(false);
    }
  };

  const modes: { id: ProcessMode; label: string; desc: string; icon: React.ElementType }[] = [
    { id: 'tasks', label: 'Tasks only', desc: 'Extract action items and owners', icon: Check },
    { id: 'minutes', label: 'Minutes only', desc: 'Generate structured summary', icon: FileText },
    { id: 'both', label: 'Tasks + minutes', desc: 'Full extraction', icon: Calendar },
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-background">
      <div className="max-w-3xl mx-auto p-4 sm:px-6 space-y-8">
        <div>
          <h1 className="font-medium text-2xl mb-2">Upload meeting</h1>
          <p className="text-muted-foreground">Drop a recording or transcript. We'll extract what matters.</p>
        </div>

        {atLimit && (
          <Card className="border border-border p-6">
            <p className="text-sm text-foreground mb-4">
              You've used {meetingCount} of {meetingLimit} meetings this month.
            </p>
            <Button onClick={() => navigate('/dashboard/upgrade')}>
              Upgrade to continue
            </Button>
          </Card>
        )}

        <FileUpload
          accept=".mp3,.wav,.m4a,.aac,.mp4,.mpeg,.mov,.avi,.txt"
          multiple={false}
          onFilesAdded={(items) => {
            fileRef.current = items[0] || null;
            setUploadedFile(items[0] || null);
          }}
          onRemove={() => {
            fileRef.current = null;
            setUploadedFile(null);
          }}
        />

        {uploadedFile && uploading && (
          <div className="w-full bg-muted rounded-full h-2">
            <div className="bg-primary h-2 rounded-full" style={{ width: `${progress}%` }} />
          </div>
        )}

        <div>
          <label className="block text-sm font-medium text-foreground mb-3">Processing mode</label>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {modes.map((m) => (
              <button
                key={m.id}
                onClick={() => setMode(m.id)}
                className={`flex flex-col items-center gap-2 p-4 rounded-lg border text-left transition-colors ${
                  mode === m.id
                    ? 'border-primary bg-primary/10'
                    : 'border-border bg-card hover:bg-muted'
                }`}>
                <m.icon size={18} className="text-muted-foreground" />
                <span className="text-sm font-medium text-foreground">{m.label}</span>
                <span className="text-xs text-muted-foreground">{m.desc}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center gap-3 pt-4">
          <Button onClick={handleUpload} disabled={!uploadedFile || uploading} size="lg" className="w-full sm:w-auto">
            {uploading ? `Uploading… ${progress}%` : 'Upload and process'}
          </Button>
          <Button variant="ghost" onClick={() => navigate('/dashboard')} className="w-full sm:w-auto">
            Cancel
          </Button>
        </div>
      </div>
    </div>
  );
};

export default UploadPage;
