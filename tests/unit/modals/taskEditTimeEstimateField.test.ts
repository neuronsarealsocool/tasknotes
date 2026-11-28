import { createTaskEditTimeEstimateField } from '../../../src/modals/taskEditTimeEstimateField';
import { MockObsidian } from '../../helpers/obsidian-runtime';

describe('Edit Task time estimate dropdowns', () => {
  beforeEach(() => MockObsidian.reset());

  function setup(value: number) {
    const container = document.createElement('div');
    const onChange = jest.fn();
    const control = createTaskEditTimeEstimateField({ container, value, onChange, translate: key => key.split('.').pop()! });
    return { ...control, container, onChange };
  }

  it.each([[0, '0', '0'], [90, '1', '30'], [37, '0', '37'], [6007, '100', '7']])('shows %i minutes without rounding or discarding long estimates', (total, hours, minutes) => {
    const control = setup(total as number);
    expect(control.hours.value).toBe(hours);
    expect(control.minutes.value).toBe(minutes);
    expect(control.onChange).not.toHaveBeenCalled();
  });

  it('combines changes to both dropdowns and supports clearing an estimate', () => {
    const control = setup(90);
    control.hours.value = '2';
    control.hours.dispatchEvent(new Event('change'));
    expect(control.onChange).toHaveBeenLastCalledWith(150);
    control.minutes.value = '45';
    control.minutes.dispatchEvent(new Event('change'));
    expect(control.onChange).toHaveBeenLastCalledWith(165);
    control.hours.value = '0';
    control.minutes.value = '0';
    control.minutes.dispatchEvent(new Event('change'));
    expect(control.onChange).toHaveBeenLastCalledWith(0);
  });

  it('updates both controls for an estimate inferred from a title without firing an edit', () => {
    const control = setup(0);
    control.setValue(125);
    expect(control.hours.value).toBe('2');
    expect(control.minutes.value).toBe('5');
    expect(control.onChange).not.toHaveBeenCalled();
    expect(control.hours.closest('label')?.textContent).toContain('hours');
    expect(control.minutes.closest('label')?.textContent).toContain('minutes');
  });
});
