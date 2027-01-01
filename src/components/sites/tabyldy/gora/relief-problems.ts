import { TerrainError, type TerrainProblem } from "./terrain";

const NO_RELIEF =
  "Рельеф не загрузился. Проверьте интернет или пришлите маршрут нам, соберём превью сами.";
const PROBLEMS: Record<TerrainProblem, string> = {
  big: "Маршрут длиннее 200 км. Пришлите его нам, подберём кадр вручную.",
  rough: "На открытой карте у этой горы пробелы. Рельеф соберём вручную и пришлём превью.",
};

/** What to tell the visitor when `loadRelief` fails. */
export const reliefProblem = (error: unknown) =>
  error instanceof TerrainError ? PROBLEMS[error.problem] : NO_RELIEF;
