import type { Crew, CrewAssignment, CrewConflict, Event } from '@/types';
import { timesOverlap } from '@/utils/date';

export function detectAllCrewConflicts(
  assignments: CrewAssignment[],
  events: Event[],
  crewList: Crew[]
): CrewConflict[] {
  const activeEventsMap = new Map(
    events
      .filter((e) => !e.deletedAt && e.status !== 'Dibatalkan')
      .map((e) => [e.id, e])
  );
  const crewMap = new Map(
    crewList.filter((c) => !c.deletedAt).map((c) => [c.id, c])
  );

  const activeAssignments = assignments.filter(
    (a) => !a.deletedAt && activeEventsMap.has(a.eventId) && crewMap.has(a.crewId)
  );

  const conflicts: CrewConflict[] = [];

  for (let i = 0; i < activeAssignments.length; i++) {
    const a = activeAssignments[i];
    for (let j = i + 1; j < activeAssignments.length; j++) {
      const b = activeAssignments[j];
      if (a.crewId !== b.crewId) continue;
      if (a.date !== b.date) continue;
      if (!timesOverlap(a.startTime, a.endTime, b.startTime, b.endTime)) continue;

      const eventA = activeEventsMap.get(a.eventId)!;
      const eventB = activeEventsMap.get(b.eventId)!;
      const crewMember = crewMap.get(a.crewId)!;

      conflicts.push({
        assignmentId: a.id,
        conflictingAssignmentId: b.id,
        crewId: a.crewId,
        crewName: crewMember.name,
        date: a.date,
        eventAId: eventA.id,
        eventAName: eventA.name,
        timeA: `${a.startTime}-${a.endTime}`,
        eventBId: eventB.id,
        eventBName: eventB.name,
        timeB: `${b.startTime}-${b.endTime}`,
      });
    }
  }

  return conflicts;
}

export function detectCandidateConflicts(
  candidate: {
    id?: string;
    crewId: string;
    eventId: string;
    date: string;
    startTime: string;
    endTime: string;
  },
  assignments: CrewAssignment[],
  events: Event[],
  crewList: Crew[]
): CrewConflict[] {
  const activeEventsMap = new Map(
    events
      .filter((e) => !e.deletedAt && e.status !== 'Dibatalkan')
      .map((e) => [e.id, e])
  );
  const crewMember = crewList.find((c) => c.id === candidate.crewId && !c.deletedAt);
  const targetEvent = activeEventsMap.get(candidate.eventId);
  if (!crewMember || !targetEvent) return [];

  const conflicts: CrewConflict[] = [];
  for (const existing of assignments) {
    if (existing.deletedAt) continue;
    if (candidate.id && existing.id === candidate.id) continue;
    if (existing.crewId !== candidate.crewId) continue;
    if (existing.date !== candidate.date) continue;
    if (!activeEventsMap.has(existing.eventId)) continue;
    if (
      !timesOverlap(
        candidate.startTime,
        candidate.endTime,
        existing.startTime,
        existing.endTime
      )
    ) {
      continue;
    }

    const otherEvent = activeEventsMap.get(existing.eventId)!;
    conflicts.push({
      assignmentId: candidate.id ?? 'candidate',
      conflictingAssignmentId: existing.id,
      crewId: candidate.crewId,
      crewName: crewMember.name,
      date: candidate.date,
      eventAId: targetEvent.id,
      eventAName: targetEvent.name,
      timeA: `${candidate.startTime}-${candidate.endTime}`,
      eventBId: otherEvent.id,
      eventBName: otherEvent.name,
      timeB: `${existing.startTime}-${existing.endTime}`,
    });
  }

  return conflicts;
}
