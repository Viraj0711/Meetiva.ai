import uiReducer, { addToast, removeToast, toggleSidebar, setSidebarOpen, setTheme } from '@/store/slices/uiSlice';

const initialState = {
  toasts: [],
  isSidebarOpen: true,
  theme: 'light' as const,
};

describe('uiSlice', () => {
  it('addToast appends a toast with an auto-generated id', () => {
    const state = uiReducer(initialState, addToast({ type: 'success', message: 'Login successful!' }));

    expect(state.toasts).toHaveLength(1);
    expect(state.toasts[0].message).toBe('Login successful!');
    expect(state.toasts[0].type).toBe('success');
    expect(typeof state.toasts[0].id).toBe('string');
    expect(state.toasts[0].id.length).toBeGreaterThan(0);
  });

  it('addToast preserves existing toasts', () => {
    const withOne = uiReducer(initialState, addToast({ type: 'info', message: 'first' }));
    const state = uiReducer(withOne, addToast({ type: 'error', message: 'second' }));

    expect(state.toasts).toHaveLength(2);
    expect(state.toasts[0].message).toBe('first');
    expect(state.toasts[1].message).toBe('second');
  });

  it('removeToast removes the toast with the matching id', () => {
    const withOne = uiReducer(initialState, addToast({ type: 'success', message: 'a' }));
    const id = withOne.toasts[0].id;
    const state = uiReducer(withOne, removeToast(id));

    expect(state.toasts).toHaveLength(0);
  });

  it('removeToast with unknown id leaves toasts unchanged', () => {
    const withOne = uiReducer(initialState, addToast({ type: 'success', message: 'a' }));
    const state = uiReducer(withOne, removeToast('does-not-exist'));

    expect(state.toasts).toHaveLength(1);
    expect(state.toasts[0].message).toBe('a');
  });

  it('toggleSidebar flips isSidebarOpen', () => {
    const off = uiReducer(initialState, toggleSidebar());
    expect(off.isSidebarOpen).toBe(false);

    const on = uiReducer(off, toggleSidebar());
    expect(on.isSidebarOpen).toBe(true);
  });

  it('setSidebarOpen sets the exact value', () => {
    const closed = uiReducer(initialState, setSidebarOpen(false));
    expect(closed.isSidebarOpen).toBe(false);

    const opened = uiReducer(closed, setSidebarOpen(true));
    expect(opened.isSidebarOpen).toBe(true);
  });

  it('setTheme sets theme', () => {
    const dark = uiReducer(initialState, setTheme('dark'));
    expect(dark.theme).toBe('dark');

    const system = uiReducer(dark, setTheme('system'));
    expect(system.theme).toBe('system');
  });
});
