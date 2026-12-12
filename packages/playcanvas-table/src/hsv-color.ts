import { Color } from 'playcanvas';

/** Full hue wheel, in degrees — one trip around red → yellow → green → cyan → blue → magenta → red. */
const HUE_WHEEL_DEGREES = 360;

/** Hue wheel split into six 60°-wide sextants (red→yellow, yellow→green, …, magenta→red). */
const HUE_SEXTANT_COUNT = 6;
const DEGREES_PER_HUE_SEXTANT = HUE_WHEEL_DEGREES / HUE_SEXTANT_COUNT;

/** Sextant index (`Math.floor(huePrime)`) for each 60°-wide span of the hue wheel. */
const HUE_SEXTANT_RED_TO_YELLOW = 0;
const HUE_SEXTANT_YELLOW_TO_GREEN = 1;
const HUE_SEXTANT_GREEN_TO_CYAN = 2;
const HUE_SEXTANT_CYAN_TO_BLUE = 3;
const HUE_SEXTANT_BLUE_TO_MAGENTA = 4;
const HUE_SEXTANT_MAGENTA_TO_RED = 5;

type RgbFractions = { readonly red: number; readonly green: number; readonly blue: number };

/**
 * Chroma-only red/green/blue components for one hue sextant: `chroma` is the largest component,
 * `secondLargestComponent` is whichever component is rising or falling toward it, and the
 * remaining component is zero. See {@link getRgbColorFromHsv}.
 */
function getRgbFractionsForHueSextant(
  sextant: number,
  chroma: number,
  secondLargestComponent: number,
): RgbFractions {
  switch (sextant) {
    case HUE_SEXTANT_RED_TO_YELLOW:
      return { red: chroma, green: secondLargestComponent, blue: 0 };
    case HUE_SEXTANT_YELLOW_TO_GREEN:
      return { red: secondLargestComponent, green: chroma, blue: 0 };
    case HUE_SEXTANT_GREEN_TO_CYAN:
      return { red: 0, green: chroma, blue: secondLargestComponent };
    case HUE_SEXTANT_CYAN_TO_BLUE:
      return { red: 0, green: secondLargestComponent, blue: chroma };
    case HUE_SEXTANT_BLUE_TO_MAGENTA:
      return { red: secondLargestComponent, green: 0, blue: chroma };
    case HUE_SEXTANT_MAGENTA_TO_RED:
    default:
      return { red: chroma, green: 0, blue: secondLargestComponent };
  }
}

/**
 * Standard HSV-to-RGB conversion (hue in degrees, saturation and value as 0–1 fractions),
 * returning an opaque {@link Color}. Used by debug-tunable colors where dialing hue/saturation/
 * value with sliders is more intuitive than picking raw red/green/blue components.
 */
export function getRgbColorFromHsv(
  hueDegrees: number,
  saturationFraction: number,
  valueFraction: number,
): Color {
  const hue = ((hueDegrees % HUE_WHEEL_DEGREES) + HUE_WHEEL_DEGREES) % HUE_WHEEL_DEGREES;
  const chroma = valueFraction * saturationFraction;
  const huePrime = hue / DEGREES_PER_HUE_SEXTANT;
  const sextant = Math.min(Math.floor(huePrime), HUE_SEXTANT_MAGENTA_TO_RED);
  const sextantFractionalPart = huePrime % 2;
  const secondLargestComponent = chroma * (1 - Math.abs(sextantFractionalPart - 1));
  const { red, green, blue } = getRgbFractionsForHueSextant(
    sextant,
    chroma,
    secondLargestComponent,
  );
  const valueMatch = valueFraction - chroma;
  return new Color(red + valueMatch, green + valueMatch, blue + valueMatch);
}
