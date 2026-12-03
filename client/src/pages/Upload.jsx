import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../api";
import { EmptyState } from "../components/State";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import { useAuth } from "../context/AuthContext";
import { isFirebaseConfigured, uploadToStorage } from "../firebase";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { apiError, fieldErrors } from "../utils/format";
import "./auth.css";
import "./upload.css";

// Reads a video file's length in seconds without uploading it.
const readDuration = (file) =>
  new Promise((resolve) => {
    const el = document.createElement("video");
    const url = URL.createObjectURL(file);
    el.preload = "metadata";
    el.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(
        Number.isFinite(el.duration) ? Math.round(el.duration) : undefined
      );
    };
    el.onerror = () => resolve(undefined);
    el.src = url;
  });

export default function Upload() {
  useDocumentTitle("Upload");
  const { user, status } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ title: "", description: "", tags: "" });
  const [video, setVideo] = useState(null);
  const [image, setImage] = useState(null);
  const [progress, setProgress] = useState({ video: 0, image: 0 });
  const [error, setError] = useState("");
  const [fields, setFields] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));
  const disabled = !isFirebaseConfigured;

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

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.title.trim()) next.title = "Add a title";
    if (!form.description.trim()) next.description = "Add a description";
    if (!video) next.video = "Choose a video file";
    if (!image) next.image = "Choose a thumbnail image";
    setFields(next);
    setError("");
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const [duration, videoUrl, imgUrl] = await Promise.all([
        readDuration(video),
        uploadToStorage(video, (p) => setProgress((s) => ({ ...s, video: p }))),
        uploadToStorage(image, (p) => setProgress((s) => ({ ...s, image: p }))),
      ]);
      const tags = form.tags
        .split(",")
        .map((t) => t.trim().toLowerCase())
        .filter(Boolean);
      const res = await api.post("/videos", {
        title: form.title.trim(),
        description: form.description.trim(),
        videoUrl,
        imgUrl,
        tags,
        ...(duration ? { duration } : {}),
      });
      navigate(`/video/${res.data._id}`);
    } catch (err) {
      setFields(fieldErrors(err));
      setError(apiError(err, "Upload failed"));
      setBusy(false);
    }
  };

  return (
    <div className="page page--narrow">
      <header>
        <h1 className="page__title">Upload a video</h1>
        <p className="page__sub">Share something worth the big screen.</p>
      </header>

      {disabled && (
        <p className="form-alert" role="status">
          Uploading is turned off in this environment: file storage (Firebase)
          is not configured. You can look around, but publishing needs real
          storage keys.
        </p>
      )}

      <form className="upload" onSubmit={submit} noValidate>
        {error && (
          <p className="form-alert" role="alert">
            {error}
          </p>
        )}
        <Field
          label="Title"
          value={form.title}
          onChange={set("title")}
          error={fields.title}
          disabled={disabled}
          maxLength={150}
        />
        <Field
          label="Description"
          multiline
          value={form.description}
          onChange={set("description")}
          error={fields.description}
          disabled={disabled}
        />
        <Field
          label="Tags"
          value={form.tags}
          onChange={set("tags")}
          hint="Separate with commas, for example: film, music"
          disabled={disabled}
        />
        <div className="upload__files">
          <Field
            label="Video file"
            type="file"
            accept="video/*"
            onChange={(e) => setVideo(e.target.files[0] ?? null)}
            error={fields.video}
            disabled={disabled}
            hint={busy ? `Uploading: ${progress.video}%` : undefined}
          />
          <Field
            label="Thumbnail image"
            type="file"
            accept="image/*"
            onChange={(e) => setImage(e.target.files[0] ?? null)}
            error={fields.image}
            disabled={disabled}
            hint={busy ? `Uploading: ${progress.image}%` : undefined}
          />
        </div>
        <div>
          <Button type="submit" size="lg" disabled={disabled || busy}>
            {busy ? "Uploading…" : "Publish video"}
          </Button>
        </div>
      </form>
    </div>
  );
}
