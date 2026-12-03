import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import { useAuth } from "../context/AuthContext";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { apiError, fieldErrors } from "../utils/format";
import AuthLayout from "./AuthLayout";
import GoogleButton from "./GoogleButton";

export default function SignUp() {
  useDocumentTitle("Create account");
  const { signUp, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from ?? "/";
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [error, setError] = useState("");
  const [fields, setFields] = useState({});
  const [busy, setBusy] = useState(false);

  const set = (key) => (e) => setForm((f) => ({ ...f, [key]: e.target.value }));

  const run = async (action) => {
    setError("");
    setFields({});
    setBusy(true);
    try {
      await action();
      navigate(from, { replace: true });
    } catch (err) {
      setFields(fieldErrors(err));
      setError(apiError(err, "Could not create your account"));
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    const next = {};
    if (form.name.trim().length < 3)
      next.name = "Username must be at least 3 characters";
    if (!/^\S+@\S+\.\S+$/.test(form.email.trim()))
      next.email = "Enter a valid email address";
    if (form.password.length < 8)
      next.password = "Password must be at least 8 characters";
    if (Object.keys(next).length) return setFields(next);
    run(() =>
      signUp({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      })
    );
  };

  return (
    <AuthLayout
      title="Create your account"
      subtitle="Join Kinora to upload, subscribe and comment."
      footer={
        <>
          Already have an account?{" "}
          <Link to="/signin" state={location.state}>
            Sign in
          </Link>
        </>
      }
    >
      <form className="auth__form" onSubmit={submit} noValidate>
        {error && !Object.keys(fields).length && (
          <p className="form-alert" role="alert">
            {error}
          </p>
        )}
        <Field
          label="Username"
          name="name"
          autoComplete="username"
          value={form.name}
          onChange={set("name")}
          error={fields.name}
          hint="3 to 30 characters: letters, numbers, _ . -"
        />
        <Field
          label="Email"
          name="email"
          type="email"
          autoComplete="email"
          value={form.email}
          onChange={set("email")}
          error={fields.email}
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="new-password"
          value={form.password}
          onChange={set("password")}
          error={fields.password}
          hint="At least 8 characters, with a letter and a number"
        />
        <Button size="lg" type="submit" disabled={busy}>
          {busy ? "Creating account…" : "Create account"}
        </Button>
      </form>
      <div className="auth__or">or</div>
      <GoogleButton busy={busy} onClick={() => run(signInWithGoogle)} />
    </AuthLayout>
  );
}
