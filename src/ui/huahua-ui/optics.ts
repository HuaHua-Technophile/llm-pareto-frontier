/** One optical material. Only geometry and interaction vary by role. */
export const display = {
  refraction: 0.007,
  bevelDepth: 0.084,
  bevelWidth: 0.108,
  frost: 4.2,
  shadow: false,
  tilt: true,
  tiltFactor: 1.2,
  tiltEase: 500,
  magnify: 1.04,
  interaction: 'fluid',
  interactionStrength: 0.22,
  interactionRadius: 0.64,
  interactionViscosity: 0.5,
  reveal: 'none',
}
export const slim = {
  ...display,
  shadow: true,
  tilt: false,
  tiltFactor: 0,
  interaction: 'none',
}
export const shortcut = { ...display, tiltFactor: 1.5, tiltEase: 650 }
export const stable = { ...display, tilt: false, tiltFactor: 0.6, magnify: 1.02 }

// Fixed scroll panes never allocate liquidGL's full-screen tilt mirror.
// Keep the optical response small even on very wide or high-DPI screens.
export const viewportProfile = {
  ...stable, magnify: 1, refraction: 0.003, bevelDepth: 0.028, bevelWidth: 0.04,
  tiltFactor: 0.12, interactionStrength: 0.045, interactionRadius: 0.32,
}

export function glassTint(dark: boolean) {
  return dark ? 'rgba(0,0,0,0.32)' : 'rgba(255,255,255,0.32)'
}
