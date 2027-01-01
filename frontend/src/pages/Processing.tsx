import React, { useCallback, useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Progress } from '@/components/ui/Progress';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { meetingService } from '@/services';
import { Meeting } from '@/types';
import { Activity, CheckCircle2, Clock3, FileText } from 'lucide-react';

const Processing: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [meeting, setMeeting] = useState<Meeting | null>(null);
  const [progress, setProgress] = useState(0);
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    { id: 1, name: 'Uploading', description: 'Uploading meeting file to cloud storage' },
    { id: 2, name: 'Transcribing', description: 'Converting audio to text with AI' },
    { id: 3, name: 'Speaker Detection', description: 'Identifying and attributing speakers' },
    { id: 4, name: 'Summarizing', description: 'Extracting key points and decisions' },
    { id: 5, name: 'Tasks', description: 'Detecting tasks and assignments' },
    { id: 6, name: 'Finalizing', description: 'Preparing your meeting summary' },
  ];

  const activeStep = currentStep < steps.length ? steps[currentStep] : null;
  const completionPercent = Math.round(progress);

  const checkMeetingStatus = useCallback(async () => {
    if (!id) return;

    try {
      const meetingData = await meetingService.getMeetingById(id);
      setMeeting(meetingData);

      if (meetingData.status === 'completed') {
        setProgress(100);
        setCurrentStep(6);
        setTimeout(() => {
          navigate(`/dashboard/meetings/${id}`);
        }, 2000);
      }
    } catch (error) {
      console.error('Failed to check meeting status:', error);
    }
  }, [id, navigate]);

  useEffect(() => {
    if (id) {
      checkMeetingStatus();
      const interval = setInterval(checkMeetingStatus, 3000);
      return () => clearInterval(interval);
    }
  }, [id, checkMeetingStatus]);

  useEffect(() => {
    const progressInterval = setInterval(() => {
      setProgress((prev) => {
        if (prev >= 100) {
          clearInterval(progressInterval);
          return 100;
        }
        return prev + Math.random() * 5;
      });
    }, 500);

    return () => clearInterval(progressInterval);
  }, []);

  useEffect(() => {
    const step = Math.min(Math.floor(progress / 16.67), 5);
    setCurrentStep(step);
  }, [progress]);

  return (
    <div className="mx-auto max-w-6xl space-y-8 px-4 py-6 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-3xl text-center">
        <h1 className="font-medium text-lg">Processing your meeting</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {meeting?.title || 'Your meeting is being analyzed'}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1.55fr)_minmax(320px,0.95fr)]">
        <Card className="p-6">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-2">
              <Activity size={16} className="text-muted-foreground" />
              <span className="text-sm font-medium text-foreground">
                {activeStep ? activeStep.name : 'Finalizing'}
              </span>
            </div>
          </div>
          <div className="space-y-3 mb-6">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium text-foreground">Progress</span>
              <span className="font-medium text-muted-foreground">{completionPercent}%</span>
            </div>
            <Progress value={progress} />
          </div>

          <div className="space-y-3">
            {steps.map((step, index) => {
              const isComplete = index < currentStep;
              const isActive = index === currentStep && currentStep < steps.length;

              return (
                <div
                  key={step.id}
                  className="flex items-start gap-3 p-3 rounded-lg transition-colors hover:bg-muted"
                >
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg">
                    {isComplete ? (
                      <CheckCircle2 size={16} className="text-muted-foreground" />
                    ) : isActive ? (
                      <LoadingSpinner size="sm" />
                    ) : (
                      <span className="text-sm font-medium text-muted-foreground">{step.id}</span>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="font-medium text-sm text-foreground">{step.name}</h3>
                    <p className="text-xs text-muted-foreground">{step.description}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="p-6">
          <h2 className="font-medium text-base mb-6">Processing pipeline</h2>
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <h3 className="font-medium text-sm text-foreground">
                {activeStep ? activeStep.name : 'Finalizing'}
              </h3>
              <p className="text-xs text-muted-foreground mt-2">
                The system is moving through the transcript, turning raw conversation into a structured meeting summary.
              </p>
            </div>
            <div className="text-right">
              <div className="text-sm font-medium text-foreground">{completionPercent}%</div>
              <div className="text-xs text-muted-foreground">
                {currentStep < steps.length ? `${steps.length - currentStep} steps left` : 'Ready'}
              </div>
            </div>
          </div>

          <div className="grid gap-3 sm:grid-cols-3">
            <div className="p-4 rounded-lg bg-muted">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground">
                  <FileText size={18} />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase">Input</div>
                  <div className="text-xs font-medium text-foreground">Transcript locked</div>
                </div>
              </div>
            </div>
            <div className="p-4 rounded-lg bg-muted">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground">
                  <Clock3 size={18} />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase">Status</div>
                  <div className="text-xs font-medium text-foreground">{meeting?.status || 'processing'}</div>
                </div>
              </div>
            </div>
            <div className="p-4 rounded-lg bg-muted">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground">
                  <Activity size={18} />
                </div>
                <div>
                  <div className="text-xs text-muted-foreground uppercase">Next</div>
                  <div className="text-xs font-medium text-foreground">Summary delivery</div>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-6 p-4 rounded-lg bg-muted">
            <h4 className="text-xs font-medium text-foreground uppercase mb-3">What's happening?</h4>
            <div className="space-y-3 text-sm text-muted-foreground">
              <div className="flex items-start gap-3">
                <p className="flex-1">Whisper is converting the meeting audio into a clean transcript with speaker timing preserved.</p>
              </div>
              <div className="flex items-start gap-3">
                <p className="flex-1">Speaker turns, decisions, and follow-ups are being grouped into structured notes.</p>
              </div>
              <div className="flex items-start gap-3">
                <p className="flex-1">Tasks are being ranked so the most important ones are surfaced first.</p>
              </div>
            </div>
          </div>
        </Card>
      </div>

      <div className="flex flex-col sm:flex-row justify-center gap-4 mt-8">
        <Button variant="outline" onClick={() => navigate('/dashboard')}>
          Back to dashboard
        </Button>
        <Button onClick={() => navigate('/dashboard/meetings')}>
          View all meetings
        </Button>
      </div>
    </div>
  );
};

export default Processing;
