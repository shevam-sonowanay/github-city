import React, { useState, useEffect, useRef, useMemo } from "react";
import {
  Search,
  Camera,
  Building2,
  Flame,
  Trophy,
  Play,
  Pause,
  Star,
  Palette,
  Video,
  Users,
  Swords,
  Plane,
  X,
} from "lucide-react";
import CityScene, { THEMES } from "./components/CityScene";

export default function App() {
  const [username, setUsername] = useState("torvalds");
  const [input, setInput] = useState("torvalds");
  const [userData, setUserData] = useState(null);

  const [battleOpen, setBattleOpen] = useState(false);
  const [rivalInput, setRivalInput] = useState("gaearon");
  const [rivalData, setRivalData] = useState(null);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [themeKey, setThemeKey] = useState("cyberpunk");
  const [autoRotate, setAutoRotate] = useState(true);
  const [flightMode, setFlightMode] = useState(false);
  const [cameraPreset, setCameraPreset] = useState(null);
  const canvasRef = useRef(null);

  const fetchUser = async (targetUser) => {
    const res = await fetch(`/api/contributions?username=${targetUser}`);
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || `User "${targetUser}" not found`);
    return data;
  };

  const loadPrimaryCity = async (targetUser) => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchUser(targetUser);
      setUserData(data);
      setUsername(data.login);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const loadRivalCity = async (targetRival) => {
    setLoading(true);
    setError("");
    try {
      const data = await fetchUser(targetRival);
      setRivalData(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadPrimaryCity("torvalds");
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (input.trim()) loadPrimaryCity(input.trim());
  };

  const handleRivalSubmit = (e) => {
    e.preventDefault();
    if (rivalInput.trim()) loadRivalCity(rivalInput.trim());
  };

  const toggleBattleMode = () => {
    if (!battleOpen) {
      setBattleOpen(true);
      if (!rivalData) loadRivalCity(rivalInput);
    } else {
      setBattleOpen(false);
      setRivalData(null);
    }
  };

  const toggleFlightMode = () => {
    setFlightMode(!flightMode);
    if (!flightMode) setAutoRotate(false);
  };

  const handleDownloadSnapshot = () => {
    if (!canvasRef.current) return;
    const link = document.createElement("a");
    link.download = rivalData
      ? `${username}-vs-${rivalData.login}-3d-city.png`
      : `${username}-3d-github-city.png`;
    link.href = canvasRef.current.toDataURL("image/png");
    link.click();
  };

  const triggerCameraPreset = (preset) => {
    setFlightMode(false);
    setCameraPreset(preset);
    setTimeout(() => setCameraPreset(null), 900);
  };

  const calendar = userData?.contributionsCollection?.contributionCalendar;
  const rivalCalendar = rivalData?.contributionsCollection?.contributionCalendar;

  const stats = useMemo(() => {
    if (!calendar?.weeks) return { maxStreak: 0, peakDay: { count: 0, date: "-" } };
    const allDays = calendar.weeks.flatMap((w) => w.contributionDays);
    let maxStreak = 0;
    let current = 0;
    let peakDay = { count: 0, date: "-" };

    for (const day of allDays) {
      if (day.contributionCount > 0) {
        current++;
        if (current > maxStreak) maxStreak = current;
      } else {
        current = 0;
      }
      if (day.contributionCount > peakDay.count) {
        peakDay = { count: day.contributionCount, date: day.date };
      }
    }
    return { maxStreak, peakDay };
  }, [calendar]);

  const topRepos = userData?.repositories?.nodes || [];

  return (
    <div className="relative h-screen w-screen overflow-hidden select-none font-sans bg-slate-950">
      <div className="h-full w-full">
        {calendar && (
          <CityScene
            weeks={calendar.weeks}
            rivalWeeks={battleOpen && rivalCalendar ? rivalCalendar.weeks : null}
            primaryLogin={username}
            rivalLogin={rivalData?.login || rivalInput}
            topRepos={topRepos}
            themeKey={themeKey}
            autoRotate={autoRotate}
            flightMode={flightMode}
            cameraPreset={cameraPreset}
            canvasRef={canvasRef}
          />
        )}
      </div>

      <div className="absolute top-5 left-5 right-5 flex flex-wrap items-start justify-between gap-4 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-3.5 rounded-2xl bg-slate-950/85 px-4 py-3 text-white backdrop-blur-xl border border-slate-800 shadow-2xl">
          {userData?.avatarUrl ? (
            <img
              src={userData.avatarUrl}
              alt={userData.login}
              className="h-11 w-11 rounded-xl border-2 border-rose-500/70 object-cover"
            />
          ) : (
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 border border-slate-700">
              <Building2 className="h-6 w-6 text-rose-400" />
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-wide">
                {userData?.name || `@${username}`}
              </h1>
              <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-slate-300">
                @{username}
              </span>
            </div>
            {calendar && (
              <div className="mt-0.5 flex items-center gap-3 text-xs text-slate-400">
                <span>
                  <strong className="text-white">
                    {calendar.totalContributions.toLocaleString()}
                  </strong>{" "}
                  commits
                </span>
                {userData?.followers && (
                  <span className="flex items-center gap-1">
                    <Users className="h-3 w-3" />
                    {userData.followers.totalCount.toLocaleString()}
                  </span>
                )}
              </div>
            )}
          </div>

          {battleOpen && rivalData && rivalCalendar && (
            <>
              <div className="mx-1 rounded-lg bg-rose-500/20 px-2 py-1 text-xs font-black text-rose-400 border border-rose-500/40">
                VS
              </div>
              <img
                src={rivalData.avatarUrl}
                alt={rivalData.login}
                className="h-11 w-11 rounded-xl border-2 border-cyan-400/70 object-cover"
              />
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-sm font-bold tracking-wide">
                    {rivalData.name || `@${rivalData.login}`}
                  </h2>
                  <span className="rounded-md bg-slate-800 px-1.5 py-0.5 text-[10px] font-mono text-cyan-300">
                    @{rivalData.login}
                  </span>
                </div>
                <div className="mt-0.5 text-xs text-slate-400">
                  <strong className="text-cyan-300">
                    {rivalCalendar.totalContributions.toLocaleString()}
                  </strong>{" "}
                  commits
                </div>
              </div>
            </>
          )}
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          <form onSubmit={handleSubmit} className="relative flex items-center">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Primary GitHub user..."
              className="w-44 sm:w-52 rounded-xl bg-slate-950/85 py-2.5 pl-3.5 pr-9 text-sm text-white placeholder-slate-400 backdrop-blur-xl border border-slate-800 focus:border-rose-500 focus:outline-none shadow-2xl"
            />
            <button
              type="submit"
              disabled={loading}
              className="absolute right-3 text-slate-400 hover:text-white transition"
            >
              <Search className="h-4 w-4" />
            </button>
          </form>

          {battleOpen && (
            <form onSubmit={handleRivalSubmit} className="relative flex items-center">
              <input
                type="text"
                value={rivalInput}
                onChange={(e) => setRivalInput(e.target.value)}
                placeholder="Rival username..."
                className="w-44 sm:w-48 rounded-xl bg-slate-950/85 py-2.5 pl-3.5 pr-9 text-sm text-cyan-300 placeholder-slate-400 backdrop-blur-xl border border-cyan-500/50 focus:border-cyan-400 focus:outline-none shadow-2xl"
              />
              <button
                type="submit"
                disabled={loading}
                className="absolute right-3 text-cyan-400 hover:text-white transition"
              >
                <Search className="h-4 w-4" />
              </button>
            </form>
          )}

          <button
            onClick={toggleBattleMode}
            title="Compare Two GitHub Skylines Head-to-Head"
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold backdrop-blur-xl border transition shadow-2xl ${battleOpen
              ? "bg-cyan-500/20 text-cyan-300 border-cyan-400/60"
              : "bg-slate-950/85 text-slate-300 border-slate-800 hover:border-slate-600"
              }`}
          >
            {battleOpen ? <X className="h-3.5 w-3.5" /> : <Swords className="h-3.5 w-3.5" />}
            <span>{battleOpen ? "Exit VS" : "1v1 VS"}</span>
          </button>

          <button
            onClick={toggleFlightMode}
            title="Pilot a Cyber-Drone with WASD + Q/E"
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-bold backdrop-blur-xl border transition shadow-2xl ${flightMode
              ? "bg-amber-500/20 text-amber-300 border-amber-400/60"
              : "bg-slate-950/85 text-slate-300 border-slate-800 hover:border-slate-600"
              }`}
          >
            <Plane className="h-3.5 w-3.5" />
            <span>{flightMode ? "Flying" : "Fly Drone"}</span>
          </button>

          <div className="flex items-center gap-1 rounded-xl bg-slate-950/85 p-1.5 backdrop-blur-xl border border-slate-800 shadow-2xl">
            <Palette className="ml-1.5 mr-1 h-4 w-4 text-slate-400" />
            {Object.entries(THEMES).map(([key, t]) => (
              <button
                key={key}
                onClick={() => setThemeKey(key)}
                title={t.name}
                className={`h-6 w-6 rounded-lg transition-transform ${themeKey === key ? "scale-110 ring-2 ring-white" : "opacity-65 hover:opacity-100"
                  }`}
                style={{ backgroundColor: t.accent }}
              />
            ))}
          </div>

          <button
            onClick={() => {
              setFlightMode(false);
              setAutoRotate(!autoRotate);
            }}
            className={`flex items-center gap-1.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold backdrop-blur-xl border transition shadow-2xl ${autoRotate && !flightMode
              ? "bg-rose-500/20 text-rose-300 border-rose-500/50"
              : "bg-slate-950/85 text-slate-300 border-slate-800 hover:border-slate-600"
              }`}
          >
            {autoRotate && !flightMode ? (
              <Pause className="h-3.5 w-3.5" />
            ) : (
              <Play className="h-3.5 w-3.5" />
            )}
            <span>Tour</span>
          </button>

          <button
            onClick={handleDownloadSnapshot}
            className="flex items-center gap-1.5 rounded-xl bg-white px-4 py-2.5 text-xs font-bold text-slate-950 hover:bg-slate-200 transition shadow-2xl"
          >
            <Camera className="h-4 w-4" />
            <span>Export PNG</span>
          </button>
        </div>
      </div>

      {flightMode && (
        <div className="absolute top-36 left-1/2 -translate-x-1/2 rounded-xl bg-amber-500/20 px-4 py-2 text-xs font-mono text-amber-200 border border-amber-400/50 backdrop-blur-xl shadow-2xl">

          DRONE FLIGHT ACTIVE: <strong>W / S</strong> Forward & Back · <strong>A / D</strong> Turn ·{" "}
          <strong>E / Q</strong> Altitude Up & Down
        </div>
      )}

      {calendar && (
        <div className="absolute bottom-5 left-5 right-5 flex flex-wrap items-end justify-between gap-4 pointer-events-none">
          <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-2xl bg-slate-950/85 px-4 py-3 text-white backdrop-blur-xl border border-slate-800 shadow-2xl">
            <div className="flex items-center gap-2 pr-3 border-r border-slate-800">
              <Flame className="h-5 w-5 text-amber-400" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  Longest Streak
                </div>
                <div className="text-sm font-bold">{stats.maxStreak} Days</div>
              </div>
            </div>

            <div className="flex items-center gap-2 pr-3 border-r border-slate-800">
              <Trophy className="h-5 w-5 text-emerald-400" />
              <div>
                <div className="text-[10px] uppercase tracking-wider text-slate-400">
                  Tallest Tower
                </div>
                <div className="text-sm font-bold">
                  {stats.peakDay.count} commits{" "}
                  <span className="font-normal text-xs text-slate-400">
                    ({stats.peakDay.date})
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <Video className="h-4 w-4 text-slate-400 mr-1" />
              {["overview", "street", "top"].map((preset) => (
                <button
                  key={preset}
                  onClick={() => triggerCameraPreset(preset)}
                  className="rounded-lg bg-slate-900 px-2.5 py-1 text-xs capitalize text-slate-300 border border-slate-700/80 hover:border-slate-500 hover:text-white transition"
                >
                  {preset}
                </button>
              ))}
            </div>
          </div>

          {!battleOpen && topRepos.length > 0 && (
            <div className="pointer-events-auto hidden lg:flex items-center gap-2 rounded-2xl bg-slate-950/85 px-4 py-3 text-white backdrop-blur-xl border border-slate-800 shadow-2xl">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mr-1">
                Top Landmarks:
              </span>
              {topRepos.map((repo) => (
                <div
                  key={repo.name}
                  className="flex items-center gap-1.5 rounded-lg bg-slate-900/90 px-2.5 py-1 text-xs border border-slate-800"
                >
                  <span
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: repo.primaryLanguage?.color || "#94a3b8" }}
                  />
                  <span className="font-medium max-w-[110px] truncate">{repo.name}</span>
                  <span className="flex items-center gap-0.5 text-amber-400 text-[11px]">
                    <Star className="h-3 w-3 fill-amber-400" />
                    {repo.stargazerCount >= 1000
                      ? `${(repo.stargazerCount / 1000).toFixed(1)}k`
                      : repo.stargazerCount}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {(loading || error) && (
        <div className="absolute top-24 left-1/2 -translate-x-1/2 rounded-xl bg-slate-950/95 px-4 py-2 text-xs font-medium text-white border border-slate-800 shadow-2xl">
          {loading ? "Generating cyber-metropolis..." : <span className="text-rose-400">{error}</span>}
        </div>
      )}
    </div>
  );
}
