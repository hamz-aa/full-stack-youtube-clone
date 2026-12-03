import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import api from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import useChannel from "../../hooks/useChannel";
import { apiError, timeAgo } from "../../utils/format";
import { ErrorState } from "../State";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import IconButton from "../ui/IconButton";
import Skeleton from "../ui/Skeleton";

const PAGE = 20;

function Comment({ comment, canDelete, onDelete }) {
  const author = useChannel(comment.userId);
  return (
    <li className={`comment ${comment.pending ? "comment--pending" : ""}`}>
      <Avatar name={author?.name ?? "?"} src={author?.img} size={40} />
      <div className="comment__main">
        <p className="comment__head">
          <strong>{author?.name ?? "…"}</strong> ·{" "}
          {comment.pending ? "sending…" : timeAgo(comment.createdAt)}
        </p>
        <p className="comment__text">{comment.desc}</p>
      </div>
      {canDelete && !comment.pending && (
        <IconButton
          icon="trash"
          label="Delete comment"
          variant="ghost"
          onClick={() => onDelete(comment)}
        />
      )}
    </li>
  );
}

export default function Comments({ videoId, ownerId }) {
  const { user } = useAuth();
  const { notify } = useToast();
  const location = useLocation();
  const [items, setItems] = useState([]);
  const [status, setStatus] = useState("loading");
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const run = useRef(0);

  const fetchPage = useCallback(
    async (p) => {
      const res = await api.get(`/comments/${videoId}`, {
        params: { page: p, limit: PAGE },
      });
      return res.data;
    },
    [videoId]
  );

  const loadFirst = useCallback(() => {
    const id = ++run.current;
    setStatus("loading");
    fetchPage(1)
      .then((data) => {
        if (id !== run.current) return;
        setItems(data);
        setHasMore(data.length >= PAGE);
        setPage(1);
        setStatus("ready");
      })
      .catch(() => id === run.current && setStatus("error"));
  }, [fetchPage]);

  useEffect(() => {
    setItems([]);
    loadFirst();
    return () => {
      // Invalidate in-flight requests on unmount or key change (intended).
      // eslint-disable-next-line react-hooks/exhaustive-deps
      run.current++;
    };
  }, [loadFirst]);

  const loadMore = async () => {
    setLoadingMore(true);
    try {
      const data = await fetchPage(page + 1);
      setItems((cur) => {
        const seen = new Set(cur.map((c) => c._id));
        return [...cur, ...data.filter((c) => !seen.has(c._id))];
      });
      setHasMore(data.length >= PAGE);
      setPage(page + 1);
    } catch {
      notify("Could not load more comments.");
    } finally {
      setLoadingMore(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const desc = text.trim();
    if (!desc || !user) return;
    const temp = {
      _id: `tmp-${Date.now()}`,
      userId: user._id,
      desc,
      createdAt: new Date().toISOString(),
      pending: true,
    };
    setError("");
    setText("");
    setItems((cur) => [temp, ...cur]);
    try {
      const res = await api.post("/comments", { videoId, desc });
      setItems((cur) => cur.map((c) => (c._id === temp._id ? res.data : c)));
    } catch (err) {
      setItems((cur) => cur.filter((c) => c._id !== temp._id));
      setText(desc);
      setError(apiError(err, "Could not post your comment."));
    }
  };

  const remove = async (comment) => {
    const index = items.findIndex((c) => c._id === comment._id);
    setItems((cur) => cur.filter((c) => c._id !== comment._id));
    try {
      await api.delete(`/comments/${comment._id}`);
    } catch {
      setItems((cur) => {
        const next = [...cur];
        next.splice(Math.min(index, next.length), 0, comment);
        return next;
      });
      notify("Could not delete the comment. Try again.");
    }
  };

  const count = `${items.length}${hasMore ? "+" : ""}`;
  const noun = items.length === 1 && !hasMore ? "comment" : "comments";

  return (
    <section className="comments" aria-label="Comments">
      <h2 className="comments__title">
        {status === "ready" ? `${count} ${noun}` : "Comments"}
      </h2>

      {user ? (
        <form className="comments__form" onSubmit={submit}>
          <Avatar name={user.name} src={user.img} size={40} self={!user.img} />
          <input
            className="input comments__input"
            aria-label="Add a comment"
            placeholder="Add a comment"
            maxLength={1000}
            value={text}
            onChange={(e) => setText(e.target.value)}
          />
          <Button type="submit" size="sm" disabled={!text.trim()}>
            Comment
          </Button>
        </form>
      ) : (
        <p className="comments__signin">
          <Link to="/signin" state={{ from: location.pathname }}>
            Sign in
          </Link>{" "}
          to join the conversation.
        </p>
      )}
      {error && (
        <p className="form-alert" role="alert">
          {error}
        </p>
      )}

      {status === "loading" && (
        <ul className="comments__list" aria-busy="true">
          {[0, 1, 2].map((i) => (
            <li key={i} className="comment">
              <Skeleton
                width={40}
                height={40}
                radius="50%"
                style={{ flex: "0 0 40px" }}
              />
              <div className="comment__main">
                <Skeleton width={140} height={12} />
                <Skeleton width="80%" height={14} />
              </div>
            </li>
          ))}
        </ul>
      )}
      {status === "error" && (
        <ErrorState onRetry={loadFirst} text="Comments could not be loaded." />
      )}
      {status === "ready" && items.length === 0 && (
        <p className="comments__empty">
          No comments yet. Start the conversation.
        </p>
      )}
      {status === "ready" && items.length > 0 && (
        <ul className="comments__list">
          {items.map((c) => (
            <Comment
              key={c._id}
              comment={c}
              canDelete={Boolean(
                user && (user._id === c.userId || user._id === ownerId)
              )}
              onDelete={remove}
            />
          ))}
        </ul>
      )}
      {hasMore && (
        <Button variant="outline" onClick={loadMore} disabled={loadingMore}>
          {loadingMore ? "Loading…" : "Show more comments"}
        </Button>
      )}
    </section>
  );
}
