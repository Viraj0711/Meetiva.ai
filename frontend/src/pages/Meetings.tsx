import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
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

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'success';
      case 'processing': return 'secondary';
      case 'failed': return 'destructive';
      default: return 'default';
    }
  };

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
    { value: 'all', label: 'All Meetings' },
    { value: 'completed', label: 'Completed' },
    { value: 'processing', label: 'Processing' },
    { value: 'pending', label: 'Pending' },
    { value: 'failed', label: 'Failed' },
  ];

  return (
    <div className="flex-1 overflow-y-auto bg-background">
      <div className="max-w-5xl mx-auto p-6 lg:p-8">
        <div className="space-y-6">
          {/* Header */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="font-display font-bold text-foreground text-2xl lg:text-3xl">Meetings</h1>
              <p className="mt-2 text-muted-foreground">
                View and manage all your meeting recordings and transcripts
              </p>
            </div>
            <Link to="/dashboard/upload">
              <Button>Upload Meeting</Button>
            </Link>
          </div>

          {/* Filters */}
          <Card className="p-4 lg:p-6">
            <div className="grid gap-4 md:grid-cols-1 lg:grid-cols-3">
              {/* Search */}
              <div className="relative">
                <label htmlFor="meetings-search" className="sr-only">Search meetings</label>
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} aria-hidden="true" />
                <Input
                  id="meetings-search"
                  type="text"
                  placeholder="Search meetings..."
                  value={searchQuery}
                  onChange={(e) => { setSearchQuery(e.target.value); setCurrentPage(1); }}
                  className="pl-10"
                />
              </div>

              {/* Status Filter */}
              <div>
                <label htmlFor="meetings-status" className="block text-sm font-medium text-foreground mb-2">Status</label>
                <Select
                  id="meetings-status"
                  options={statusOptions}
                  value={filterStatus}
                  onChange={(e) => { setFilterStatus(e.target.value); setCurrentPage(1); }}
                  placeholder="All Meetings"
                />
              </div>

              {/* Team Meetings Toggle (Managers/Leads Only) */}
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
                      My Meetings
                    </Button>
                    <Button
                      variant={showTeamMeetings ? 'primary' : 'outline'}
                      size="sm"
                      onClick={() => { setShowTeamMeetings(true); setCurrentPage(1); }}
                      className="flex-1"
                    >
                      Team Meetings
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </Card>

          {/* Meetings List */}
          {isLoading ? (
            <div className="flex items-center justify-center h-96">
              <LoadingSpinner size="lg" />
            </div>
          ) : filteredMeetings.length === 0 ? (
            <Card className="p-12 text-center">
              <div className="mx-auto w-16 h-16 rounded-2xl bg-muted flex items-center justify-center mb-4">
                <svg className="w-8 h-8 text-muted-foreground" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                </svg>
              </div>
              <h3 className="font-display font-semibold text-foreground mb-2">No meetings found</h3>
              <p className="text-muted-foreground mb-4">
                {searchQuery ? 'Try adjusting your search' : 'Upload your first meeting to get started'}
              </p>
              {!searchQuery && (
                <Link to="/dashboard/upload">
                  <Button>Upload Meeting</Button>
                </Link>
              )}
            </Card>
          ) : (
            <div className="space-y-4">
              {filteredMeetings.map((meeting) => (
                <Card key={meeting.id} className="p-0 hover-lift" hover padding={false}>
                  <CardContent className="p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-3 mb-2 flex-wrap">
                          <Link to={`/dashboard/meetings/${meeting.id}`}>
                            <h3 className="font-display font-semibold text-foreground text-lg hover:text-primary transition-colors truncate">
                              {meeting.title}
                            </h3>
                          </Link>
                          <Badge variant={getStatusColor(meeting.status || 'pending')}>
                            {meeting.status || 'pending'}
                          </Badge>
                        </div>

                        <div className="grid gap-2 md:grid-cols-3 text-sm text-muted-foreground mb-4">
                          <div className="flex items-center gap-2">
                            <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
                            </svg>
                            <span>{formatDate(meeting.createdAt)}</span>
                          </div>
                          {meeting.duration && (
                            <div className="flex items-center gap-2">
                              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                              </svg>
                              <span>{Math.round(meeting.duration / 60)} minutes</span>
                            </div>
                          )}
                          {meeting.participants && meeting.participants.length > 0 && (
                            <div className="flex items-center gap-2">
                              <svg className="w-4 h-4 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                              </svg>
                              <span>{meeting.participants.length} participants</span>
                            </div>
                          )}
                        </div>

                        {meeting.description && (
                          <p className="text-sm text-muted-foreground line-clamp-2 mb-4">
                            {meeting.description}
                          </p>
                        )}

                        <div className="flex flex-wrap gap-2">
                          <Link to={`/dashboard/meetings/${meeting.id}`}>
                            <Button size="sm" variant="primary">
                              View Details
                            </Button>
                          </Link>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDeleteMeeting(meeting.id, meeting.title)}
                            disabled={deletingMeetingId === meeting.id}
                          >
                            {deletingMeetingId === meeting.id ? 'Deleting...' : 'Delete'}
                          </Button>
                          {meeting.status === 'completed' && (
                            <>
                              <Button size="sm" variant="ghost">
                                <Download size={14} className="mr-1" />
                                Export
                              </Button>
                              <Button size="sm" variant="ghost">
                                <Share2 size={14} className="mr-1" />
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
                  </CardContent>
                </Card>
              ))}
            </div>
          )}

          {/* Pagination */}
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