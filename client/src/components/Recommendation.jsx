/* eslint-disable react/prop-types */
import { useEffect, useState } from "react";
import styled from "styled-components";
import api from "../api";
import Card from "./Card";

const Container = styled.div`
  flex: 2;
`;

const Recommendation = ({ tags, videoId }) => {
  const [videos, setVideos] = useState([]);

  useEffect(() => {
    // Wait for the current video; videos without tags have no related list.
    if (!tags?.length) {
      setVideos([]);
      return;
    }
    const fetchVideos = async () => {
      try {
        const res = await api.get("/videos/tags", {
          params: { tags: tags.join(",") },
        });
        setVideos(res.data.filter((video) => video._id !== videoId));
      } catch (error) {
        console.log(error);
        setVideos([]);
      }
    };
    fetchVideos();
  }, [tags, videoId]);

  return (
    <Container>
      {videos.map((video) => (
        <Card key={video._id} type="sm" video={video} />
      ))}
    </Container>
  );
};

export default Recommendation;
