import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { useAppSelector } from '@/store/hooks';
import { selectIsManagerOrLead } from '@/store/selectors/authSelectors';
import { useMeetings, useDeleteMeeting } from '@/hooks';
import { formatDate } from '@/utils';
import { Search, Download, Share2 } from 'lucide-react';
import { Select } from '@/components/ui/Select';

const Meetings: React.FC = () => {
  const isManagerOrLead = useAppSelector(selectIsManagerOrLead);
  const userId = useAppSelector((state) => state.auth.user?.id);
  const deleteMeeting = useDeleteMeeting();

  const [searchQuery, setSearchQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [showTeamMeetings, setShowTeamMeetings] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [deletingMeetingId, setDeletingMeetingId] = useState<string | null>(null);

  const { data: meetingsResponse, isLoading } = useMeetings({
    page: currentPage,
    limit: 10,
    status: filterStatus === 'all' ? undefined : filterStatus,
  });

  const meetings = meetingsResponse?.data || [];
  const totalPages = meetingsResponse?.pagination?.totalPages || 1;
  const myMeetings = userId ? meetings.filter((m) => m.userId === userId) : [];
  const displayedMeetings = showTeamMeetings ? meetings : myMeetings.length > 0 ? myMeetings : meetings;

  const filteredMeetings = displayedMeetings.filter((meeting) =>
    meeting.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleDeleteMeeting = async (meetingId: string, meetingTitle: string) => {
    const confirmed = window.confirm(`Delete "${meetingTitle}"? This action cannot be undone.`);
    if (!confirmed) return;

    try {
      setDeletingMeetingId(meetingId);
      await deleteMeeting.mutateAsync(meetingId);
    } finally {
      setDeletingMeetingId(null);
    }
  };

  const statusOptions = [
    { value: 'all', label: 'All meetings' },
    { value: 'completed', label: 'Completed' },
    { value: 'processing', label: 'Processing' },
    { value: 'pending', label: 'Pending' },
    { value: 'failed', label: 'Failed' },
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-background">
      <div className="max-w-5xl mx-auto p-4 sm:p-6 lg:p-8">
        <div className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="font-medium text-lg">Meetings</h1>
              <p className="mt-2 text-sm text-muted-foreground">
                View and manage all your meeting recordings and transcripts.
              </p>
            </div>
            <Link to="/dashboard/upload">
              <Button>Upload meeting</Button>
            </Link>
          </div>

          <Card className="p-6">
            <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-3">
              <div className="relative">
                <label htmlFor="meetings-search" className="sr-only">Search meetings</label>
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={16} aria-hidden="true" />
                <Input
                  id="meetings-search"
                  type="text"
                  placeholder="Search meetings…"
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  className="pl-10"
                />
              </div>

              <div>
                <label htmlFor="meetings-status" className="block text-sm font-medium text-foreground mb-2">Status</label>
                <Select
                  id="meetings-status"
                  options={statusOptions}
                  value={filterStatus}
                  onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
                  placeholder="All meetings"
                />
              </div>

              {isManagerOrLead && (
                <div>
                  <label className="block text-sm font-medium text-foreground mb-2">View</label>
                  <div className="flex gap-2">
                    <Button
                      variant={!showTeamMeetings ? 'primary' : 'outline'}
                      size="sm"
                      onClick={() => { setShowTeamMeetings(false); setCurrentPage(1); }}
                      className="flex-1"
                    >
                      My meetings
                    </Button>
                    <Button
                      variant={showTeamMeetings ? 'primary' : 'outline'}
                      size="sm"
                      onClick={() => { setShowTeamMeetings(true); setCurrentPage(1); }}
                      className="flex-1"
                    >
                      Team meetings
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {isLoading ? (
            <div className="flex items-center justify-center h-64">
              <LoadingSpinner size="lg" />
            </div>
          ) : filteredMeetings.length === 0 ? (
            <Card className="p-12 text-center">
              <p className="text-sm text-muted-foreground mb-4">
                {searchQuery ? 'Try adjusting your search' : 'Upload your first meeting to get started.'}
              </p>
              {!searchQuery && (
                <Link to="/dashboard/upload">
                  <Button>Upload meeting</Button>
                </Link>
              )}
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredMeetings.map((meeting) => (
                <Card key={meeting.id} className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-3 mb-3 flex-wrap">
                        <Link to={`/dashboard/meetings/${meeting.id}`}>
                          <h3 className="font-medium text-foreground text-lg truncate hover:underline">
                            {meeting.title}
                          </h3>
                        </Link>
                        <span className={`text-xs font-medium border rounded-full px-2 py-0.5 ${
                          meeting.status === 'completed' ? 'bg-success/10 text-success' :
                          meeting.status === 'processing' ? 'bg-warning/10 text-warning' :
                          'bg-muted text-muted-foreground'
                        }`}>
                          {meeting.status || 'pending'}
                        </span>
                      </div>

                      <div className="grid gap-2 md:grid-cols-3 text-sm text-muted-foreground mb-4">
                        <div className="flex items-center gap-2">
                          {formatDate(meeting.createdAt)}
                        </div>
                        {meeting.duration && (
                          <div className="flex items-center gap-2">
                            {Math.round(meeting.duration / 60)} minutes
                          </div>
                        )}
                        {meeting.participants && meeting.participants.length > 0 && (
                          <div className="flex items-center gap-2">
                            {meeting.participants.length} participants
                          </div>
                        )}
                      </div>

                      {meeting.description && (
                        <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                          {meeting.description}
                        </p>
                      )}

                      <div className="flex flex-wrap gap-3">
                        <Link to={`/dashboard/meetings/${meeting.id}`}>
                          <Button size="sm" variant="primary">
                            View details
                          </Button>
                        </Link>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleDeleteMeeting(meeting.id, meeting.title)}
                          disabled={deletingMeetingId === meeting.id}
                        >
                          {deletingMeetingId === meeting.id ? 'Deleting…' : 'Delete'}
                        </Button>
                        {meeting.status === 'completed' && (
                          <>
                            <Button size="sm" variant="ghost">
                              <Download size={14} className="mr-2" />
                              Export
                            </Button>
                            <Button size="sm" variant="ghost">
                              <Share2 size={14} className="mr-2" />
                              Share
                            </Button>
                          </>
                        )}
                      </div>
                    </div>

                    {meeting.status === 'processing' && (
                      <div className="ml-4 flex-shrink-0">
                        <LoadingSpinner size="sm" />
                      </div>
                    )}
                  </div>
                </Card>
              ))}
            </div>
          )}

          {!isLoading && totalPages > 1 && (
            <div className="flex justify-center gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                disabled={currentPage === 1}
              >
                Previous
              </Button>
              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((page) => (
                  <Button
                    key={page}
                    variant={currentPage === page ? 'primary' : 'outline'}
                    size="sm"
                    onClick={() => setCurrentPage(page)}
                    className="min-w-[40px]"
                  >
                    {page}
                  </Button>
                ))}
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                disabled={currentPage === totalPages}
              >
                Next
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Meetings;
