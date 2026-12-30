import React, { useEffect, useState } from "react";
import { McUiProvider, PixelCursorOverlay, PixelToastProvider } from "./lib";
import { VoxelDirectorStudio } from "./studio/VoxelDirectorStudio";
import { VideoRenderHarness } from "./workbench/VideoRenderHarness";
import { WorkbenchShell } from "./workbench/WorkbenchShell";

function detectStandaloneStudioRoute(): boolean {
  if (typeof window === "undefined") return false;
  const params = new URLSearchParams(window.location.search);
  return (
    params.get("studio") === "1" ||
    window.location.pathname.endsWith("/studio") ||
    window.location.hash === "#studio"
  );
}

export const App: React.FC = () => {
  const isVideoRenderMode =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("video-render") === "1";

  const [isStandaloneStudio, setIsStandaloneStudio] = useState<boolean>(detectStandaloneStudioRoute);

  useEffect(() => {
    const syncRoute = () => setIsStandaloneStudio(detectStandaloneStudioRoute());
    window.addEventListener("hashchange", syncRoute);
    window.addEventListener("popstate", syncRoute);
    return () => {
      window.removeEventListener("hashchange", syncRoute);
      window.removeEventListener("popstate", syncRoute);
    };
  }, []);

  if (isVideoRenderMode) {
    return (
      <McUiProvider
        preset="video"
        syncDocumentRoot={false}
        defaultSoundEnabled={false}
        assetBaseUrl={import.meta.env.BASE_URL}
      >
        <VideoRenderHarness />
      </McUiProvider>
    );
  }

  if (isStandaloneStudio) {
    return (
      <McUiProvider
        defaultTheme="dawn"
        defaultSoundEnabled={true}
        assetBaseUrl={import.meta.env.BASE_URL}
      >
        <PixelToastProvider position="top-right" offsetTop={60}>
          <VoxelDirectorStudio />
        </PixelToastProvider>
      </McUiProvider>
    );
  }

  return (
    <McUiProvider
      defaultTheme="dawn"
      defaultSoundEnabled={true}
      assetBaseUrl={import.meta.env.BASE_URL}
    >
      <PixelToastProvider position="top-right" offsetTop={72}>
        <PixelCursorOverlay />
        <WorkbenchShell />
      </PixelToastProvider>
    </McUiProvider>
  );
};

export default App;
