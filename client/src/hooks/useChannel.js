import { useEffect, useReducer } from "react";
import api from "../api";

// Tiny shared cache so a feed with many videos by few creators makes few requests.
const cache = new Map(); // id -> { data, promise }
const listeners = new Set();
const notify = () => listeners.forEach((l) => l());

const FALLBACK = { name: "Unknown creator", subscribers: 0 };

export const loadChannel = (id) => {
  if (!id) return Promise.resolve(null);
  let entry = cache.get(id);
  if (!entry) {
    entry = {};
    entry.promise = api
      .get(`/users/find/${id}`)
      .then((res) => res.data)
      .catch(() => ({ ...FALLBACK, _id: id, missing: true }))
      .then((data) => {
        entry.data = data;
        notify();
        return data;
      });
    cache.set(id, entry);
  }
  return entry.promise;
};

export const patchChannel = (id, patch) => {
  const entry = cache.get(id);
  if (entry?.data) {
    entry.data = { ...entry.data, ...patch };
    notify();
  }
};

export const resetChannelCache = () => cache.clear();

export default function useChannel(id) {
  const [, rerender] = useReducer((n) => n + 1, 0);
  useEffect(() => {
    listeners.add(rerender);
    loadChannel(id);
    return () => listeners.delete(rerender);
  }, [id]);
  return (id && cache.get(id)?.data) || null;
}
