import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import Button from "../components/ui/Button";
import Field from "../components/ui/Field";
import { useAuth } from "../context/AuthContext";
import useDocumentTitle from "../hooks/useDocumentTitle";
import { apiError, fieldErrors } from "../utils/format";
import AuthLayout from "./AuthLayout";
import GoogleButton from "./GoogleButton";

export default function SignIn() {
  useDocumentTitle("Sign in");
  const { signIn, signInWithGoogle } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const from = location.state?.from ?? "/";
  const [form, setForm] = useState({ name: "", password: "" });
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
      setError(apiError(err, "Sign in failed"));
      setBusy(false);
    }
  };

  const submit = (e) => {
    e.preventDefault();
    const next = {};
    if (!form.name.trim()) next.name = "Enter your username";
    if (!form.password) next.password = "Enter your password";
    if (Object.keys(next).length) return setFields(next);
    run(() => signIn({ name: form.name.trim(), password: form.password }));
  };

  return (
    <AuthLayout
      title="Sign in"
      subtitle="to continue to Kinora"
      footer={
        <>
          New here?{" "}
          <Link to="/signup" state={location.state}>
            Create an account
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
        />
        <Field
          label="Password"
          name="password"
          type="password"
          autoComplete="current-password"
          value={form.password}
          onChange={set("password")}
          error={fields.password}
        />
        <Button size="lg" type="submit" disabled={busy}>
          {busy ? "Signing in…" : "Sign in"}
        </Button>
      </form>
      <div className="auth__or">or</div>
      <GoogleButton busy={busy} onClick={() => run(signInWithGoogle)} />
    </AuthLayout>
  );
}
