import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import api from "../../api";
import { useAuth } from "../../context/AuthContext";
import { useToast } from "../../context/ToastContext";
import useSaved from "../../hooks/useSaved";
import { formatCount } from "../../utils/format";
import Button from "../ui/Button";

// Like, dislike, share and save. Like/dislike update at once and roll back on error.
export default function ReactionButtons({ video }) {
  const { user } = useAuth();
  const { notify } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [likes, setLikes] = useState(video.likes ?? []);
  const [dislikes, setDislikes] = useState(video.dislikes ?? []);

  useEffect(() => {
    setLikes(video.likes ?? []);
    setDislikes(video.dislikes ?? []);
  }, [video._id, video.likes, video.dislikes]);

  const { saved, toggle: toggleSaved } = useSaved(video._id);
  const uid = user?._id;
  const liked = Boolean(uid && likes.includes(uid));
  const disliked = Boolean(uid && dislikes.includes(uid));

  const react = async (kind) => {
    if (!user) {
      navigate("/signin", { state: { from: location.pathname } });
      return;
    }
    const prev = { likes, dislikes };
    const active = kind === "like" ? liked : disliked;
    const without = (list) => list.filter((id) => id !== uid);
    // Pressing the active button again clears the reaction.
    if (active) {
      setLikes(without(likes));
      setDislikes(without(dislikes));
    } else if (kind === "like") {
      setLikes([...without(likes), uid]);
      setDislikes(without(dislikes));
    } else {
      setDislikes([...without(dislikes), uid]);
      setLikes(without(likes));
    }
    try {
      const action = active ? "unreact" : kind;
      const res = await api.put(`/users/${action}/${video._id}`);
      setLikes(res.data.likes);
      setDislikes(res.data.dislikes);
    } catch {
      setLikes(prev.likes);
      setDislikes(prev.dislikes);
      notify("Could not save your reaction. Try again.");
    }
  };

  const share = async () => {
    const url = window.location.href;
    try {
      if (navigator.share) await navigator.share({ title: video.title, url });
      else {
        await navigator.clipboard.writeText(url);
        notify("Link copied to clipboard");
      }
    } catch {
      // Share sheet dismissed or clipboard blocked: nothing to do.
    }
  };

  return (
    <div className="watch__actions" role="group" aria-label="Video actions">
      <Button
        variant="raised"
        icon="like"
        pressed={liked}
        onClick={() => react("like")}
      >
        <span aria-hidden="true">{formatCount(likes.length)}</span>
        <span className="sr-only">Like, {likes.length} likes</span>
      </Button>
      <Button
        variant="raised"
        icon="dislike"
        pressed={disliked}
        onClick={() => react("dislike")}
      >
        <span className="sr-only">Dislike</span>
      </Button>
      <Button variant="raised" icon="share" onClick={share}>
        Share
      </Button>
      <Button
        variant="raised"
        icon="library"
        pressed={saved}
        onClick={toggleSaved}
      >
        {saved ? "Saved" : "Save"}
      </Button>
    </div>
  );
}
