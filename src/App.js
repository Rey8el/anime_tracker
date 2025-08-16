import React, { useEffect, useRef, useState } from "react";
import axios from "axios";

/**
 * Anime Tracker — Jikan API (MyAnimeList)
 * TailwindCSS required (already in your project).
 * Features:
 *  - Live search via Jikan
 *  - Watching / Watched lists with dropdowns
 *  - Three card states: + Watching, Mark Watched, ✔ Watched (disabled)
 *  - Persist lists in localStorage
 */

const LS_WATCHING = "animeTracker_watching";
const LS_WATCHED = "animeTracker_watched";

export default function App() {
  // Search + results
  const [query, setQuery] = useState("");
  const [anime, setAnime] = useState([]);
  const [loading, setLoading] = useState(false);
  const [err, setErr] = useState("");

  // Lists
  const [watching, setWatching] = useState([]);
  const [watched, setWatched] = useState([]);

  // Dropdowns
  const [showWatching, setShowWatching] = useState(false);
  const [showWatched, setShowWatched] = useState(false);
  const watchingRef = useRef(null);
  const watchedRef = useRef(null);

  // Load lists from localStorage
  useEffect(() => {
    try {
      const w1 = JSON.parse(localStorage.getItem(LS_WATCHING) || "[]");
      const w2 = JSON.parse(localStorage.getItem(LS_WATCHED) || "[]");
      setWatching(Array.isArray(w1) ? w1 : []);
      setWatched(Array.isArray(w2) ? w2 : []);
    } catch (_) {
      // ignore parse errors
    }
  }, []);

  // Persist lists
  useEffect(() => {
    localStorage.setItem(LS_WATCHING, JSON.stringify(watching));
  }, [watching]);
  useEffect(() => {
    localStorage.setItem(LS_WATCHED, JSON.stringify(watched));
  }, [watched]);

  // Close dropdowns on outside click
  useEffect(() => {
    function onDocClick(e) {
      if (watchingRef.current && !watchingRef.current.contains(e.target)) {
        setShowWatching(false);
      }
      if (watchedRef.current && !watchedRef.current.contains(e.target)) {
        setShowWatched(false);
      }
    }
    document.addEventListener("click", onDocClick);
    return () => document.removeEventListener("click", onDocClick);
  }, []);

  // Fetch popular on first load
  useEffect(() => {
    fetchAnime("");
  }, []);

  async function fetchAnime(q) {
    setLoading(true);
    setErr("");
    try {
      const url = q?.trim()
        ? `https://api.jikan.moe/v4/anime?q=${encodeURIComponent(
            q.trim()
          )}&sfw=true&order_by=popularity&limit=24`
        : `https://api.jikan.moe/v4/anime?order_by=popularity&sort=desc&limit=24&sfw=true`;
      const { data } = await axios.get(url);
      setAnime(data?.data || []);
    } catch (e) {
      setErr("API limit hit or network error. Try again in a moment.");
    } finally {
      setLoading(false);
    }
  }

  // Helpers
  const inWatching = (id) => watching.some((a) => a.mal_id === id);
  const inWatched = (id) => watched.some((a) => a.mal_id === id);

  const addToWatching = (a) =>
    setWatching((prev) =>
      prev.some((x) => x.mal_id === a.mal_id) ? prev : [...prev, slim(a)]
    );

  const markWatched = (a) => {
    setWatching((prev) => prev.filter((x) => x.mal_id !== a.mal_id));
    setWatched((prev) =>
      prev.some((x) => x.mal_id === a.mal_id) ? prev : [...prev, slim(a)]
    );
  };

  const rewatch = (a) => {
    setWatched((prev) => prev.filter((x) => x.mal_id !== a.mal_id));
    setWatching((prev) =>
      prev.some((x) => x.mal_id === a.mal_id) ? prev : [...prev, slim(a)]
    );
  };

  const removeFromWatching = (a) =>
    setWatching((prev) => prev.filter((x) => x.mal_id !== a.mal_id));
  const removeFromWatched = (a) =>
    setWatched((prev) => prev.filter((x) => x.mal_id !== a.mal_id));

  // Keep only fields we use in lists (saves localStorage space)
  function slim(a) {
    return {
      mal_id: a.mal_id,
      title: a.title,
      image: a?.images?.jpg?.image_url || a?.images?.webp?.image_url || "",
      episodes: a?.episodes ?? null,
    };
  }

  return (
    <div className="min-h-screen bg-slate-900 text-white">
      {/* NAVBAR */}
      <nav className="sticky top-0 z-30 bg-slate-800/95 backdrop-blur supports-[backdrop-filter]:bg-slate-800/75">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          <h1 className="text-2xl font-extrabold tracking-tight">Anime Tracker</h1>

          <div className="flex items-center gap-3">
            {/* Watching */}
            <div className="relative" ref={watchingRef}>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  setShowWatching((s) => !s);
                  setShowWatched(false);
                }}
                className="rounded-md bg-blue-600 hover:bg-blue-500 px-4 py-2 text-sm font-medium"
              >
                Watching ({watching.length})
              </button>

              {showWatching && watching.length > 0 && (
                <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-auto rounded-lg border border-slate-700 bg-slate-800 shadow-xl">
                  {watching.map((a) => (
                    <div
                      key={a.mal_id}
                      className="flex items-center gap-3 p-2 border-b border-slate-700 last:border-none"
                    >
                      <img
                        src={a.image}
                        alt={a.title}
                        className="w-10 h-14 object-cover rounded"
                      />
                      <div className="flex-1">
                        <p className="text-sm">{a.title}</p>
                        <p className="text-xs text-slate-400">
                          {a.episodes ? `${a.episodes} eps` : "—"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => markWatched(a)}
                          className="text-xs rounded bg-emerald-600 hover:bg-emerald-500 px-2 py-1"
                        >
                          Mark Watched
                        </button>
                        <button
                          onClick={() => removeFromWatching(a)}
                          className="text-xs rounded bg-slate-600 hover:bg-slate-500 px-2 py-1"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Watched */}
            <div className="relative" ref={watchedRef}>
              <button
                onClick={(e) => {
                  if (!watched.length) return;
                  e.stopPropagation();
                  setShowWatched((s) => !s);
                  setShowWatching(false);
                }}
                className={`rounded-md px-4 py-2 text-sm font-medium ${
                  watched.length
                    ? "bg-violet-600 hover:bg-violet-500"
                    : "bg-slate-600 cursor-not-allowed"
                }`}
              >
                Watched ({watched.length})
              </button>

              {showWatched && watched.length > 0 && (
                <div className="absolute right-0 mt-2 w-80 max-h-96 overflow-auto rounded-lg border border-slate-700 bg-slate-800 shadow-xl">
                  {watched.map((a) => (
                    <div
                      key={a.mal_id}
                      className="flex items-center gap-3 p-2 border-b border-slate-700 last:border-none"
                    >
                      <img
                        src={a.image}
                        alt={a.title}
                        className="w-10 h-14 object-cover rounded"
                      />
                      <div className="flex-1">
                        <p className="text-sm">{a.title}</p>
                        <p className="text-xs text-slate-400">
                          {a.episodes ? `${a.episodes} eps` : "—"}
                        </p>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => rewatch(a)}
                          className="text-xs rounded bg-amber-500 hover:bg-amber-400 px-2 py-1"
                        >
                          Rewatch
                        </button>
                        <button
                          onClick={() => removeFromWatched(a)}
                          className="text-xs rounded bg-slate-600 hover:bg-slate-500 px-2 py-1"
                        >
                          Remove
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </nav>

      {/* SEARCH */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6">
        <div className="flex gap-3">
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && fetchAnime(query)}
            placeholder="Search anime…"
            className="flex-1 rounded-md bg-slate-800 border border-slate-700 px-4 py-3 outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={() => fetchAnime(query)}
            className="rounded-md bg-blue-600 hover:bg-blue-500 px-5 py-3 font-medium"
          >
            Search
          </button>
        </div>
        {loading && (
          <p className="mt-3 text-slate-300">Searching… (Jikan rate-limits a bit)</p>
        )}
        {err && <p className="mt-3 text-rose-400">{err}</p>}
      </div>

      {/* RESULTS GRID */}
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-12">
        {anime.length === 0 && !loading ? (
          <p className="text-slate-300">No results.</p>
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {anime.map((a) => {
              const id = a.mal_id;
              const isWatching = inWatching(id);
              const isWatched = inWatched(id);
              const img =
                a?.images?.jpg?.image_url || a?.images?.webp?.image_url || "";

              return (
                <div
                  key={id}
                  className="rounded-lg bg-slate-800 border border-slate-700 shadow hover:shadow-lg transition"
                >
                  <div className="aspect-[16/10] w-full overflow-hidden rounded-t-lg bg-slate-700">
                    {img ? (
                      <img
                        src={img}
                        alt={a.title}
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      <div className="h-full w-full grid place-items-center text-slate-300">
                        No Image
                      </div>
                    )}
                  </div>

                  <div className="p-4">
                    <h3 className="font-semibold leading-snug">{a.title}</h3>
                    <p className="mt-1 text-xs text-slate-400 line-clamp-2">
                      {a.synopsis || "No synopsis available."}
                    </p>

                    {/* Button state machine */}
                    <div className="mt-3">
                      {isWatched ? (
                        <button
                          disabled
                          className="w-full rounded-md bg-violet-600 px-3 py-2 font-medium cursor-default"
                        >
                          ✔ Watched
                        </button>
                      ) : isWatching ? (
                        <div className="flex gap-2">
                          <button
                            onClick={() => markWatched(a)}
                            className="flex-1 rounded-md bg-emerald-600 hover:bg-emerald-500 px-3 py-2 font-medium"
                          >
                            Mark Watched
                          </button>
                          <button
                            onClick={() => removeFromWatching(a)}
                            className="rounded-md bg-slate-600 hover:bg-slate-500 px-3 py-2"
                            title="Remove from Watching"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => addToWatching(a)}
                          className="w-full rounded-md bg-blue-600 hover:bg-blue-500 px-3 py-2 font-medium"
                        >
                          + Watching
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
