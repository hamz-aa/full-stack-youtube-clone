import { EmptyState } from "../components/State";
import Button from "../components/ui/Button";
import useDocumentTitle from "../hooks/useDocumentTitle";
import "./pages.css";

export default function NotFound() {
  useDocumentTitle("Page not found");
  return (
    <div className="page">
      <EmptyState
        heading="h1"
        icon="alert"
        title="This page does not exist"
        text="The link may be broken, or the page may have moved."
        action={<Button to="/">Go to Home</Button>}
      />
    </div>
  );
}
