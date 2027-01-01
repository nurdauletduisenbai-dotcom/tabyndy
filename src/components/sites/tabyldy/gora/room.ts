type Vec3 = [number, number, number];

interface LightBox {
  color: string;
  brightness: number;
  size: Vec3;
  position: Vec3;
}

/** Camera and light measured from the photo, so the model sits on the table in it. Units are millimetres. */
export const room = {
  /** Width to height of the photo. */
  ratio: 2400 / 1350,
  /** Focal length as a share of the photo's width. */
  focal: 1400 / 1100,
  pitch: 17,
  eyeHeight: 372,
  /** Where the stone stands, relative to the point under the camera. */
  spot: { x: 74, z: -925 },
  sun: { direction: [-0.7, 0.4, -0.59] as Vec3, color: "#ffd9a6", intensity: 4.6, softness: 3 },
  shadow: { color: "#1d0c04", cast: 0.6, contact: 0.62 },
  ambient: 0.95,
  /** Glowing boxes that stand in for the walls, the window, the lamp, the table and the ceiling. */
  reflections: [
    { color: "#8a7866", brightness: 0.62, size: [20, 12, 20], position: [0, 2, 0] },
    { color: "#fff0d8", brightness: 9, size: [0.2, 5, 6], position: [-8, 3, -4] },
    { color: "#ffd9a8", brightness: 5, size: [1.2, 1.2, 1.2], position: [4, 2, -8] },
    { color: "#8a4f2c", brightness: 0.7, size: [18, 0.2, 18], position: [0, -2, 0] },
    { color: "#e9dccb", brightness: 1.5, size: [12, 0.2, 12], position: [0, 7, 2] },
  ] satisfies LightBox[],
};
