import { mount } from '@vue/test-utils';
import { describe, expect, it } from 'vitest';
import SegmentedControl from '@/components/ui/SegmentedControl.vue';

describe('SegmentedControl', () => {
  it('marks the selected option and emits updates', async () => {
    const wrapper = mount(SegmentedControl, {
      props: {
        modelValue: 'a',
        options: [
          { value: 'a', label: 'A' },
          { value: 'b', label: 'B' },
        ],
      },
    });
    const [a, b] = wrapper.findAll('[role="radio"]');
    expect(a?.attributes('aria-checked')).toBe('true');
    await b?.trigger('click');
    expect(wrapper.emitted('update:modelValue')).toEqual([['b']]);
  });
});
