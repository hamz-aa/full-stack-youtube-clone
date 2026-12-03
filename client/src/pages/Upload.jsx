import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../api";
import { EmptyState } from "../components/State";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import Icon from "../components/ui/Icon";
import Progress from "../components/ui/Progress";
import { useAuth } from "../context/AuthContext";
import useDocumentTitle from "../hooks/useDocumentTitle";
import {
  apiError,
  fieldErrors,
  formatDuration,
  parseTags,
} from "../utils/format";
import { formatBytes, inspectVideo } from "../utils/media";
import "./auth.css";
import "./upload.css";

const MAX_VIDEO = 200 * 1024 * 1024;
const MAX_IMAGE = 5 * 1024 * 1024;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

// Drag-and-drop area that also works as a plain file button (keyboard too).
function Dropzone({ onFile, error, children }) {
  const [over, setOver] = useState(false);
  const input = useRef(null);
  const open = () => input.current?.click();
  return (
    <div className="field">
      <div
        className={`drop ${over ? "drop--over" : ""} ${error ? "drop--error" : ""}`}
        role="button"
        tabIndex={0}
        aria-label="Choose a video file"
        aria-invalid={error ? "true" : undefined}
        onClick={open}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            open();
          }
        }}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          const file = e.dataTransfer.files[0];
          if (file) onFile(file);
        }}
      >
        <input
          ref={input}
          type="file"
          hidden
          accept="video/mp4,video/webm,video/ogg"
          tabIndex={-1}
          onChange={(e) => {
            const file = e.target.files[0];
            if (file) onFile(file);
            e.target.value = "";
          }}
        />
        {children}
      </div>
      {error && <span className="field__error">{error}</span>}
    </div>
  );
}

export default function Upload() {
  useDocumentTitle("Upload");
  const { user, status } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ title: "", description: "", tags: "" });
  const [video, setVideo] = useState(null);
  const [meta, setMeta] = useState(null); // { duration, frame }
  const [custom, setCustom] = useState(null); // chosen thumbnail file
  const [preview, setPreview] = useState("");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState("");
  const [fields, setFields] = useState({});
  const [busy, setBusy] = useState(false);
  const abort = useRef(null);
  const thumbInput = useRef(null);

  // Thumbnail preview: the chosen image, else the detected first frame.
  const thumbSource = custom ?? meta?.frame ?? null;
  useEffect(() => {
    if (!thumbSource) return undefined;
    const url = URL.createObjectURL(thumbSource);
    // Derived from the selected file; the URL is revoked on change.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setPreview(url);
    return () => {
      URL.revokeObjectURL(url);
      setPreview("");
    };
  }, [thumbSource]);

  useEffect(() => () => abort.current?.abort(), []);

  const set = (key) => (e) => {
    setForm((f) => ({ ...f, [key]: e.target.value }));
    setFields((f) => ({ ...f, [key]: undefined }));
  };

  if (status === "ready" && !user) {
    return (
      <div className="page">
        <EmptyState
          heading="h1"
          icon="upload"
          title="Sign in to upload"
          text="You need an account to share videos on Kinora."
          action={
            <Button to="/signin" state={{ from: location.pathname }}>
              Sign in
            </Button>
          }
        />
      </div>
    );
  }

  const pickVideo = async (file) => {
    if (!file.type.startsWith("video/")) {
      setFields((f) => ({ ...f, video: "That is not a video file" }));
      return;
    }
    if (file.size > MAX_VIDEO) {
      setFields((f) => ({
        ...f,
        video: `Videos can be up to ${formatBytes(MAX_VIDEO)} (this one is ${formatBytes(file.size)})`,
      }));
      return;
    }
    setFields((f) => ({ ...f, video: undefined, image: undefined }));
    setVideo(file);
    setMeta(null);
    setCustom(null);
    setForm((f) => ({
      ...f,
      title: f.title || file.name.replace(/\.[^.]+$/, "").slice(0, 150),
    }));
    setMeta(await inspectVideo(file));
  };

  const pickImage = (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      setFields((f) => ({ ...f, image: "Use a JPG, PNG or WebP image" }));
    } else if (file.size > MAX_IMAGE) {
      setFields((f) => ({
        ...f,
        image: `Thumbnails can be up to ${formatBytes(MAX_IMAGE)}`,
      }));
    } else {
      setFields((f) => ({ ...f, image: undefined }));
      setCustom(file);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.title.trim()) next.title = "Add a title";
    if (!form.description.trim()) next.description = "Add a description";
    if (!video) next.video = "Choose a video file";
    else if (!thumbSource) {
      next.image =
        "We could not read a frame from this video. Choose a thumbnail image.";
    }
    setFields(next);
    setError("");
    if (Object.keys(next).length) return;

    setBusy(true);
    setProgress(0);
    const controller = new AbortController();
    abort.current = controller;
    const send = (kind, file, from, to) => {
      const body = new FormData();
      body.append("file", file);
      return api
        .post(`/uploads/${kind}`, body, {
          signal: controller.signal,
          onUploadProgress: (ev) =>
            ev.total &&
            setProgress(from + (ev.loaded / ev.total) * (to - from)),
        })
        .then((r) => r.data);
    };

    try {
      const videoFile = await send("video", video, 0, 92);
      const thumb =
        custom ??
        new File([meta.frame], "thumbnail.jpg", { type: "image/jpeg" });
      const image = await send("image", thumb, 92, 100);
      const res = await api.post("/videos", {
        title: form.title.trim(),
        description: form.description.trim(),
        tags: parseTags(form.tags),
        videoKey: videoFile.key,
        imgKey: image.key,
        ...(meta?.duration ? { duration: meta.duration } : {}),
      });
      navigate(`/video/${res.data._id}`);
    } catch (err) {
      if (controller.signal.aborted) return;
      const mapped = fieldErrors(err);
      setFields({
        ...mapped,
        video: mapped.videoKey,
        image: mapped.imgKey,
      });
      setError(apiError(err, "Upload failed"));
      setBusy(false);
    }
  };

  const cancel = () => {
    abort.current?.abort();
    setBusy(false);
    setProgress(0);
  };

  return (
    <div className="page page--narrow">
      <header>
        <h1 className="page__title">Upload a video</h1>
        <p className="page__sub">Share something worth the big screen.</p>
      </header>

      <form className="upload" onSubmit={submit} noValidate>
        {error && (
          <p className="form-alert" role="alert">
            {error}
          </p>
        )}

        <Dropzone onFile={pickVideo} error={fields.video}>
          {video ? (
            <span className="drop__file">
              <Icon name="film" size={28} />
              <span className="drop__name">{video.name}</span>
              <span className="drop__meta">
                {formatBytes(video.size)}
                {meta?.duration ? ` · ${formatDuration(meta.duration)}` : ""}
                {" · click or drop to replace"}
              </span>
            </span>
          ) : (
            <span className="drop__file">
              <Icon name="upload" size={32} />
              <span className="drop__name">Drag a video here, or browse</span>
              <span className="drop__meta">
                MP4, WebM or Ogg, up to {formatBytes(MAX_VIDEO)}
              </span>
            </span>
          )}
        </Dropzone>

        <div className="upload__cols">
          <div className="upload__fields">
            <Field
              label="Title"
              value={form.title}
              onChange={set("title")}
              error={fields.title}
              maxLength={150}
            />
            <Field
              label="Description"
              multiline
              value={form.description}
              onChange={set("description")}
              error={fields.description}
              maxLength={5000}
            />
            <Field
              label="Tags"
              value={form.tags}
              onChange={set("tags")}
              error={fields.tags}
              hint="Separate with commas, for example: film, music"
            />
          </div>

          <div className="upload__thumb">
            <span className="field__label">Thumbnail</span>
            <div className="upload__preview">
              {preview ? (
                <img src={preview} alt="Thumbnail preview" />
              ) : (
                <span>
                  {video && !meta
                    ? "Reading video…"
                    : "Choose a video to see a preview"}
                </span>
              )}
            </div>
            <div className="upload__thumb-actions">
              <Button
                variant="outline"
                size="sm"
                icon="plus"
                onClick={() => thumbInput.current?.click()}
              >
                {custom ? "Change image" : "Choose image"}
              </Button>
              <input
                ref={thumbInput}
                type="file"
                hidden
                accept="image/jpeg,image/png,image/webp"
                aria-label="Thumbnail image"
                onChange={pickImage}
              />
              {custom && (
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setCustom(null)}
                >
                  Use first frame
                </Button>
              )}
            </div>
            {fields.image ? (
              <span className="field__error">{fields.image}</span>
            ) : (
              <span className="field__hint">
                {custom
                  ? "Using your image."
                  : "Taken automatically from the video."}
              </span>
            )}
          </div>
        </div>

        {busy && (
          <div className="upload__progress">
            <Progress value={progress} label="Upload progress" />
            <span className="field__hint">
              Uploading… {Math.round(progress)}%
            </span>
          </div>
        )}

        <div className="upload__actions">
          <Button type="submit" size="lg" disabled={busy}>
            {busy ? "Uploading…" : "Publish video"}
          </Button>
          {busy && (
            <Button variant="outline" size="lg" onClick={cancel}>
              Cancel
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
