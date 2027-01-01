import { Types } from 'mongoose';
import TeamMember from '../models/TeamMember';
import { AuthRequest } from '../middleware/auth';

/**
 * Shared list-scope filter for meetings/tasks.
 *
 * - With orgAdminScope (meetings): super_admin sees everything, admin sees
 *   their org. Without it (tasks): the org branch is skipped — preserving
 *   the historical behavior where admins list only their own tasks.
 * - teamId: the team's members, or self if the caller isn't in that team.
 * - Otherwise: leads/managers see their teams' members, everyone sees self.
 */
export const getTeamScopedFilter = async (
  req: AuthRequest,
  teamId?: string,
  opts: { orgAdminScope?: boolean } = {}
): Promise<Record<string, any>> => {
  if (
    opts.orgAdminScope &&
    (req.userOrg?.orgRole === 'super_admin' || req.userOrg?.orgRole === 'admin')
  ) {
    if (req.userOrg.orgRole === 'admin' && req.userOrg.organizationId) {
      return { organizationId: new Types.ObjectId(req.userOrg.organizationId) };
    }
    // Super admin sees everything
    return {};
  }

  // If a specific teamId is provided, filter by that team's members
  if (teamId) {
    const membership = req.userTeams?.find((t) => t.teamId === teamId);
    if (!membership) {
      return { userId: new Types.ObjectId(req.userId!) };
    }

    const teamMembers = await TeamMember.find({ teamId: new Types.ObjectId(teamId), status: 'ACCEPTED' })
      .select('userId')
      .lean();

    return { userId: { $in: teamMembers.map((tm) => new Types.ObjectId(tm.userId)) } };
  }

  // For members or users with no team membership, only show their own documents
  if (!req.userTeams || req.userTeams.length === 0) {
    return { userId: new Types.ObjectId(req.userId!) };
  }

  // Leads/managers see their teams' members; everyone else sees only their own
  const leadTeams = req.userTeams.filter(
    (team) => team.role === 'MANAGER' || team.role === 'LEAD'
  );
  if (leadTeams.length === 0) {
    return { userId: new Types.ObjectId(req.userId!) };
  }

  const teamMembers = await TeamMember.find({
    teamId: { $in: leadTeams.map((team) => new Types.ObjectId(team.teamId)) },
    status: 'ACCEPTED',
  })
    .select('userId')
    .lean();

  return {
    userId: {
      $in: Array.from(
        new Set([
          new Types.ObjectId(req.userId!),
          ...teamMembers.map((tm) => new Types.ObjectId(tm.userId)),
        ])
      ),
    },
  };
};
