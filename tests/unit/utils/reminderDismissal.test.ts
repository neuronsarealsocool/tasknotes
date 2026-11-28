import { FieldMapper } from '../../../src/core/FieldMapper';
import { DEFAULT_FIELD_MAPPING } from '../../../src/settings/defaults';
import { NotificationService } from '../../../src/ui/NotificationService';
import { isReminderDismissed, parseReminderDismissedThrough, stampReminderDismissal } from '../../../src/utils/reminderDismissal';
import { TaskFactory } from '../../helpers/mock-factories';
import type TaskNotesPlugin from '../../../src/main';
import { TFile } from 'obsidian';

describe('synced phone reminder dismissal', () => {
  it('writes a shared dismissal without moving it backward or changing task data', () => {
    const fm = { status: 'open', recurrence: 'FREQ=DAILY', companion_reminder_dismissed_through: 1500 };
    expect(stampReminderDismissal(fm, 1000)).toBe(1500);
    expect(stampReminderDismissal(fm, 2000)).toBe(2000);
    expect(fm).toEqual({ status: 'open', recurrence: 'FREQ=DAILY', companion_reminder_dismissed_through: 2000 });
  });
  it('reads a UTC cutoff and rejects malformed values', () => {
    expect(parseReminderDismissedThrough('1800000000000')).toBe(1800000000000);
    for (const value of [undefined, null, {}, NaN, -1, 'bad', Infinity]) expect(parseReminderDismissedThrough(value)).toBeUndefined();
    const mapper = new FieldMapper(DEFAULT_FIELD_MAPPING);
    expect(mapper.mapFromFrontmatter({ companion_reminder_dismissed_through: 1800000000000 }, 'event.md').reminderDismissedThrough).toBe(1800000000000);
  });

  it('dismisses the current delivery while preserving future reminders and occurrences', () => {
    const task = TaskFactory.createTask({ recurrence: 'FREQ=DAILY', reminderDismissedThrough: 1800000000000 });
    expect(isReminderDismissed(task, 1799999999999)).toBe(true);
    expect(isReminderDismissed(task, 1800000000000)).toBe(true);
    expect(isReminderDismissed(task, 1800000000001)).toBe(false);
  });

  it('closes only matching visible overlays when a synced dismissal arrives', async () => {
    const plugin = { app: { vault: { getAbstractFileByPath: () => null } }, settings: {}, statusManager: { isCompletedStatus: () => false } } as unknown as TaskNotesPlugin;
    const service = new NotificationService(plugin) as any;
    const old = { isForTask: (p: string) => p === 'event.md', isDismissedThrough: (t: number) => t >= 1000, closeWithoutSync: jest.fn() };
    const future = { isForTask: old.isForTask, isDismissedThrough: (t: number) => t >= 2000, closeWithoutSync: jest.fn() };
    const other = { isForTask: () => false, isDismissedThrough: () => true, closeWithoutSync: jest.fn() };
    service.activeMediaModals = new Set([old, future, other]);
    await service.refreshTaskReminders('event.md', TaskFactory.createTask({ path: 'event.md', reminderDismissedThrough: 1500, reminders: [] }));
    expect(old.closeWithoutSync).toHaveBeenCalledTimes(1);
    expect(future.closeWithoutSync).not.toHaveBeenCalled();
    expect(other.closeWithoutSync).not.toHaveBeenCalled();
  });

  it('does not queue an acknowledged delivery but keeps the next reminder', () => {
    const plugin = { settings: {}, statusManager: { isCompletedStatus: () => false } } as unknown as TaskNotesPlugin;
    const service = new NotificationService(plugin) as any;
    const now = Date.now();
    const task = TaskFactory.createTask({ reminderDismissedThrough: now + 60_000, reminders: [
      { id: 'current', type: 'absolute', absoluteTime: new Date(now + 30_000).toISOString() },
      { id: 'future', type: 'absolute', absoluteTime: new Date(now + 120_000).toISOString() },
    ] });
    service.queueRemindersForTask(task.path, task);
    expect(service.notificationQueue.map((r: any) => r.reminder.id)).toEqual(['future']);
  });

  it('uses fresh dismissal metadata even when an optimistic desktop task is stale', async () => {
    const file = new TFile('event.md');
    const plugin = { app: { vault: { getAbstractFileByPath: () => file }, metadataCache: { getFileCache: () => ({ frontmatter: { companion_reminder_dismissed_through: 1500 } }) } }, settings: {}, statusManager: { isCompletedStatus: () => false } } as unknown as TaskNotesPlugin;
    const service = new NotificationService(plugin) as any;
    const modal = { isForTask: () => true, isDismissedThrough: (t: number) => t >= 1000, closeWithoutSync: jest.fn() };
    service.activeMediaModals = new Set([modal]);
    await service.refreshTaskReminders('event.md', TaskFactory.createTask({ reminders: [] }));
    expect(modal.closeWithoutSync).toHaveBeenCalledTimes(1);
  });
});
