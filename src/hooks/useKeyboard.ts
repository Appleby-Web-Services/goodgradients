import { useEffect, useCallback } from 'react';

interface KeyboardShortcuts {
  onSearch?: () => void;
  onCopy?: () => void;
  onFavorite?: () => void;
  onNext?: () => void;
  onPrevious?: () => void;
  onToggleAnimation?: () => void;
}

export function useKeyboard(shortcuts: KeyboardShortcuts) {
  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      // Ignore if typing in an input
      const target = event.target as HTMLElement;
      if (
        target.tagName === 'INPUT' ||
        target.tagName === 'TEXTAREA' ||
        target.isContentEditable
      ) {
        // Escape leaves the field; every other key is typing
        if (event.key === 'Escape') target.blur();
        return;
      }

      /* Something else already handled this key. Radix dismisses its top
         layer (a popover, then the dialog) on Escape and marks the event, so
         Escape closes one layer at a time instead of the whole modal. */
      if (event.defaultPrevented) return;

      /* Space and Enter belong to whatever control has focus. A page-wide
         Space shortcut must not stop a focused button from being pressed. */
      const onControl =
        target.closest('button, a[href], select, summary, [role="button"]') !==
        null;

      // Prevent default for handled shortcuts
      const handled = (): void => {
        event.preventDefault();
        event.stopPropagation();
      };

      switch (event.key) {
        case '/':
          if (shortcuts.onSearch) {
            handled();
            shortcuts.onSearch();
          }
          break;
        case 'c':
          if (!event.metaKey && !event.ctrlKey && shortcuts.onCopy) {
            handled();
            shortcuts.onCopy();
          }
          break;
        case 'f':
          if (!event.metaKey && !event.ctrlKey && shortcuts.onFavorite) {
            handled();
            shortcuts.onFavorite();
          }
          break;
        case 'ArrowRight':
          if (shortcuts.onNext) {
            handled();
            shortcuts.onNext();
          }
          break;
        case 'ArrowLeft':
          if (shortcuts.onPrevious) {
            handled();
            shortcuts.onPrevious();
          }
          break;
        case ' ':
          if (!onControl && shortcuts.onToggleAnimation) {
            handled();
            shortcuts.onToggleAnimation();
          }
          break;
      }
    },
    [shortcuts]
  );

  useEffect(() => {
    document.addEventListener('keydown', handleKeyDown);
    return () => document.removeEventListener('keydown', handleKeyDown);
  }, [handleKeyDown]);
}

// Keyboard shortcut hints for display
export const KEYBOARD_SHORTCUTS = [
  { key: '/', description: 'Focus search' },
  { key: 'Esc', description: 'Close modal' },
  { key: 'c', description: 'Copy CSS' },
  { key: 'f', description: 'Toggle favorite' },
  { key: '←/→', description: 'Navigate gradients' },
  { key: 'Space', description: 'Toggle animation' },
] as const;
