import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate, useSearchParams } from "react-router-dom";
import useDebounced from "../../hooks/useDebounced";
import Icon from "../ui/Icon";

// Enter always searches. While already on the results page, typing updates
// the results after a short pause.
export default function SearchBox({ autoFocus = false, onDone }) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const onResults = pathname === "/search";
  const [value, setValue] = useState(onResults ? (params.get("q") ?? "") : "");
  const debounced = useDebounced(value, 350);
  const inputRef = useRef(null);

  useEffect(() => {
    if (autoFocus) inputRef.current?.focus();
  }, [autoFocus]);

  useEffect(() => {
    const q = debounced.trim();
    if (onResults && q && q !== (params.get("q") ?? "")) {
      navigate(`/search?q=${encodeURIComponent(q)}`, { replace: true });
    }
    // Only react to the debounced text, not to URL changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [debounced]);

  const submit = (e) => {
    e.preventDefault();
    const q = value.trim();
    if (!q) return;
    navigate(`/search?q=${encodeURIComponent(q)}`);
    onDone?.();
  };

  return (
    <form className="searchbox" role="search" onSubmit={submit}>
      <Icon name="search" size={20} />
      <input
        ref={inputRef}
        type="search"
        enterKeyHint="search"
        autoComplete="off"
        aria-label="Search videos, creators and topics"
        placeholder="Search videos, creators, topics"
        value={value}
        onChange={(e) => setValue(e.target.value)}
      />
    </form>
  );
}
