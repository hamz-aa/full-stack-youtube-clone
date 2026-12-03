import { useRef, useState } from "react";
import { useLocation } from "react-router-dom";
import api from "../api";
import { EmptyState } from "../components/State";
import Avatar from "../components/ui/Avatar";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { patchChannel } from "../hooks/useChannel";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { apiError, fieldErrors } from "../utils/format";
import "./pages.css";
import "./settings.css";
import "./upload.css";

const MAX_IMAGE = 5 * 1024 * 1024;

function Profile({ user }) {
  const { updateUser } = useAuth();
  const { notify } = useToast();
  const [name, setName] = useState(user.name);
  const [about, setAbout] = useState(user.about ?? "");
  const [file, setFile] = useState(null);
  const [fields, setFields] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState("");
  const fileInput = useRef(null);

  const pick = (e) => {
    const f = e.target.files[0];
    e.target.value = "";
    if (!f) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(f.type)) {
      setFields((x) => ({ ...x, image: "Use a JPG, PNG or WebP image" }));
    } else if (f.size > MAX_IMAGE) {
      setFields((x) => ({ ...x, image: "Pictures can be up to 5 MB" }));
    } else {
      setFields((x) => ({ ...x, image: undefined }));
      setFile(f);
      setPreview((old) => {
        if (old) URL.revokeObjectURL(old);
        return URL.createObjectURL(f);
      });
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    const trimmed = name.trim();
    if (trimmed.length < 3) next.name = "Name must be at least 3 characters";
    else if (!/^[A-Za-z0-9_.-]+$/.test(trimmed))
      next.name = "Use letters, numbers, _ . - only";
    setFields(next);
    setError("");
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const body = { name: trimmed, about: about.trim() };
      if (file) {
        const data = new FormData();
        data.append("file", file);
        body.imgKey = (await api.post("/uploads/image", data)).data.key;
      }
      const res = await api.put(`/users/${user._id}`, body);
      updateUser(res.data);
      patchChannel(user._id, {
        name: res.data.name,
        img: res.data.img,
        about: res.data.about,
      });
      setFile(null);
      notify("Profile saved");
    } catch (err) {
      const mapped = fieldErrors(err);
      // A taken name has no field path: show it on the name field.
      if (err.response?.status === 409) {
        mapped.name = "That name is already taken";
      }
      setFields({ ...mapped, image: mapped.imgKey });
      setError(
        err.response?.status === 409 ? "" : apiError(err, "Could not save")
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="settings__card" onSubmit={submit} noValidate>
      <h2 className="settings__title">Profile</h2>
      {error && (
        <p className="form-alert" role="alert">
          {error}
        </p>
      )}
      <div className="settings__avatar">
        <Avatar
          name={name || user.name}
          src={preview || user.img}
          size={72}
          self={!preview && !user.img}
        />
        <div className="field">
          <Button
            variant="outline"
            size="sm"
            onClick={() => fileInput.current?.click()}
          >
            Change picture
          </Button>
          <input
            ref={fileInput}
            type="file"
            hidden
            accept="image/jpeg,image/png,image/webp"
            aria-label="Upload a profile picture"
            onChange={pick}
          />
          {fields.image ? (
            <span className="field__error">{fields.image}</span>
          ) : (
            <span className="field__hint">JPG, PNG or WebP, up to 5 MB</span>
          )}
        </div>
      </div>
      <Field
        label="Display name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        error={fields.name}
        maxLength={30}
        autoComplete="username"
      />
      <Field
        label="About"
        multiline
        value={about}
        onChange={(e) => setAbout(e.target.value)}
        error={fields.about}
        maxLength={500}
        hint="Shown on your channel page"
      />
      <div>
        <Button type="submit" disabled={busy}>
          {busy ? "Saving…" : "Save profile"}
        </Button>
      </div>
    </form>
  );
}

function Password({ user }) {
  const { applySession } = useAuth();
  const { notify } = useToast();
  const empty = { current: "", next: "", confirm: "" };
  const [form, setForm] = useState(empty);
  const [fields, setFields] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => {
    setForm((f) => ({ ...f, [k]: e.target.value }));
    setFields((f) => ({ ...f, [k]: undefined }));
  };

  if (user.fromGoogle) {
    return (
      <section className="settings__card">
        <h2 className="settings__title">Password</h2>
        <p className="page__sub">
          This account signs in with Google, so it has no Kinora password.
        </p>
      </section>
    );
  }

  const submit = async (e) => {
    e.preventDefault();
    const next = {};
    if (!form.current) next.current = "Enter your current password";
    if (form.next.length < 8) next.next = "At least 8 characters";
    else if (!/[A-Za-z]/.test(form.next) || !/\d/.test(form.next))
      next.next = "Use at least one letter and one number";
    if (form.confirm !== form.next) next.confirm = "Passwords do not match";
    setFields(next);
    setError("");
    if (Object.keys(next).length) return;

    setBusy(true);
    try {
      const res = await api.put(`/users/${user._id}/password`, {
        currentPassword: form.current,
        newPassword: form.next,
      });
      applySession(res.data);
      setForm(empty);
      notify("Password changed. Other devices were signed out.");
    } catch (err) {
      const mapped = fieldErrors(err);
      setFields({
        current: mapped.currentPassword,
        next: mapped.newPassword,
      });
      if (!mapped.currentPassword && !mapped.newPassword) {
        setError(apiError(err, "Could not change your password"));
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="settings__card" onSubmit={submit} noValidate>
      <h2 className="settings__title">Password</h2>
      {error && (
        <p className="form-alert" role="alert">
          {error}
        </p>
      )}
      <Field
        label="Current password"
        type="password"
        autoComplete="current-password"
        value={form.current}
        onChange={set("current")}
        error={fields.current}
      />
      <Field
        label="New password"
        type="password"
        autoComplete="new-password"
        value={form.next}
        onChange={set("next")}
        error={fields.next}
        hint="At least 8 characters, with a letter and a number"
      />
      <Field
        label="Confirm new password"
        type="password"
        autoComplete="new-password"
        value={form.confirm}
        onChange={set("confirm")}
        error={fields.confirm}
      />
      <div>
        <Button type="submit" disabled={busy}>
          {busy ? "Changing…" : "Change password"}
        </Button>
      </div>
    </form>
  );
}

export default function Settings() {
  useDocumentTitle("Settings");
  const { user, status } = useAuth();
  const location = useLocation();

  if (status === "ready" && !user) {
    return (
      <div className="page">
        <EmptyState
          heading="h1"
          icon="settings"
          title="Sign in to open settings"
          action={
            <Button to="/signin" state={{ from: location.pathname }}>
              Sign in
            </Button>
          }
        />
      </div>
    );
  }
  if (!user) return null;

  return (
    <div className="page page--narrow">
      <h1 className="page__title">Settings</h1>
      <div className="settings">
        <Profile user={user} />
        <Password user={user} />
      </div>
    </div>
  );
}
