import peaksJson from "./peaks.json";

export type LonLat = [lon: number, lat: number];

export interface PeakFrame {
  lat: number;
  lon: number;
  /** Side of the square cut out of the map, in kilometres. */
  km: number;
  /** Which way the front wall of the model faces. */
  front: "N" | "S" | "E" | "W";
}

export interface Peak {
  id: string;
  name: string;
  short: string;
  chip?: string;
  ele: number;
  /** First engraved line. */
  l1: string;
  frame: PeakFrame;
  km?: number;
  route?: LonLat[];
}

export const peaks = peaksJson as unknown as Peak[];
