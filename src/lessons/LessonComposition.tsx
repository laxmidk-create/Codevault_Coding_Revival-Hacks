import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, interpolate } from "remotion";
import type { UniversalLesson, LessonScene } from "./types";
import SceneRenderer from "./SceneRenderer";

interface Props { lesson: UniversalLesson }

const AnimatedScene: React.FC<{ scene: LessonScene }> = ({ scene }) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 12], [0, 1], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  const translateY = interpolate(frame, [0, 12], [22, 0], { extrapolateLeft: "clamp", extrapolateRight: "clamp" });
  return <AbsoluteFill style={{ backgroundColor: "#07132F", justifyContent: "center", alignItems: "center", padding: 38, boxSizing: "border-box", opacity, transform: `translateY(${translateY}px)` }}>
    <div style={{ width: "100%", maxWidth: 1100 }}><SceneRenderer scene={scene} /></div>
  </AbsoluteFill>;
};

const LessonComposition: React.FC<Props> = ({ lesson }) => {
  let startFrame = 0;
  return <AbsoluteFill style={{ backgroundColor: "#07132F" }}>
    {lesson.scenes.map(scene => {
      const duration = Math.max(1, Math.floor(scene.durationInFrames || 90));
      const currentStart = startFrame;
      startFrame += duration;
      return <Sequence key={scene.id} from={currentStart} durationInFrames={duration} name={scene.title}>
        <AnimatedScene scene={scene} />
      </Sequence>;
    })}
  </AbsoluteFill>;
};

export default LessonComposition;
