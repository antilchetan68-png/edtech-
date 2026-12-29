// Entry: every episode is one composition, 1920x1080. scripts/new_episode.mjs adds a line at each marker.
import React from "react";
import { Composition, registerRoot } from "remotion";
import { Turnaround } from "./sheets/Turnaround";
import { HeadTurns } from "./sheets/HeadTurns";
import { Episode as ExampleEpisode, FRAMES as EXAMPLE_FRAMES, EPISODE_FPS as EXAMPLE_FPS } from "./example/Episode";
// NEW IMPORTS

const Root: React.FC = () => (
  <>
    <Composition id="ExampleEpisode" component={ExampleEpisode} durationInFrames={EXAMPLE_FRAMES} fps={EXAMPLE_FPS} width={1920} height={1080} />
    {/* NEW COMPOSITIONS */}
    <Composition id="HeadTurns" component={HeadTurns} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={{ who: "you" }} />
    <Composition id="Turnaround" component={Turnaround} durationInFrames={1} fps={30} width={1920} height={1080} defaultProps={{ who: "you,olive" }} />
  </>
);
registerRoot(Root);
