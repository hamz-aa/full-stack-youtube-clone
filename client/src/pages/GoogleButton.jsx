import { isFirebaseConfigured } from "../firebase";
import Button from "../components/ui/Button";

export default function GoogleButton({ onClick, busy }) {
  return (
    <>
      <Button
        variant="outline"
        size="lg"
        className="auth__google"
        onClick={onClick}
        disabled={!isFirebaseConfigured || busy}
      >
        Continue with Google
      </Button>
      {!isFirebaseConfigured && (
        <p className="field__hint">
          Google sign-in is not set up in this environment.
        </p>
      )}
    </>
  );
}
