import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Toggle } from '@/components/ui/Toggle';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/Tabs';
import { integrationService } from '@/services';

interface Integration {
  id: string;
  name: string;
  description: string;
  connected: boolean;
  status?: 'active' | 'error';
}

const loadNotificationPrefs = () => {
  try {
    const saved = localStorage.getItem('meetiva_notification_prefs');
    if (saved) return JSON.parse(saved);
  } catch { /* ignore */ }
  return {
    emailSummaries: true,
    taskReminders: true,
    overdueAlerts: true,
    weeklyReports: false,
    meetingProcessed: true,
  };
};

const loadGeneralPrefs = () => {
  try {
    const saved = localStorage.getItem('meetiva_general_prefs');
    if (saved) return JSON.parse(saved);
  } catch { /* ignore */ }
  return {
    language: 'English',
    timezone: 'UTC-8 (Pacific Time)',
    dateFormat: 'MM/DD/YYYY',
    defaultPriority: 'Medium',
    summaryLength: 'Standard (3-4 paragraphs)',
  };
};

const Settings: React.FC = () => {
  const [activeTab, setActiveTab] = useState<string>('integrations');

  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [checkingCalendar, setCheckingCalendar] = useState(false);

  useEffect(() => {
    const checkStatus = async () => {
      try {
        setCheckingCalendar(true);
        const status = await integrationService.getGoogleCalendarStatus();
        setIntegrations([
          {
            id: 'google-calendar',
            name: 'Google Calendar',
            description: 'Schedule meetings and set reminders',
            connected: status.isConnected,
            status: status.isConnected ? 'active' : undefined,
          },
        ]);
      } catch {
        setIntegrations([]);
      } finally {
        setCheckingCalendar(false);
      }
    };
    checkStatus();
  }, []);

  const [notifications, setNotifications] = useState(loadNotificationPrefs);
  const [generalPrefs, setGeneralPrefs] = useState(loadGeneralPrefs);
  const [savingPrefs, setSavingPrefs] = useState(false);
  const [prefsMessage, setPrefsMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const handleToggleIntegration = async (id: string) => {
    if (id === 'google-calendar') {
      const integration = integrations.find((i) => i.id === id);
      if (integration?.connected) {
        try {
          await integrationService.disconnectGoogleCalendar();
          setIntegrations((prev) =>
            prev.map((int) => (int.id === id ? { ...int, connected: false, status: undefined } : int))
          );
        } catch { /* error silently ignored */ }
      } else {
        try {
          const { authUrl } = await integrationService.getGoogleAuthUrl('');
          window.location.href = authUrl;
        } catch { /* error silently ignored */ }
      }
    }
  };

  const handleNotificationToggle = (key: keyof typeof notifications) => {
    const updated = { ...notifications, [key]: !notifications[key] };
    setNotifications(updated);
    localStorage.setItem('meetiva_notification_prefs', JSON.stringify(updated));
  };

  const handlePrefsChange = (field: keyof typeof generalPrefs, value: string) => {
    setGeneralPrefs((prev: typeof generalPrefs) => ({ ...prev, [field]: value }));
  };

  const handleSavePreferences = () => {
    setSavingPrefs(true);
    setPrefsMessage(null);
    try {
      localStorage.setItem('meetiva_general_prefs', JSON.stringify(generalPrefs));
      setPrefsMessage({ type: 'success', text: 'Preferences saved successfully.' });
    } catch {
      setPrefsMessage({ type: 'error', text: 'Failed to save preferences.' });
    } finally {
      setSavingPrefs(false);
    }
  };

  const notificationItems = [
    { key: 'emailSummaries' as const, label: 'Meeting Summaries', desc: 'Receive email summaries after meetings are processed' },
    { key: 'taskReminders' as const, label: 'Task Reminders', desc: 'Get reminded about upcoming task deadlines' },
    { key: 'overdueAlerts' as const, label: 'Overdue Alerts', desc: 'Notifications when tasks become overdue' },
    { key: 'weeklyReports' as const, label: 'Weekly Reports', desc: 'Receive a weekly summary of your meetings and tasks' },
    { key: 'meetingProcessed' as const, label: 'Processing Complete', desc: 'Notify when meeting processing is finished' },
  ];

  const languageOptions = [
    { value: 'English', label: 'English' },
    { value: 'Spanish', label: 'Spanish' },
    { value: 'French', label: 'French' },
    { value: 'German', label: 'German' },
    { value: 'Chinese', label: 'Chinese' },
    { value: 'Japanese', label: 'Japanese' },
  ];

  const timezoneOptions = [
    { value: 'UTC-8 (Pacific Time)', label: 'UTC-8 (Pacific Time)' },
    { value: 'UTC-5 (Eastern Time)', label: 'UTC-5 (Eastern Time)' },
    { value: 'UTC+0 (London)', label: 'UTC+0 (London)' },
    { value: 'UTC+1 (Paris)', label: 'UTC+1 (Paris)' },
    { value: 'UTC+8 (Singapore)', label: 'UTC+8 (Singapore)' },
  ];

  const dateFormatOptions = [
    { value: 'MM/DD/YYYY', label: 'MM/DD/YYYY' },
    { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY' },
    { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD' },
  ];

  const summaryLengthOptions = [
    { value: 'Brief (1-2 paragraphs)', label: 'Brief (1-2 paragraphs)' },
    { value: 'Standard (3-4 paragraphs)', label: 'Standard (3-4 paragraphs)' },
    { value: 'Detailed (5+ paragraphs)', label: 'Detailed (5+ paragraphs)' },
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-background">
      <div className="max-w-3xl mx-auto p-4 sm:p-6 lg:p-8">
        <div className="space-y-8">
          <div>
            <h1 className="font-medium text-lg">Settings</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              Manage your account, integrations, and preferences.
            </p>
          </div>

          <Tabs defaultValue={activeTab} onValueChange={setActiveTab} className="border-b border-border">
            <TabsList>
              {(['integrations', 'notifications', 'preferences'] as const).map((tab) => (
                <TabsTrigger key={tab} value={tab}>
                  {tab}
                </TabsTrigger>
              ))}
            </TabsList>
          </Tabs>

          {activeTab === 'integrations' && (
            <div className="space-y-6">
              <Card className="p-6">
                <CardHeader>
                  <div className="flex items-start gap-3">
                    <div className="flex-shrink-0">
                      <svg className="w-5 h-5 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                      </svg>
                    </div>
                    <div>
                      <CardTitle>Connect your tools</CardTitle>
                      <CardDescription>
                        Integrate Meetiva with Google Calendar to streamline your scheduling workflow.
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <h2 className="font-medium text-sm mb-4">Calendar</h2>

                  {checkingCalendar && (
                    <div className="flex flex-col items-center gap-3 py-8 text-center">
                      <div className="h-8 w-8 animate-spin rounded-full border-2 border-border border-t-primary" />
                      <p className="text-sm text-muted-foreground">Checking integration status…</p>
                    </div>
                  )}

                  {!checkingCalendar && integrations.length === 0 && (
                    <div className="flex flex-col items-center gap-4 py-8 text-center border border-border rounded-lg">
                      <svg className="h-8 w-8 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1" />
                      </svg>
                      <h3 className="font-medium text-foreground">No integrations connected</h3>
                      <p className="text-sm text-muted-foreground max-w-sm mx-auto">
                        Connect Google Calendar to sync your meetings, set reminders, and manage your schedule directly from Meetiva.
                      </p>
                      <Button onClick={() => handleToggleIntegration('google-calendar')}>
                        Connect Google Calendar
                      </Button>
                    </div>
                  )}

                  {!checkingCalendar && integrations.length > 0 && (
                    <div className="grid gap-4 md:grid-cols-2">
                      {integrations
                        .filter((i) => ['google-calendar'].includes(i.id))
                        .map((integration) => (
                          <Card key={integration.id} className="p-6">
                            <div className="flex items-start justify-between">
                              <div className="flex items-start flex-1">
                                <div className="flex items-center gap-2 mb-2">
                                  <h3 className="font-medium text-foreground">{integration.name}</h3>
                                  {integration.connected && (
                                    <span className="text-xs font-medium border rounded-full px-2 py-0.5 bg-success/10 text-success">
                                      Connected
                                    </span>
                                  )}
                                </div>
                                <p className="text-sm text-muted-foreground">{integration.description}</p>
                              </div>
                            </div>
                            <div className="mt-4">
                              <Button
                                variant={integration.connected ? 'outline' : 'primary'}
                                size="sm"
                                onClick={() => handleToggleIntegration(integration.id)}
                                className="w-full"
                              >
                                {integration.connected ? 'Disconnect' : 'Connect'}
                              </Button>
                            </div>
                          </Card>
                        ))}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === 'notifications' && (
            <div className="space-y-6">
              <Card className="p-6">
                <CardHeader>
                  <CardTitle>Email notifications</CardTitle>
                  <CardDescription>Preferences are saved automatically to your browser.</CardDescription>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-4">
                    {notificationItems.map(({ key, label, desc }, idx) => (
                      <div key={key} className={`flex items-center justify-between py-4 ${idx < notificationItems.length - 1 ? 'border-b border-border' : ''}`}>
                        <div>
                          <p className="font-medium text-foreground">{label}</p>
                          <p className="text-sm text-muted-foreground">{desc}</p>
                        </div>
                        <Toggle
                          id={`notif-${key}`}
                          label={label}
                          description={desc}
                          checked={notifications[key]}
                          onChange={() => handleNotificationToggle(key)}
                        />
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {activeTab === 'preferences' && (
            <div className="space-y-6">
              {prefsMessage && (
                <div
                  className={`rounded-lg border px-4 py-3 text-sm ${
                    prefsMessage.type === 'success'
                      ? 'border-success/30 bg-success/10 text-success'
                      : 'border-destructive/30 bg-destructive/10 text-destructive'
                  }`}
                >
                  {prefsMessage.text}
                </div>
              )}

              <Card className="p-6">
                <CardHeader>
                  <CardTitle>General preferences</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-4">
                    <Select
                      label="Default meeting language"
                      options={languageOptions}
                      value={generalPrefs.language}
                      onChange={(e) => handlePrefsChange('language', e.target.value)}
                    />

                    <Select
                      label="Time zone"
                      options={timezoneOptions}
                      value={generalPrefs.timezone}
                      onChange={(e) => handlePrefsChange('timezone', e.target.value)}
                    />

                    <Select
                      label="Date format"
                      options={dateFormatOptions}
                      value={generalPrefs.dateFormat}
                      onChange={(e) => handlePrefsChange('dateFormat', e.target.value)}
                    />
                  </div>
                  <div className="flex justify-end mt-6">
                    <Button onClick={handleSavePreferences} disabled={savingPrefs}>
                      {savingPrefs ? 'Saving…' : 'Save preferences'}
                    </Button>
                  </div>
                </CardContent>
              </Card>

              <Card className="p-6">
                <CardHeader>
                  <CardTitle>AI processing</CardTitle>
                </CardHeader>
                <CardContent className="pt-0">
                  <div className="space-y-4">
                    <Select
                      label="Summary length"
                      options={summaryLengthOptions}
                      value={generalPrefs.summaryLength}
                      onChange={(e) => handlePrefsChange('summaryLength', e.target.value)}
                    />
                  </div>
                  <div className="flex justify-end mt-6">
                    <Button onClick={handleSavePreferences} disabled={savingPrefs}>
                      {savingPrefs ? 'Saving…' : 'Save preferences'}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;
