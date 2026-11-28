import { FieldMapper } from '../../../src/core/FieldMapper';
import { DEFAULT_FIELD_MAPPING } from '../../../src/settings/defaults';
import { generateCalendarEvents } from '../../../src/bases/calendar-core';
import { buildCalendarPropertyEvent } from '../../../src/bases/calendarPropertyEvents';
import { buildCalendarDataSignature, buildCalendarDataSignaturePropertyIds } from '../../../src/bases/calendarDataSignature';
import { isPhoneOnlyAlarmValue } from '../../../src/utils/phoneOnlyAlarm';
import { NotificationService } from '../../../src/ui/NotificationService';
import { TaskFactory } from '../../helpers/mock-factories';
import type TaskNotesPlugin from '../../../src/main';

describe('phone-only alarms', () => {
  it('reads the marker without changing date or reminder metadata and supports conversion back', () => {
    const mapper = new FieldMapper(DEFAULT_FIELD_MAPPING);
    const frontmatter = { title: 'Alarm', companion_alarm: true, scheduled: '2026-12-05T10:00', reminders: [] };
    expect(mapper.mapFromFrontmatter(frontmatter, 'alarm.md')).toMatchObject({ phoneOnlyAlarm: true, scheduled: frontmatter.scheduled });
    expect(mapper.mapFromFrontmatter({ ...frontmatter, companion_alarm: false }, 'alarm.md').phoneOnlyAlarm).toBe(false);
    expect(frontmatter.companion_alarm).toBe(true);
    expect(isPhoneOnlyAlarmValue({ invalid: true })).toBe(false);
    expect(isPhoneOnlyAlarmValue('false')).toBe(false);
  });

  it('omits all calendar layers of recurring alarms while regular events remain visible', async () => {
    const plugin = { priorityManager: { getPriorityConfig: () => ({ color: '#6366f1' }) }, statusManager: { isCompletedStatus: () => false } } as unknown as TaskNotesPlugin;
    const task = TaskFactory.createTask({ path: 'event.md', scheduled: '2026-12-05T10:00', due: '2026-12-06T10:00' });
    const options = { showICSEvents: false, showTimeblocks: false, showScheduledToDueSpan: true, visibleStart: new Date('2026-12-01'), visibleEnd: new Date('2026-12-31') };
    const alarm = { ...task, phoneOnlyAlarm: true, recurrence: 'FREQ=DAILY' };
    expect(await generateCalendarEvents([alarm], plugin, options)).toEqual([]);
    expect((await generateCalendarEvents([task], plugin, options)).length).toBeGreaterThan(0);
  });

  it('hides property-based alarm events and invalidates the calendar when the flag changes', () => {
    const file = { path: 'alarm.md', name: 'Alarm.md' };
    const entry: Record<string, unknown> = { companion_alarm: true, scheduled: '2026-12-05' };
    expect(buildCalendarPropertyEvent({ entry, file, startDateProperty: 'scheduled', getPropertyValue: (row, key) => row[key.replace(/^note\./, '')] })).toBeNull();
    const fields = buildCalendarDataSignaturePropertyIds({ mapField: () => undefined, showPropertyBasedEvents: false });
    expect(fields).toContain('companion_alarm');
    expect(buildCalendarDataSignature([{ path: file.path, properties: entry }], fields)).not.toBe(buildCalendarDataSignature([{ path: file.path, properties: { ...entry, companion_alarm: false } }], fields));
  });

  it('does not enqueue desktop notifications for phone alarms', () => {
    const plugin = { settings: {}, statusManager: { isCompletedStatus: () => false } } as unknown as TaskNotesPlugin;
    const service = new NotificationService(plugin);
    const task = TaskFactory.createTask({ phoneOnlyAlarm: true, scheduled: new Date(Date.now() + 60_000).toISOString(), reminders: [{ id: 'r', type: 'relative', relatedTo: 'scheduled', offset: 'PT0M' }] });
    (service as any).queueRemindersForTask(task.path, task);
    expect((service as any).notificationQueue).toEqual([]);
  });
});
