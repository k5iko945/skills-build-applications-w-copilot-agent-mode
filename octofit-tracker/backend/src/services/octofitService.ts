import { Types } from 'mongoose';
import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw Object.assign(new Error('Activity input must be an object'), { status: 400 });
  }
  const { userId, teamId, type, minutes } = input as Record<string, unknown>;
  if (
    typeof userId !== 'string' ||
    !/^[a-f\d]{24}$/i.test(userId) ||
    typeof teamId !== 'string' ||
    !/^[a-f\d]{24}$/i.test(teamId) ||
    typeof type !== 'string' ||
    type.trim().length === 0 ||
    typeof minutes !== 'number' ||
    !Number.isFinite(minutes) ||
    minutes < 1
  ) {
    throw Object.assign(new Error('Valid userId, teamId, type, and positive minutes are required'), { status: 400 });
  }
  const [userExists, teamExists] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!userExists || !teamExists) {
    throw Object.assign(new Error('The referenced user or team does not exist'), { status: 404 });
  }
  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw Object.assign(new Error('Team input must be an object'), { status: 400 });
  }
  const body = input as Record<string, unknown>;
  const { name, mascot } = body;
  const rawMembers = body.members;
  if (typeof name !== 'string' || name.trim().length === 0 || typeof mascot !== 'string' || mascot.trim().length === 0) {
    throw Object.assign(new Error('Team name and mascot are required'), { status: 400 });
  }
  if (rawMembers !== undefined && !Array.isArray(rawMembers)) {
    throw Object.assign(new Error('Team members must be an array of user IDs'), { status: 400 });
  }
  const memberIds: string[] = [];
  for (const member of rawMembers ?? []) {
    if (typeof member !== 'string' || !/^[a-f\d]{24}$/i.test(member)) {
      throw Object.assign(new Error('Team members must contain valid user IDs'), { status: 400 });
    }
    memberIds.push(member);
  }
  const uniqueMemberIds = [...new Set(memberIds)];
  if (await User.countDocuments({ _id: { $in: uniqueMemberIds } }) !== uniqueMemberIds.length) {
    throw Object.assign(new Error('A referenced team member does not exist'), { status: 404 });
  }
  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: uniqueMemberIds });
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().select('name').lean(),
    Activity.aggregate<{ _id: Types.ObjectId; totalPoints: number }>([
      { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    ]),
  ]);
  const pointsByTeam = new Map(totals.map(({ _id, totalPoints }) => [_id.toString(), totalPoints]));
  return teams
    .map(({ _id, name }) => ({
      teamName: name,
      totalPoints: pointsByTeam.get(_id.toString()) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).select('_id fitnessGoal').lean();
  if (!user) {
    throw Object.assign(new Error('User not found'), { status: 404 });
  }
  const [workouts, recentActivity] = await Promise.all([
    Workout.find().lean(),
    Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).select('type').lean(),
  ]);
  const fitnessGoal = user.fitnessGoal.trim().toLowerCase();
  let activityFocus = recentActivity?.type.trim().toLowerCase();
  if (activityFocus && ['run', 'walk', 'cycle', 'cycling'].includes(activityFocus)) {
    activityFocus = 'endurance';
  }
  const suggestions = workouts
    .map((workout) => {
      const matchesGoal = workout.focus.trim().toLowerCase() === fitnessGoal;
      const matchesActivity = activityFocus !== undefined && workout.focus.trim().toLowerCase() === activityFocus;
      return { workout, matchesGoal, matchesActivity };
    })
    .filter(({ matchesGoal, matchesActivity }) => matchesGoal || matchesActivity)
    .sort((left, right) => Number(right.matchesGoal) - Number(left.matchesGoal))
    .map(({ workout, matchesGoal, matchesActivity }) => {
      const reasons = [];
      if (matchesGoal) reasons.push(`your ${user.fitnessGoal} fitness goal`);
      if (matchesActivity && recentActivity) reasons.push(`your recent ${recentActivity.type} activity`);
      return { ...workout, reason: `Recommended for ${reasons.join(' and ')}.` };
    });
  return suggestions;
}

export { User };
