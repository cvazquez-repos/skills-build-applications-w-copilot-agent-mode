import { Activity, Team, User, Workout } from '../models/index.js';

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (typeof input !== 'object' || input === null || Array.isArray(input)) {
    throw Object.assign(new Error('Activity input must be an object'), { status: 400 });
  }

  const { userId, teamId, type, minutes } = input as Record<string, unknown>;
  const isObjectId = (value: unknown): value is string =>
    typeof value === 'string' && /^[0-9a-fA-F]{24}$/.test(value);

  if (!isObjectId(userId) || !isObjectId(teamId)) {
    throw Object.assign(new Error('Valid userId and teamId are required'), { status: 400 });
  }
  if (typeof type !== 'string' || type.trim().length === 0) {
    throw Object.assign(new Error('Activity type is required'), { status: 400 });
  }
  if (typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes <= 0) {
    throw Object.assign(new Error('Activity minutes must be a positive number'), { status: 400 });
  }

  const [user, team] = await Promise.all([User.findById(userId), Team.findById(teamId)]);
  if (!user || !team) {
    throw Object.assign(new Error('Activity user or team was not found'), { status: 404 });
  }
  if (!user.team || user.team.toString() !== team._id.toString()) {
    throw Object.assign(new Error('Activity team must match the user team'), { status: 400 });
  }

  return Activity.create({
    user: user._id,
    team: team._id,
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

  const { name, mascot, members = [] } = input as Record<string, unknown>;
  if (typeof name !== 'string' || name.trim().length === 0) {
    throw Object.assign(new Error('Team name is required'), { status: 400 });
  }
  if (typeof mascot !== 'string' || mascot.trim().length === 0) {
    throw Object.assign(new Error('Team mascot is required'), { status: 400 });
  }
  if (!Array.isArray(members) || !members.every((memberId) => typeof memberId === 'string')) {
    throw Object.assign(new Error('Team members must be user ids'), { status: 400 });
  }

  const memberIds = [...new Set(members as string[])];
  const isObjectId = (value: string) => /^[0-9a-fA-F]{24}$/.test(value);
  if (!memberIds.every(isObjectId)) {
    throw Object.assign(new Error('Team members must contain valid user ids'), { status: 400 });
  }

  const existingMembers = await User.find({ _id: { $in: memberIds } }).select('_id');
  if (existingMembers.length !== memberIds.length) {
    throw Object.assign(new Error('One or more team members were not found'), { status: 404 });
  }

  const team = await Team.create({ name: name.trim(), mascot: mascot.trim(), members: memberIds });
  await Team.updateMany(
    { _id: { $ne: team._id }, members: { $in: memberIds } },
    { $pull: { members: { $in: memberIds } } },
  );
  await User.updateMany({ _id: { $in: memberIds } }, { $set: { team: team._id } });
  return team;
}

export async function getLeaderboard() {
  const entries = await Activity.aggregate([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    { $sort: { totalPoints: -1, _id: 1 } },
  ]);

  if (entries.length === 0) return [];

  const teams = await Team.find({ _id: { $in: entries.map((entry) => entry._id) } }).lean();
  const teamNames = new Map(teams.map((team) => [team._id.toString(), team.name]));

  return entries
    .filter((entry) => teamNames.has(entry._id.toString()))
    .map((entry, index) => ({
      teamName: teamNames.get(entry._id.toString()),
      totalPoints: entry.totalPoints,
      rank: index + 1,
    }));
}

export async function suggestWorkouts(userEmail: string) {
  if (typeof userEmail !== 'string' || userEmail.trim().length === 0) {
    throw Object.assign(new Error('User email is required'), { status: 400 });
  }

  const user = await User.findOne({ email: userEmail.trim() });
  if (!user) {
    throw Object.assign(new Error('User was not found'), { status: 404 });
  }

  const recentActivities = await Activity.find({ user: user._id })
    .sort({ occurredAt: -1 })
    .limit(5)
    .lean();
  const activityTypes = recentActivities.map((activity) => activity.type?.toLowerCase()).filter(Boolean);

  let focus: string | undefined;
  if (activityTypes.some((type) => type === 'strength')) focus = 'strength';
  else if (activityTypes.some((type) => ['run', 'walk', 'cycle'].includes(type))) focus = 'endurance';
  else if (user.fitnessGoal === 'strength') focus = 'strength';
  else if (user.fitnessGoal === 'endurance') focus = 'endurance';

  const workouts = focus
    ? await Workout.find({ focus }).lean()
    : await Workout.find().lean();

  if (workouts.length === 0) return [];

  const reason = focus
    ? `Matched to your ${focus} activity pattern and goals.`
    : 'Matched to your available activity history and goals.';
  return workouts.map((workout) => ({ ...workout, reason }));
}

export { User };
