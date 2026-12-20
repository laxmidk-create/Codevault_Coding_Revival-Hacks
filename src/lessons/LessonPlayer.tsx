import React, { useMemo, useRef, useState } from "react";
import { Player, type PlayerRef } from "@remotion/player";
import type { UniversalLesson } from "./types";
import LessonComposition from "./LessonComposition";

interface Props { lesson: UniversalLesson }

const LessonPlayer: React.FC<Props> = ({ lesson }) => {
  const playerRef = useRef<PlayerRef>(null);
  const [activeScene, setActiveScene] = useState(0);

  const sceneStarts = useMemo(() => {
    let frame = 0;
    return lesson.scenes.map(scene => {
      const start = frame;
      frame += Math.max(1, Math.floor(scene.durationInFrames || 90));
      return start;
    });
  }, [lesson.scenes]);

  const totalFrames = useMemo(() => lesson.scenes.reduce(
    (sum, scene) => sum + Math.max(1, Math.floor(scene.durationInFrames || 90)), 0
  ), [lesson.scenes]);

  const goToScene = (index: number) => {
    if (index < 0 || index >= lesson.scenes.length) return;
    setActiveScene(index);
    playerRef.current?.seekTo(sceneStarts[index]);
    playerRef.current?.play();
  };

  const replay = () => {
    setActiveScene(0);
    playerRef.current?.seekTo(0);
    playerRef.current?.play();
  };

  if (!lesson.scenes.length) return <p style={{ color: "#BBD7FF" }}>No lesson scenes available.</p>;

  return <div style={{ background: "#07132F", color: "#fff", padding: 22, borderRadius: 16, width: "100%", boxSizing: "border-box" }}>
    <div style={{ width: "100%", overflow: "hidden", borderRadius: 12, border: "1px solid #075BFF" }}>
      <Player
        ref={playerRef}
        component={LessonComposition}
        inputProps={{ lesson }}
        durationInFrames={Math.max(1, totalFrames)}
        compositionWidth={1280}
        compositionHeight={720}
        fps={30}
        controls
        clickToPlay
        style={{ width: "100%", aspectRatio: "16 / 9" }}
      />
    </div>

    <div style={{ marginTop: 18 }}>
      <p style={{ color: "#00CFFF", fontWeight: 700, marginBottom: 10 }}>LESSON SCENES</p>
      <div style={{ display: "flex", flexWrap: "wrap", gap: 9 }}>
        {lesson.scenes.map((scene, index) => <button key={scene.id} onClick={() => goToScene(index)} style={{
          background: activeScene === index ? "#075BFF" : "#14264B", color: "#fff",
          border: activeScene === index ? "1px solid #00CFFF" : "1px solid #29466F",
          padding: "10px 13px", borderRadius: 8, cursor: "pointer"
        }}>{index + 1}. {scene.title}</button>)}
      </div>
    </div>
    <div style={{ display: "flex", flexWrap: "wrap", gap: 10, marginTop: 18 }}>
      <button onClick={() => goToScene(activeScene - 1)} disabled={activeScene === 0}>← Previous</button>
      <button onClick={() => goToScene(activeScene + 1)} disabled={activeScene === lesson.scenes.length - 1}>Next →</button>
      <button onClick={replay}>↻ Replay lesson</button>
    </div>
    <p style={{ color: "#BBD7FF", fontSize: 13 }}>Scene {activeScene + 1} of {lesson.scenes.length}</p>
  </div>;
};

export default LessonPlayer;
