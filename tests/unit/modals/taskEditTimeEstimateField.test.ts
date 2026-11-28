import { createTaskEditTimeEstimateField } from '../../../src/modals/taskEditTimeEstimateField';
import { MockObsidian } from '../../helpers/obsidian-runtime';

describe('Editable Edit Task time estimates', () => {
  beforeEach(() => { MockObsidian.reset(); document.body.innerHTML = ''; });

  function setup(value: number) {
    const container = document.body.appendChild(document.createElement('div'));
    const onChange = jest.fn();
    const control = createTaskEditTimeEstimateField({ container, value, onChange, translate: key => key.split('.').pop()! });
    return { ...control, container, onChange };
  }

  it.each([[0, '0', '0', '0'], [90, '0', '1', '30'], [37, '0', '0', '37'], [6007, '4', '4', '7']])('shows %i minutes as days, hours, and minutes without rounding', (total, days, hours, minutes) => {
    const control = setup(total as number);
    expect([control.days.value, control.hours.value, control.minutes.value]).toEqual([days, hours, minutes]);
    expect(control.onChange).not.toHaveBeenCalled();
  });

  it('accepts directly typed days and arbitrary values beyond the suggested list', () => {
    const control = setup(90);
    control.days.value = '100';
    control.days.dispatchEvent(new Event('input'));
    expect(control.onChange).toHaveBeenLastCalledWith(144090);
    expect(control.days.list?.options.length).toBe(31);
    expect(control.hours.list?.options.length).toBe(24);
    expect(control.minutes.list?.options.length).toBe(60);
  });

  it('combines input and suggested values and normalizes larger hours and minutes on blur', () => {
    const control = setup(0);
    control.hours.value = '25';
    control.hours.dispatchEvent(new Event('input'));
    expect(control.onChange).toHaveBeenLastCalledWith(1500);
    control.hours.dispatchEvent(new Event('blur'));
    expect([control.days.value, control.hours.value]).toEqual(['1', '1']);
    control.minutes.value = '90';
    control.minutes.dispatchEvent(new Event('change'));
    expect(control.onChange).toHaveBeenLastCalledWith(1590);
    expect([control.days.value, control.hours.value, control.minutes.value]).toEqual(['1', '2', '30']);
  });

  it('treats an emptied field as zero and avoids duplicate edits on change and blur', () => {
    const control = setup(90);
    control.minutes.value = '';
    control.minutes.dispatchEvent(new Event('input'));
    control.minutes.dispatchEvent(new Event('change'));
    control.minutes.dispatchEvent(new Event('blur'));
    expect(control.minutes.value).toBe('0');
    expect(control.onChange).toHaveBeenCalledTimes(1);
    expect(control.onChange).toHaveBeenCalledWith(60);
  });

  it.each(['-1', '1.5', '9007199254740992'])('rejects invalid whole-number input %s without losing the estimate', value => {
    const control = setup(90);
    control.days.value = value;
    control.days.dispatchEvent(new Event('input'));
    control.days.dispatchEvent(new Event('blur'));
    expect(control.onChange).not.toHaveBeenCalled();
    expect([control.days.value, control.hours.value, control.minutes.value]).toEqual(['0', '1', '30']);
  });

  it('refreshes inferred values and keeps suggestion lists separate across open editors', () => {
    const control = setup(0);
    control.setValue(1565);
    expect([control.days.value, control.hours.value, control.minutes.value]).toEqual(['1', '2', '5']);
    expect(control.onChange).not.toHaveBeenCalled();
    expect(control.days.closest('label')?.textContent).toContain('days');
    expect(control.days.getAttribute('list')).not.toBe(setup(0).days.getAttribute('list'));
  });
});
