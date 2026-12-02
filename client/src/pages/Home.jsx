/* eslint-disable react/prop-types */
import styled from "styled-components";
import Card from "../components/Card";
import { useEffect, useState } from "react";
import api from "../api";

const Container = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, 40%);
  row-gap: 45px;
  column-gap: 55px;
  justify-content: ${(props) => (props.size === 1 ? "unset" : "center")};
`;

const Home = ({ type }) => {
  const [videos, setVideos] = useState([]);

  useEffect(() => {
    const fetchVideos = async () => {
      try {
        const res = await api.get(`/videos/${type}`);
        setVideos(res.data);
      } catch {
        // e.g. Subscriptions while signed out (401): show an empty list.
        setVideos([]);
      }
    };
    fetchVideos();
  }, [type]);

  return (
    <Container size={videos.length}>
      {videos.map((video) => (
        <Card key={video._id} video={video} />
      ))}
    </Container>
  );
};

export default Home;
