import React from "react";
import { McUiProvider, PixelCursorOverlay, PixelToastProvider } from "./lib";
import { VideoRenderHarness } from "./workbench/VideoRenderHarness";
import { WorkbenchShell } from "./workbench/WorkbenchShell";

export const App: React.FC = () => {
  const isVideoRenderMode =
    typeof window !== "undefined" &&
    new URLSearchParams(window.location.search).get("video-render") === "1";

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
