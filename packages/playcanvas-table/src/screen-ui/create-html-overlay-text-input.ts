import type { ElementComponent } from 'playcanvas';
import {
  SCREEN_UI_BUTTON_COLOR_HEX,
  SCREEN_UI_FONT_FAMILY,
  SCREEN_UI_JOIN_FIELD_BORDER_HEX,
  SCREEN_UI_TEXT_COLOR_HEX,
} from './screen-ui-dimensions.js';

/**
 * HTML input overlaid on the PlayCanvas canvas (see PlayCanvas UI text input tutorial).
 * Native keyboard, paste, and OS input behaviors apply to the DOM element.
 */
export type HtmlOverlayTextInputSetup = {
  readonly setValue: (value: string) => void;
  readonly getValue: () => string;
  readonly setVisible: (isVisible: boolean) => void;
  readonly syncPosition: () => void;
  readonly focus: () => void;
  readonly destroy: () => void;
};

export type HtmlOverlayTextInputOptions = {
  readonly canvas: HTMLCanvasElement;
  readonly anchorElement: ElementComponent;
  readonly maxLength: number;
  readonly placeholder: string;
  readonly onValueChange: (value: string) => void;
  readonly onSubmit: () => void;
};

function getSanitizedNumericInput(rawValue: string, maxLength: number): string {
  const digitsOnly = rawValue.replace(/\D/g, '');
  return digitsOnly.slice(0, maxLength);
}

function syncInputDomPosition(
  canvas: HTMLCanvasElement,
  anchorElement: ElementComponent,
  input: HTMLInputElement,
): void {
  const corners = anchorElement.canvasCorners;
  const canvasRect = canvas.getBoundingClientRect();
  const canvasClientWidth = canvas.clientWidth;
  const canvasClientHeight = canvas.clientHeight;
  if (canvasClientWidth <= 0 || canvasClientHeight <= 0) {
    return;
  }

  let minX = Number.POSITIVE_INFINITY;
  let minY = Number.POSITIVE_INFINITY;
  let maxX = Number.NEGATIVE_INFINITY;
  let maxY = Number.NEGATIVE_INFINITY;
  for (const corner of corners) {
    const clientX = canvasRect.left + (corner.x / canvasClientWidth) * canvasRect.width;
    const clientY = canvasRect.top + (corner.y / canvasClientHeight) * canvasRect.height;
    minX = Math.min(minX, clientX);
    minY = Math.min(minY, clientY);
    maxX = Math.max(maxX, clientX);
    maxY = Math.max(maxY, clientY);
  }

  input.style.left = `${minX}px`;
  input.style.top = `${minY}px`;
  input.style.width = `${Math.max(0, maxX - minX)}px`;
  input.style.height = `${Math.max(0, maxY - minY)}px`;
}

function createInputDom(): HTMLInputElement {
  const input = document.createElement('input');
  input.type = 'text';
  input.inputMode = 'numeric';
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.style.position = 'fixed';
  input.style.margin = '0';
  input.style.padding = '0 8px';
  input.style.boxSizing = 'border-box';
  input.style.zIndex = '1000';
  input.style.background = SCREEN_UI_BUTTON_COLOR_HEX;
  input.style.color = SCREEN_UI_TEXT_COLOR_HEX;
  input.style.border = `1px solid ${SCREEN_UI_JOIN_FIELD_BORDER_HEX}`;
  input.style.borderRadius = '4px';
  input.style.fontFamily = SCREEN_UI_FONT_FAMILY;
  input.style.fontSize = '18px';
  input.style.fontWeight = '600';
  input.style.textAlign = 'center';
  input.style.outline = 'none';
  return input;
}

export function createHtmlOverlayTextInput(
  options: HtmlOverlayTextInputOptions,
): HtmlOverlayTextInputSetup {
  const input = createInputDom();
  input.maxLength = options.maxLength;
  input.placeholder = options.placeholder;
  document.body.appendChild(input);

  const onInput = (): void => {
    const sanitized = getSanitizedNumericInput(input.value, options.maxLength);
    if (sanitized !== input.value) {
      input.value = sanitized;
    }
    options.onValueChange(sanitized);
  };

  input.addEventListener('input', onInput);

  const onKeyDown = (event: KeyboardEvent): void => {
    if (event.key !== 'Enter') {
      return;
    }
    event.preventDefault();
    options.onSubmit();
  };
  input.addEventListener('keydown', onKeyDown);

  const onWindowResize = (): void => {
    syncInputDomPosition(options.canvas, options.anchorElement, input);
  };
  window.addEventListener('resize', onWindowResize);

  return {
    setValue: (value: string) => {
      const sanitized = getSanitizedNumericInput(value, options.maxLength);
      input.value = sanitized;
    },
    getValue: () => input.value,
    setVisible: (isVisible: boolean) => {
      input.style.display = isVisible ? 'block' : 'none';
    },
    syncPosition: () => {
      syncInputDomPosition(options.canvas, options.anchorElement, input);
    },
    focus: () => {
      input.focus();
      input.select();
    },
    destroy: () => {
      window.removeEventListener('resize', onWindowResize);
      input.removeEventListener('input', onInput);
      input.removeEventListener('keydown', onKeyDown);
      input.remove();
    },
  };
}
