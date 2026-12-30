import { createContext, useContext } from "react";
import type { KinematicWaypoint } from "./kinematics";
import type { SceneDirectorOverride } from "./patchProtocol";

export interface DirectorSceneContextValue {
  sceneId: string;
  sceneStartFrame: number;
  sceneDurationFrames: number;
  override?: SceneDirectorOverride;
  onReportWaypoints?: (sceneId: string, waypoints: KinematicWaypoint[]) => void;
}

const DirectorSceneContext = createContext<DirectorSceneContextValue | null>(null);

export const DirectorSceneProvider = DirectorSceneContext.Provider;

export function useDirectorScene(): DirectorSceneContextValue | null {
  return useContext(DirectorSceneContext);
}
