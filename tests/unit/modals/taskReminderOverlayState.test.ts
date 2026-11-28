import { applySharedReminderOverlay, initialReminderOverlay, readReminderOverlay } from '../../../src/modals/taskReminderOverlayState';
import type { Reminder } from '../../../src/types';

describe('shared reminder overlay', () => {
  const reminders: Reminder[] = [
    { id: 'relative', type: 'relative', relatedTo: 'scheduled', offset: '-PT5M', alert: { video: 'Clips/old.mp4', audio: 'Audio/first.mp3', image: 'Images/cover.png', extra: 'keep' } },
    { id: 'absolute', type: 'absolute', absoluteTime: '2026-11-29T08:00:00Z', alert: { audio: 'Audio/second.mp3', allowOverlay: true } },
  ];

  it('reads the task overlay before individual reminders and preserves unknown fields', () => {
    expect(initialReminderOverlay(reminders, { video: 'Nested/shared.mp4', future: 42 })).toMatchObject({ video: 'Nested/shared.mp4', future: 42, audioLoop: true });
    expect(initialReminderOverlay(reminders, undefined).audio).toBe('Audio/first.mp3');
    expect(readReminderOverlay('invalid')).toBeUndefined();
  });

  it('changes only edited fields without mutating timing, images, overrides, or unknown fields', () => {
    const before = initialReminderOverlay(reminders, undefined);
    const updated = applySharedReminderOverlay(reminders, before, { ...before, video: 'Nested/new.mp4' });
    expect(updated[0]).toMatchObject({ id: 'relative', offset: '-PT5M', alert: { video: 'Nested/new.mp4', audio: 'Audio/first.mp3', image: 'Images/cover.png', extra: 'keep' } });
    expect(updated[1]).toMatchObject({ id: 'absolute', absoluteTime: '2026-11-29T08:00:00Z', alert: { video: 'Nested/new.mp4', audio: 'Audio/second.mp3', allowOverlay: true } });
    expect(reminders[0].alert?.video).toBe('Clips/old.mp4');
  });

  it('removes a selected field while retaining other media and supports no explicit reminders', () => {
    const before = initialReminderOverlay(reminders, undefined);
    const updated = applySharedReminderOverlay(reminders, before, { ...before, audio: undefined });
    expect(updated.every(r => r.alert?.audio === undefined)).toBe(true);
    expect(updated[0].alert?.video).toBe('Clips/old.mp4');
    expect(applySharedReminderOverlay([], before, { ...before, video: 'new.mp4' })).toEqual([]);
    expect(applySharedReminderOverlay(reminders, before, { ...before })).toBe(reminders);
  });
});
