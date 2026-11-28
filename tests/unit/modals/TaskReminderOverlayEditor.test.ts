import type { App } from 'obsidian';
import { TaskReminderOverlayEditor } from '../../../src/modals/TaskReminderOverlayEditor';
import { initialReminderOverlay } from '../../../src/modals/taskReminderOverlayState';
import { MockObsidian } from '../../helpers/obsidian-runtime';

describe('TaskReminderOverlayEditor', () => {
  beforeEach(() => { MockObsidian.reset(); });

  function setup() {
    const app = MockObsidian.createMockApp() as unknown as App;
    const container = document.createElement('div');
    let overlay = initialReminderOverlay([], { video: 'Nested/clip.mp4', audio: 'Audio/old.wav' });
    const editor = new TaskReminderOverlayEditor({ app, container, sourcePath: 'Tasks/example.md', getOverlay: () => overlay, onChange: value => { overlay = value; }, translate: key => key.split('.').pop()! });
    return { app, container, editor, getOverlay: () => overlay };
  }

  it('removes media while preserving the other selected file', () => {
    const { container, getOverlay } = setup();
    const remove = [...container.querySelectorAll('button')].filter(b => b.textContent === 'remove');
    remove[1].click();
    expect(getOverlay().audio).toBeUndefined();
    expect(getOverlay().video).toBe('Nested/clip.mp4');
  });

  it('imports bytes into the configured attachment location and stores a vault-relative path', async () => {
    const { app, container, getOverlay } = setup();
    const bytes = new ArrayBuffer(4);
    app.fileManager.getAvailablePathForAttachment = jest.fn().mockResolvedValue('Attachments/clip 1.mp4');
    app.vault.createBinary = jest.fn().mockResolvedValue({ path: 'Attachments/clip 1.mp4' });
    const input = container.querySelector<HTMLInputElement>('input[type="file"]')!;
    Object.defineProperty(input, 'files', { value: [{ name: 'clip.mp4', arrayBuffer: async () => bytes }] });
    input.dispatchEvent(new Event('change'));
    await new Promise(resolve => setTimeout(resolve, 0));
    expect(app.fileManager.getAvailablePathForAttachment).toHaveBeenCalledWith('clip.mp4', 'Tasks/example.md');
    expect(app.vault.createBinary).toHaveBeenCalledWith('Attachments/clip 1.mp4', bytes);
    expect(getOverlay().video).toBe('Attachments/clip 1.mp4');
    expect(getOverlay().audio).toBe('Audio/old.wav');
  });
});
