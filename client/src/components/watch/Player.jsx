import { useCallback, useEffect, useRef, useState } from "react";
import { formatDuration } from "../../utils/format";
import Icon from "../ui/Icon";

const SEEK_STEP = 5;

export default function Player({ src, poster, title }) {
  const box = useRef(null);
  const video = useRef(null);
  const bar = useRef(null);
  const hideTimer = useRef();
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [buffered, setBuffered] = useState(0);
  const [muted, setMuted] = useState(false);
  const [quality, setQuality] = useState("");
  const [fullscreen, setFullscreen] = useState(false);
  const [failed, setFailed] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [showControls, setShowControls] = useState(true);

  const wake = useCallback(() => {
    setShowControls(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setShowControls(false), 2800);
  }, []);

  useEffect(() => () => clearTimeout(hideTimer.current), []);

  useEffect(() => {
    const onChange = () =>
      setFullscreen(document.fullscreenElement === box.current);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  const toggle = () => {
    const v = video.current;
    if (!v) return;
    if (v.paused) v.play().catch(() => setFailed(true));
    else v.pause();
  };

  const seekTo = (seconds) => {
    const v = video.current;
    if (!v || !duration) return;
    v.currentTime = Math.min(Math.max(seconds, 0), duration);
    setTime(v.currentTime);
  };

  const seekFromPointer = (e) => {
    const rect = bar.current.getBoundingClientRect();
    seekTo(((e.clientX - rect.left) / rect.width) * duration);
  };

  const toggleFullscreen = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else box.current?.requestFullscreen?.();
  };

  const toggleMute = () => {
    const v = video.current;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const onBoxKey = (e) => {
    // Shortcuts only when the player itself is focused, so buttons keep their own keys.
    if (e.target !== box.current) return;
    if (e.key === " " || e.key === "k") {
      e.preventDefault();
      toggle();
    } else if (e.key === "f") toggleFullscreen();
    else if (e.key === "m") toggleMute();
    else if (e.key === "ArrowRight") seekTo(time + SEEK_STEP);
    else if (e.key === "ArrowLeft") seekTo(time - SEEK_STEP);
  };

  const onSliderKey = (e) => {
    const keys = {
      ArrowRight: time + SEEK_STEP,
      ArrowUp: time + SEEK_STEP,
      ArrowLeft: time - SEEK_STEP,
      ArrowDown: time - SEEK_STEP,
      Home: 0,
      End: duration,
    };
    if (e.key in keys) {
      e.preventDefault();
      seekTo(keys[e.key]);
    }
  };

  const progress = duration ? (time / duration) * 100 : 0;
  const controlsVisible = showControls || !playing;

  return (
    <div
      ref={box}
      className={`player ${controlsVisible ? "" : "player--idle"}`}
      tabIndex={0}
      role="group"
      aria-label={`Video player: ${title}`}
      onKeyDown={onBoxKey}
      onPointerMove={wake}
      onFocus={wake}
    >
      <video
        ref={video}
        className="player__video"
        src={src}
        poster={poster}
        preload="metadata"
        playsInline
        onClick={toggle}
        onDoubleClick={toggleFullscreen}
        onPlay={() => {
          setPlaying(true);
          wake();
        }}
        onPause={() => setPlaying(false)}
        onWaiting={() => setWaiting(true)}
        onPlaying={() => setWaiting(false)}
        onLoadedMetadata={(e) => {
          setDuration(e.currentTarget.duration);
          if (e.currentTarget.videoHeight)
            setQuality(`${e.currentTarget.videoHeight}p`);
        }}
        onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
        onProgress={(e) => {
          const v = e.currentTarget;
          if (v.buffered.length && v.duration) {
            setBuffered(
              (v.buffered.end(v.buffered.length - 1) / v.duration) * 100
            );
          }
        }}
        onError={() => setFailed(true)}
      />

      {failed && (
        <div className="player__error" role="alert">
          <Icon name="alert" size={28} />
          This video could not be played.
        </div>
      )}
      {waiting && playing && !failed && (
        <div className="player__wait" role="status">
          Buffering…
        </div>
      )}

      {!playing && !failed && (
        <button
          type="button"
          className="player__big btn"
          aria-label="Play video"
          onClick={toggle}
        >
          <Icon name="play" size={34} />
        </button>
      )}

      <div className="player__controls">
        <div
          ref={bar}
          className="player__bar"
          role="slider"
          tabIndex={0}
          aria-label="Seek"
          aria-valuemin={0}
          aria-valuemax={Math.round(duration) || 0}
          aria-valuenow={Math.round(time)}
          aria-valuetext={`${formatDuration(time)} of ${formatDuration(duration)}`}
          onKeyDown={onSliderKey}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            seekFromPointer(e);
          }}
          onPointerMove={(e) => e.buttons === 1 && seekFromPointer(e)}
        >
          <div className="player__buffer" style={{ width: `${buffered}%` }} />
          <div className="player__fill" style={{ width: `${progress}%` }} />
          <div className="player__thumb" style={{ left: `${progress}%` }} />
        </div>
        <div className="player__row">
          <button
            type="button"
            className="player__btn"
            aria-label={playing ? "Pause" : "Play"}
            onClick={toggle}
          >
            <Icon name={playing ? "pause" : "play"} size={20} />
          </button>
          <button
            type="button"
            className="player__btn"
            aria-label={muted ? "Unmute" : "Mute"}
            aria-pressed={muted}
            onClick={toggleMute}
          >
            <Icon name={muted ? "mute" : "volume"} size={20} />
          </button>
          <span className="player__time">
            {formatDuration(time)} / {formatDuration(duration)}
          </span>
          <span className="player__spacer" />
          {quality && <span className="player__quality">{quality}</span>}
          <button
            type="button"
            className="player__btn"
            aria-label={fullscreen ? "Exit fullscreen" : "Fullscreen"}
            onClick={toggleFullscreen}
          >
            <Icon name="fullscreen" size={20} />
          </button>
        </div>
      </div>
    </div>
  );
}
