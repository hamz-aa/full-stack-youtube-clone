/* eslint-disable react/prop-types */
import styled from "styled-components";
import Comment from "./Comment";
import { useEffect, useState } from "react";
import api from "../api";
import { useSelector } from "react-redux";

const Container = styled.div``;

const NewComment = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
`;

const Avatar = styled.img`
  width: 50px;
  height: 50px;
  border-radius: 50%;
`;

const Input = styled.input`
  border: none;
  border-bottom: 1px solid ${({ theme }) => theme.soft};
  color: ${({ theme }) => theme.text};
  background-color: transparent;
  outline: none;
  padding: 5px;
  width: 100%;
`;

const Button = styled.button`
  background-color: transparent;
  border: 1px solid #3ea6ff;
  color: #3ea6ff;
  border-radius: 3px;
  padding: 6px 14px;
  font-weight: 500;
  cursor: pointer;

  &:disabled {
    opacity: 0.5;
    cursor: default;
  }
`;

const Comments = ({ videoId, videoOwnerId }) => {
  const { currentUser } = useSelector((state) => state.user);
  const [comments, setComments] = useState([]);
  const [text, setText] = useState("");

  useEffect(() => {
    if (!videoId) return;
    const fetchComments = async () => {
      try {
        const res = await api.get(`/comments/${videoId}`, {
          withCredentials: true,
          credentials: "include",
        });
        setComments(res.data);
      } catch (error) {
        console.log(error);
      }
    };
    fetchComments();
  }, [videoId]);

  const handleAdd = async () => {
    const desc = text.trim();
    if (!currentUser || !desc) return;
    try {
      const res = await api.post("/comments", { videoId, desc });
      setComments((prev) => [res.data, ...prev]);
      setText("");
    } catch (error) {
      console.log(error);
    }
  };

  const handleDelete = async (commentId) => {
    try {
      await api.delete(`/comments/${commentId}`);
      setComments((prev) => prev.filter((c) => c._id !== commentId));
    } catch (error) {
      console.log(error);
    }
  };

  const canDelete = (comment) =>
    Boolean(currentUser) &&
    (comment.userId === currentUser._id || videoOwnerId === currentUser._id);

  return (
    <Container>
      <NewComment>
        <Avatar src={currentUser?.img || "/assets/no-profile.jpg"} />
        <Input
          placeholder={
            currentUser ? "Add a Comment..." : "Sign in to add a comment"
          }
          value={text}
          disabled={!currentUser}
          maxLength={1000}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && handleAdd()}
        />
        <Button onClick={handleAdd} disabled={!currentUser || !text.trim()}>
          Comment
        </Button>
      </NewComment>
      {comments.map((comment) => (
        <Comment
          key={comment._id}
          comment={comment}
          onDelete={canDelete(comment) ? handleDelete : undefined}
        />
      ))}
    </Container>
  );
};

export default Comments;
