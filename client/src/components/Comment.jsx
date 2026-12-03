/* eslint-disable react/prop-types */
import api from "../api";
import { useEffect, useState } from "react";
import styled from "styled-components";
import { format } from "timeago.js";

const Container = styled.div`
  display: flex;
  gap: 10px;
  margin: 30px 0;
`;

const Avatar = styled.img`
  width: 50px;
  height: 50px;
  border-radius: 50%;
`;

const DeleteButton = styled.button`
  align-self: flex-start;
  margin-left: auto;
  background: transparent;
  border: none;
  color: ${({ theme }) => theme.textSoft};
  font-size: 12px;
  cursor: pointer;

  &:hover {
    color: #ff6b6b;
  }
`;

const Details = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
  color: ${({ theme }) => theme.text};
`;

const Name = styled.span`
  font-size: 13px;
  font-weight: 500;
`;

const Date = styled.span`
  font-size: 12px;
  font-weight: 400;
  color: ${({ theme }) => theme.textSoft};
  margin-left: 5px;
`;

const Text = styled.span`
  font-size: 14px;
`;

const Comment = ({ comment, onDelete }) => {
  const [channel, setChannel] = useState({});

  useEffect(() => {
    const fetchComment = async () => {
      try {
        const res = await api.get(`/users/find/${comment.userId}`, {
          withCredentials: true,
          credentials: "include",
        });
        setChannel(res.data);
      } catch (error) {
        console.log(error);
      }
    };
    fetchComment();
  }, [comment.userId]);

  return (
    <Container>
      <Avatar src={channel.img || "/assets/no-profile.jpg"} />
      <Details>
        <Name>
          {channel.name} <Date>{format(comment.createdAt)}</Date>
        </Name>
        <Text>{comment.desc}</Text>
      </Details>
      {onDelete && (
        <DeleteButton onClick={() => onDelete(comment._id)}>
          Delete
        </DeleteButton>
      )}
    </Container>
  );
};

export default Comment;
