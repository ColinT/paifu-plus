import { Color } from 'playcanvas';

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
  const hue = ((hueDegrees % 360) + 360) % 360;
  const chroma = valueFraction * saturationFraction;
  const huePrime = hue / 60;
  const secondLargestComponent = chroma * (1 - Math.abs((huePrime % 2) - 1));
  let red = 0;
  let green = 0;
  let blue = 0;
  if (huePrime < 1) {
    red = chroma;
    green = secondLargestComponent;
  } else if (huePrime < 2) {
    red = secondLargestComponent;
    green = chroma;
  } else if (huePrime < 3) {
    green = chroma;
    blue = secondLargestComponent;
  } else if (huePrime < 4) {
    green = secondLargestComponent;
    blue = chroma;
  } else if (huePrime < 5) {
    red = secondLargestComponent;
    blue = chroma;
  } else {
    red = chroma;
    blue = secondLargestComponent;
  }
  const valueMatch = valueFraction - chroma;
  return new Color(red + valueMatch, green + valueMatch, blue + valueMatch);
}
