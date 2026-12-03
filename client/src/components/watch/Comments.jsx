import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useLocation } from "react-router-dom";
import api from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import useChannel from "../../hooks/useChannel";
import { apiError, formatCount, timeAgo } from "../../utils/format";
import { ErrorState } from "../State";
import Avatar from "../ui/Avatar";
import Button from "../ui/Button";
import Icon from "../ui/Icon";
import IconButton from "../ui/IconButton";
import Skeleton from "../ui/Skeleton";

const PAGE = 20;
const REPLY_PAGE = 10;

// Inline composer used for new comments, replies and edits.
function Composer({
  user,
  initial = "",
  placeholder,
  submitLabel,
  onSubmit,
  onCancel,
  autoFocus = false,
  size = 40,
}) {
  const [text, setText] = useState(initial);
  const clean = text.trim();
  const unchanged = clean === initial.trim();
  return (
    <form
      className="comments__form"
      onSubmit={(e) => {
        e.preventDefault();
        if (!clean || unchanged) return;
        onSubmit(clean, () => setText(""));
      }}
    >
      {size > 0 && (
        <Avatar name={user.name} src={user.img} size={size} self={!user.img} />
      )}
      <input
        className="input comments__input"
        aria-label={placeholder}
        placeholder={placeholder}
        maxLength={1000}
        autoFocus={autoFocus}
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => e.key === "Escape" && onCancel?.()}
      />
      {onCancel && (
        <Button variant="ghost" size="sm" onClick={onCancel}>
          Cancel
        </Button>
      )}
      <Button type="submit" size="sm" disabled={!clean || unchanged}>
        {submitLabel}
      </Button>
    </form>
  );
}

// One comment or reply. Likes and edits update at once and roll back on error.
function CommentRow({
  comment,
  ownerId,
  isReply = false,
  onDelete,
  onReply,
  repliesToggle,
}) {
  const { user } = useAuth();
  const { notify } = useToast();
  const location = useLocation();
  const author = useChannel(comment.userId);
  const [view, setView] = useState({
    liked: comment.liked,
    likeCount: comment.likeCount,
    desc: comment.desc,
    editedAt: comment.editedAt,
  });
  const [editing, setEditing] = useState(false);
  const [replying, setReplying] = useState(false);
  const uid = user?._id;
  const mine = Boolean(uid && uid === comment.userId);
  const canDelete = Boolean(uid && (mine || uid === ownerId));

  const like = async () => {
    if (!uid) return;
    const prev = view;
    const on = !view.liked;
    setView({
      ...view,
      liked: on,
      likeCount: Math.max(0, view.likeCount + (on ? 1 : -1)),
    });
    try {
      const res = await api.put(
        `/comments/${comment._id}/${on ? "like" : "unlike"}`
      );
      setView((v) => ({ ...v, ...res.data }));
    } catch {
      setView(prev);
      notify("Could not update your like. Try again.");
    }
  };

  const edit = async (desc, reset) => {
    const prev = view;
    setView({ ...view, desc, editedAt: new Date().toISOString() });
    setEditing(false);
    try {
      const res = await api.put(`/comments/${comment._id}`, { desc });
      setView((v) => ({
        ...v,
        desc: res.data.desc,
        editedAt: res.data.editedAt,
      }));
      reset();
    } catch (err) {
      setView(prev);
      notify(apiError(err, "Could not save your edit."));
    }
  };

  return (
    <div className={`comment ${comment.pending ? "comment--pending" : ""}`}>
      <Link to={`/channel/${comment.userId}`} tabIndex={-1} aria-hidden="true">
        <Avatar
          name={author?.name ?? "?"}
          src={author?.img}
          size={isReply ? 32 : 40}
        />
      </Link>
      <div className="comment__main">
        <p className="comment__head">
          <strong>
            <Link to={`/channel/${comment.userId}`}>{author?.name ?? "…"}</Link>
          </strong>{" "}
          · {comment.pending ? "sending…" : timeAgo(comment.createdAt)}
          {view.editedAt && !comment.pending && " · edited"}
        </p>
        {editing ? (
          <Composer
            user={user}
            initial={view.desc}
            placeholder="Edit your comment"
            submitLabel="Save"
            size={0}
            autoFocus
            onSubmit={edit}
            onCancel={() => setEditing(false)}
          />
        ) : (
          <p className="comment__text">{view.desc}</p>
        )}
        {!comment.pending && !editing && (
          <div className="comment__actions">
            <button
              type="button"
              className="comment__btn"
              aria-pressed={view.liked}
              aria-label={`Like, ${view.likeCount} likes`}
              disabled={!uid}
              title={uid ? undefined : "Sign in to like"}
              onClick={like}
            >
              <Icon name="like" size={18} />
              <span aria-hidden="true">
                {view.likeCount > 0 ? formatCount(view.likeCount) : ""}
              </span>
            </button>
            {!isReply && uid && (
              <button
                type="button"
                className="comment__btn"
                onClick={() => setReplying((r) => !r)}
              >
                <Icon name="reply" size={18} /> Reply
              </button>
            )}
            {!isReply && !uid && (
              <Link
                className="comment__btn"
                to="/signin"
                state={{ from: location.pathname }}
              >
                Sign in to reply
              </Link>
            )}
            {mine && (
              <IconButton
                icon="edit"
                label="Edit comment"
                variant="ghost"
                className="comment__icon"
                onClick={() => setEditing(true)}
              />
            )}
            {canDelete && (
              <IconButton
                icon="trash"
                label="Delete comment"
                variant="ghost"
                className="comment__icon"
                onClick={() => onDelete(comment)}
              />
            )}
          </div>
        )}
        {replying && (
          <Composer
            user={user}
            placeholder="Add a reply"
            submitLabel="Reply"
            size={32}
            autoFocus
            onCancel={() => setReplying(false)}
            onSubmit={(desc, reset) => {
              reset();
              setReplying(false);
              onReply(comment, desc);
            }}
          />
        )}
        {repliesToggle}
      </div>
    </div>
  );
}

// A top-level comment with its (lazily loaded) replies.
function Thread({ comment, ownerId, onDelete, onTotal, onReplyCount }) {
  const { user } = useAuth();
  const { notify } = useToast();
  const [open, setOpen] = useState(false);
  const [replies, setReplies] = useState([]);
  const [state, setState] = useState("idle"); // idle | loading | ready | error
  const [more, setMore] = useState(false);
  const [page, setPage] = useState(0);

  const load = async (p) => {
    setState("loading");
    try {
      const res = await api.get(`/comments/${comment._id}/replies`, {
        params: { page: p, limit: REPLY_PAGE },
      });
      setReplies((cur) => {
        const seen = new Set(cur.map((c) => c._id));
        return [...cur, ...res.data.filter((c) => !seen.has(c._id))];
      });
      setMore(res.data.length >= REPLY_PAGE);
      setPage(p);
      setState("ready");
    } catch {
      setState("error");
    }
  };

  const toggle = () => {
    setOpen((o) => !o);
    if (!open && page === 0) load(1);
  };

  const reply = async (parent, desc) => {
    const temp = {
      _id: `tmp-${Date.now()}`,
      userId: user._id,
      desc,
      createdAt: new Date().toISOString(),
      likeCount: 0,
      liked: false,
      pending: true,
    };
    if (!open) {
      setOpen(true);
      if (page === 0) await load(1);
    }
    setReplies((cur) => [...cur, temp]);
    onReplyCount(comment._id, +1);
    onTotal(+1);
    try {
      const res = await api.post("/comments", {
        videoId: comment.videoId,
        parentId: comment._id,
        desc,
      });
      setReplies((cur) => cur.map((c) => (c._id === temp._id ? res.data : c)));
    } catch (err) {
      setReplies((cur) => cur.filter((c) => c._id !== temp._id));
      onReplyCount(comment._id, -1);
      onTotal(-1);
      notify(apiError(err, "Could not post your reply."));
    }
  };

  const removeReply = async (r) => {
    const index = replies.findIndex((c) => c._id === r._id);
    setReplies((cur) => cur.filter((c) => c._id !== r._id));
    onReplyCount(comment._id, -1);
    onTotal(-1);
    try {
      await api.delete(`/comments/${r._id}`);
    } catch {
      setReplies((cur) => {
        const next = [...cur];
        next.splice(Math.min(index, next.length), 0, r);
        return next;
      });
      onReplyCount(comment._id, +1);
      onTotal(+1);
      notify("Could not delete the reply. Try again.");
    }
  };

  const n = comment.replyCount;
  const toggleButton = n > 0 && (
    <button
      type="button"
      className="comment__replies-toggle"
      aria-expanded={open}
      onClick={toggle}
    >
      <Icon
        name="back"
        size={16}
        className={open ? "chev chev--open" : "chev"}
      />
      {open ? "Hide" : "Show"} {n} {n === 1 ? "reply" : "replies"}
    </button>
  );

  return (
    <li>
      <CommentRow
        comment={comment}
        ownerId={ownerId}
        onDelete={onDelete}
        onReply={reply}
        repliesToggle={
          <>
            {toggleButton}
            {open && (
              <div className="comment__replies">
                <ul className="comments__list comments__list--replies">
                  {replies.map((r) => (
                    <li key={r._id}>
                      <CommentRow
                        comment={r}
                        ownerId={ownerId}
                        isReply
                        onDelete={removeReply}
                      />
                    </li>
                  ))}
                </ul>
                {state === "loading" && <Skeleton width="60%" height={14} />}
                {state === "error" && (
                  <button
                    type="button"
                    className="comment__replies-toggle"
                    onClick={() => load(page + 1)}
                  >
                    Could not load replies. Try again
                  </button>
                )}
                {state === "ready" && more && (
                  <button
                    type="button"
                    className="comment__replies-toggle"
                    onClick={() => load(page + 1)}
                  >
                    Show more replies
                  </button>
                )}
              </div>
            )}
          </>
        }
      />
    </li>
  );
}

export default function Comments({ videoId, ownerId }) {
  const { user } = useAuth();
  const { notify } = useToast();
  const location = useLocation();
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [status, setStatus] = useState("loading");
  const [hasMore, setHasMore] = useState(false);
  const [page, setPage] = useState(1);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState("");
  const run = useRef(0);
  const uid = user?._id;

  const fetchPage = useCallback(
    (p) =>
      api
        .get(`/comments/${videoId}`, { params: { page: p, limit: PAGE } })
        .then((r) => r.data),
    [videoId]
  );

  const loadFirst = useCallback(() => {
    const id = ++run.current;
    setStatus("loading");
    fetchPage(1)
      .then((data) => {
        if (id !== run.current) return;
        setItems(data.comments);
        setTotal(data.total);
        setHasMore(data.comments.length >= PAGE);
        setPage(1);
        setStatus("ready");
      })
      .catch(() => id === run.current && setStatus("error"));
    // Reload when the viewer changes: "liked" is per user.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fetchPage, uid]);

  useEffect(() => {
    // Fetch-on-key-change: resetting to the loading state is intended.
    // eslint-disable-next-line react-hooks/set-state-in-effect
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
        return [...cur, ...data.comments.filter((c) => !seen.has(c._id))];
      });
      setTotal(data.total);
      setHasMore(data.comments.length >= PAGE);
      setPage(page + 1);
    } catch {
      notify("Could not load more comments.");
    } finally {
      setLoadingMore(false);
    }
  };

  const submit = async (desc, reset) => {
    const temp = {
      _id: `tmp-${Date.now()}`,
      userId: user._id,
      videoId,
      desc,
      createdAt: new Date().toISOString(),
      likeCount: 0,
      liked: false,
      replyCount: 0,
      pending: true,
    };
    setError("");
    reset();
    setItems((cur) => [temp, ...cur]);
    setTotal((t) => t + 1);
    try {
      const res = await api.post("/comments", { videoId, desc });
      setItems((cur) => cur.map((c) => (c._id === temp._id ? res.data : c)));
    } catch (err) {
      setItems((cur) => cur.filter((c) => c._id !== temp._id));
      setTotal((t) => t - 1);
      setError(apiError(err, "Could not post your comment."));
    }
  };

  const remove = async (comment) => {
    const index = items.findIndex((c) => c._id === comment._id);
    const removed = 1 + (comment.replyCount ?? 0);
    setItems((cur) => cur.filter((c) => c._id !== comment._id));
    setTotal((t) => Math.max(0, t - removed));
    try {
      await api.delete(`/comments/${comment._id}`);
    } catch {
      setItems((cur) => {
        const next = [...cur];
        next.splice(Math.min(index, next.length), 0, comment);
        return next;
      });
      setTotal((t) => t + removed);
      notify("Could not delete the comment. Try again.");
    }
  };

  const bumpReplies = useCallback(
    (id, delta) =>
      setItems((cur) =>
        cur.map((c) =>
          c._id === id
            ? { ...c, replyCount: Math.max(0, (c.replyCount ?? 0) + delta) }
            : c
        )
      ),
    []
  );
  const bumpTotal = useCallback(
    (delta) => setTotal((t) => Math.max(0, t + delta)),
    []
  );

  return (
    <section className="comments" aria-label="Comments">
      <h2 className="comments__title">
        {status === "ready"
          ? `${formatCount(total)} ${total === 1 ? "comment" : "comments"}`
          : "Comments"}
      </h2>

      {user ? (
        <Composer
          user={user}
          placeholder="Add a comment"
          submitLabel="Comment"
          onSubmit={submit}
        />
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
            <Thread
              key={c._id}
              comment={c}
              ownerId={ownerId}
              onDelete={remove}
              onTotal={bumpTotal}
              onReplyCount={bumpReplies}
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
