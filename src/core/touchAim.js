// I685 (side patch 3): pure relative-drag touch-aim step (DOM-free, no three).
// (ddx, ddy) = accumulated pointer motion in px (clientX/clientY deltas; screen y grows
// DOWN). viewAz = the on-plane camera view azimuth (rad, from camViewAzimuth). The screen
// basis maps to the arena basis like cockpitThrust: screen-up (drag up -> -ddy) = forward
// (cos a, sin a); screen-right (ddx) = camera right (-sin a, cos a). sens = arena units
// per px (settings.touchAimSens, 0.05..0.5). out is written in place (no alloc):
// out = aimPt + rotate((ddx, -ddy), viewAz) * sens.
export function touchAimStep(aimPt, viewAz, ddx, ddy, sens, out) {
  const sa = Math.sin(viewAz), ca = Math.cos(viewAz);
  out.x = aimPt.x + (-sa * ddx - ca * ddy) * sens;
  out.y = aimPt.y + (ca * ddx - sa * ddy) * sens;
  return out;
}
