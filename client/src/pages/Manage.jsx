import { useState } from "react";
import { useLocation } from "react-router-dom";
import api from "../api";
import { EmptyState } from "../components/State";
import Button from "../components/ui/Button";
import Dialog from "../components/ui/Dialog";
import Field from "../components/ui/Field";
import IconButton from "../components/ui/IconButton";
import VideoGrid from "../components/video/VideoGrid";
import VideoRow from "../components/video/VideoRow";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import useDocumentTitle from "../hooks/useDocumentTitle";
import useFeed from "../hooks/useFeed";
import { apiError, fieldErrors, parseTags } from "../utils/format";
import "./pages.css";
import "./upload.css";

function EditDialog({ video, onClose, onSaved }) {
  const [form, setForm] = useState({
    title: video.title,
    description: video.description,
    tags: (video.tags ?? []).join(", "),
  });
  const [image, setImage] = useState(null);
  const [fields, setFields] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setFields((f) => ({ ...f, [k]: undefined }));
  };

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.title.trim()) next.title = "Add a title";
    if (!form.description.trim()) next.description = "Add a description";
    setFields(next);
    if (Object.keys(next).length) return;
    setBusy(true);
    setError("");
    try {
      const body = {
        title: form.title.trim(),
        description: form.description.trim(),
        tags: parseTags(form.tags),
      };
      if (image) {
        const data = new FormData();
        data.append("file", image);
        body.imgKey = (await api.post("/uploads/image", data)).data.key;
      }
      const res = await api.put(`/videos/${video._id}`, body);
      onSaved(res.data);
    } catch (err) {
      const mapped = fieldErrors(err);
      setFields({ ...mapped, image: mapped.imgKey });
      setError(apiError(err, "Could not save your changes"));
      setBusy(false);
    }
  };

  return (
    <Dialog title="Edit video" onClose={onClose} labelledBy="edit-title">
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
          hint="Separate with commas"
        />
        <Field
          label="Replace thumbnail"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={(e) => setImage(e.target.files[0] ?? null)}
          error={fields.image}
          hint="Optional. JPG, PNG or WebP."
        />
        <div className="dialog__actions">
          <Button variant="ghost" onClick={onClose} disabled={busy}>
            Cancel
          </Button>
          <Button type="submit" disabled={busy}>
            {busy ? "Saving…" : "Save changes"}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}

function DeleteDialog({ video, onClose, onConfirm, busy }) {
  return (
    <Dialog title="Delete this video?" onClose={onClose} labelledBy="del-title">
      <p>
        “{video.title}” will be removed together with its comments and stored
        files. This cannot be undone.
      </p>
      <div className="dialog__actions">
        <Button variant="ghost" onClick={onClose} disabled={busy}>
          Cancel
        </Button>
        <Button variant="danger" onClick={onConfirm} disabled={busy}>
          {busy ? "Deleting…" : "Delete video"}
        </Button>
      </div>
    </Dialog>
  );
}

export default function Manage() {
  useDocumentTitle("Manage videos");
  const { user, status } = useAuth();
  const { notify } = useToast();
  const location = useLocation();
  const [editing, setEditing] = useState(null);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);
  const feed = useFeed(
    (page, limit) =>
      user
        ? api
            .get("/videos/mine", { params: { page, limit } })
            .then((r) => r.data)
        : Promise.resolve([]),
    user?._id ?? "guest",
    10
  );

  const confirmDelete = async () => {
    const video = deleting;
    setBusy(true);
    try {
      await api.delete(`/videos/${video._id}`);
      feed.mutate((items) => items.filter((v) => v._id !== video._id));
      notify("Video deleted");
      setDeleting(null);
    } catch (err) {
      notify(apiError(err, "Could not delete the video."));
    } finally {
      setBusy(false);
    }
  };

  if (status === "ready" && !user) {
    return (
      <div className="page">
        <EmptyState
          heading="h1"
          icon="grid"
          title="Sign in to manage your videos"
          action={
            <Button to="/signin" state={{ from: location.pathname }}>
              Sign in
            </Button>
          }
        />
      </div>
    );
  }

  return (
    <div className="page page--narrow">
      <div className="page__head">
        <h1 className="page__title">Manage videos</h1>
        <Button to="/upload" icon="plus">
          Upload
        </Button>
      </div>
      <VideoGrid
        feed={status === "loading" ? { ...feed, status: "loading" } : feed}
        rows
        renderItem={(video) => (
          <div className="item" key={video._id}>
            <VideoRow video={video} />
            <div className="item__actions">
              <IconButton
                icon="edit"
                variant="ghost"
                label={`Edit ${video.title}`}
                onClick={() => setEditing(video)}
              />
              <IconButton
                icon="trash"
                variant="ghost"
                label={`Delete ${video.title}`}
                onClick={() => setDeleting(video)}
              />
            </div>
          </div>
        )}
        empty={
          <EmptyState
            icon="film"
            title="You have not uploaded anything yet"
            text="Videos you publish can be edited or deleted from here."
            action={
              <Button to="/upload" icon="plus">
                Upload a video
              </Button>
            }
          />
        }
      />
      {editing && (
        <EditDialog
          video={editing}
          onClose={() => setEditing(null)}
          onSaved={(updated) => {
            feed.mutate((items) =>
              items.map((v) => (v._id === updated._id ? updated : v))
            );
            setEditing(null);
            notify("Changes saved");
          }}
        />
      )}
      {deleting && (
        <DeleteDialog
          video={deleting}
          busy={busy}
          onClose={() => !busy && setDeleting(null)}
          onConfirm={confirmDelete}
        />
      )}
    </div>
  );
}
