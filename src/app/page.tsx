"use client";

import Image from "next/image";
import { LoaderCircle, Medal, Trophy, Vote } from "lucide-react";
import { useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { buildMockRanking, mockWorldCups, referenceRanking } from "@/lib/mock-data";
import { isSupabaseConfigured, supabase } from "@/lib/supabase/client";
import type { Player, RankingPlayer, WorldCup } from "@/lib/types";

const SESSION_KEY = "melhores-copas-session-id";
const VOTED_CUPS_KEY = "melhores-copas-voted-cups";

function getSessionId() {
  if (typeof window === "undefined") {
    return "";
  }

  const current = window.localStorage.getItem(SESSION_KEY);
  if (current) {
    return current;
  }

  const next = window.crypto.randomUUID();
  window.localStorage.setItem(SESSION_KEY, next);
  return next;
}

function getVotedCups() {
  if (typeof window === "undefined") {
    return new Set<string>();
  }

  try {
    return new Set<string>(
      JSON.parse(window.localStorage.getItem(VOTED_CUPS_KEY) ?? "[]") as string[]
    );
  } catch {
    return new Set<string>();
  }
}

function saveVotedCup(worldCupId: string) {
  const votedCups = getVotedCups();
  votedCups.add(worldCupId);
  window.localStorage.setItem(VOTED_CUPS_KEY, JSON.stringify([...votedCups]));
  window.dispatchEvent(new Event("voted-cups-change"));
}

function getVotedCupSnapshot() {
  if (typeof window === "undefined") {
    return "[]";
  }

  return window.localStorage.getItem(VOTED_CUPS_KEY) ?? "[]";
}

function subscribeToVotedCups(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener("voted-cups-change", onStoreChange);

  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener("voted-cups-change", onStoreChange);
  };
}

function normalizeRanking(cups: WorldCup[]): RankingPlayer[] {
  return cups
    .flatMap((cup) =>
      cup.players.map((player) => ({
        ...player,
        year: cup.year
      }))
    )
    .filter((player) => player.votes_count > 0)
    .sort((a, b) => b.votes_count - a.votes_count || b.year - a.year);
}

function formatVotes(votes: number) {
  return new Intl.NumberFormat("pt-BR").format(votes);
}

export default function Home() {
  const [worldCups, setWorldCups] = useState<WorldCup[]>(mockWorldCups);
  const [selectedCupId, setSelectedCupId] = useState(
    mockWorldCups.find((cup) => cup.year === 1970)?.id ?? mockWorldCups[0].id
  );
  const [selectedPlayerId, setSelectedPlayerId] = useState<string | null>(null);
  const [loadingPlayerId, setLoadingPlayerId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const votedCupSnapshot = useSyncExternalStore(
    subscribeToVotedCups,
    getVotedCupSnapshot,
    () => "[]"
  );

  const selectedCup = worldCups.find((cup) => cup.id === selectedCupId) ?? worldCups[0];
  const votedCups = useMemo(() => {
    try {
      return new Set(JSON.parse(votedCupSnapshot) as string[]);
    } catch {
      return new Set<string>();
    }
  }, [votedCupSnapshot]);
  const ranking = useMemo(() => normalizeRanking(worldCups), [worldCups]);
  const hasVotedSelectedCup = votedCups.has(selectedCup.id);

  useEffect(() => {
    async function loadWorldCups() {
      if (!supabase) {
        return;
      }

      const { data, error: queryError } = await supabase
        .from("world_cups")
        .select("id, year, host_country, players(id, name, image_url, world_cup_id, votes_count)")
        .order("year", { ascending: true });

      if (queryError || !data?.length) {
        setError(queryError?.message ?? null);
        return;
      }

      const cups = data as WorldCup[];
      setWorldCups(cups);
      setSelectedCupId(cups.find((cup) => cup.year === 1970)?.id ?? cups[0].id);
    }

    loadWorldCups();
  }, []);

  useEffect(() => {
    const client = supabase;

    if (!client) {
      return;
    }

    const channel = client
      .channel("players-ranking")
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "players" },
        (payload) => {
          const updatedPlayer = payload.new as Player;
          setWorldCups((current) =>
            current.map((cup) => ({
              ...cup,
              players: cup.players.map((player) =>
                player.id === updatedPlayer.id ? { ...player, ...updatedPlayer } : player
              )
            }))
          );
        }
      )
      .subscribe();

    return () => {
      client.removeChannel(channel);
    };
  }, []);

  async function handleVote(player: Player) {
    if (hasVotedSelectedCup || loadingPlayerId) {
      return;
    }

    setSelectedPlayerId(player.id);
    setLoadingPlayerId(player.id);
    setError(null);

    setWorldCups((current) =>
      current.map((cup) =>
        cup.id === selectedCup.id
          ? {
              ...cup,
              players: cup.players.map((cupPlayer) =>
                cupPlayer.id === player.id
                  ? { ...cupPlayer, votes_count: cupPlayer.votes_count + 1 }
                  : cupPlayer
              )
            }
          : cup
      )
    );

    if (!isSupabaseConfigured) {
      window.setTimeout(() => {
        saveVotedCup(selectedCup.id);
        setLoadingPlayerId(null);
      }, 450);
      return;
    }

    const response = await fetch("/api/vote", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        playerId: player.id,
        sessionId: getSessionId()
      })
    });

    if (!response.ok) {
      const body = (await response.json()) as { error?: string };
      setError(body.error ?? "Nao foi possivel registrar o voto.");
      setWorldCups((current) =>
        current.map((cup) =>
          cup.id === selectedCup.id
            ? {
                ...cup,
                players: cup.players.map((cupPlayer) =>
                  cupPlayer.id === player.id
                    ? { ...cupPlayer, votes_count: Math.max(0, cupPlayer.votes_count - 1) }
                    : cupPlayer
                )
              }
            : cup
        )
      );
      setSelectedPlayerId(null);
      setLoadingPlayerId(null);
      return;
    }

    saveVotedCup(selectedCup.id);
    setLoadingPlayerId(null);
  }

  return (
    <main className="app-shell">
      <section className="left-column" aria-label="Votacao por Copa">
        <header className="hero-header">
          <div className="cup-mark" aria-hidden="true">
            <Image alt="" fill sizes="80px" src="/brand/world-cup.png" unoptimized />
          </div>
          <div>
            <p className="eyebrow">Votacao popular</p>
            <h1>Melhores do Brasil nas Copas</h1>
          </div>
          <span className="flag-badge" aria-label="Brasil" />
        </header>

        <nav className="year-tabs" aria-label="Selecione a edicao da Copa">
          {worldCups.map((cup) => (
            <button
              className={cup.id === selectedCup.id ? "year-tab active" : "year-tab"}
              key={cup.id}
              onClick={() => {
                setSelectedCupId(cup.id);
                setSelectedPlayerId(null);
                setError(null);
              }}
              type="button"
            >
              {cup.year}
            </button>
          ))}
        </nav>

        <div className="duel-title">
          <span />
          <Medal size={22} />
          <h2>Duelo</h2>
          <Medal size={22} />
          <span />
        </div>

        <div className="duel-grid">
          {selectedCup.players.map((player, index) => (
            <article
              className={[
                "player-card",
                selectedPlayerId === player.id ? "selected" : "",
                hasVotedSelectedCup && selectedPlayerId !== player.id ? "muted" : ""
              ]
                .filter(Boolean)
                .join(" ")}
              key={player.id}
            >
              <div className="portrait-wrap">
                <Image
                  alt={player.name}
                  className="portrait"
                  fill
                  sizes="(max-width: 900px) 45vw, 300px"
                  src={player.image_url}
                  unoptimized
                />
              </div>
              <h3>{player.name}</h3>
              <p className="player-year">{selectedCup.year}</p>
              <div className="gold-divider" />
              <p className="vote-total">
                <strong>{formatVotes(player.votes_count)}</strong> votos
              </p>
              <button
                className="vote-button"
                disabled={hasVotedSelectedCup || Boolean(loadingPlayerId)}
                onClick={() => handleVote(player)}
                type="button"
              >
                {loadingPlayerId === player.id ? (
                  <LoaderCircle className="spin" size={30} />
                ) : (
                  <Vote size={30} />
                )}
                {hasVotedSelectedCup && selectedPlayerId === player.id ? "Votado" : "Votar"}
              </button>
              {index === 0 && <div className="versus">Vs</div>}
            </article>
          ))}
        </div>

        {error && <p className="status-message">{error}</p>}
      </section>

      <aside className="ranking-panel" aria-label="Ranking historico">
        <div className="ranking-heading">
          <span />
          <h2>Ranking Histórico</h2>
          <span />
        </div>
        <Trophy className="ranking-trophy" size={24} />

        <ol className="ranking-list">
          {(isSupabaseConfigured ? ranking : referenceRanking.length ? referenceRanking : buildMockRanking())
            .slice(0, 6)
            .map((player, index) => (
            <li className="ranking-item" key={player.id}>
              <strong className="ranking-position">{index + 1}</strong>
              <div className="ranking-avatar">
                <Image
                  alt={player.name}
                  fill
                  sizes="78px"
                  src={player.image_url}
                  unoptimized
                />
              </div>
              <div className="ranking-copy">
                <p>
                  {index === 0 && <Trophy size={18} />}
                  {player.name}
                </p>
                <span>{player.year}</span>
              </div>
              <div className="ranking-votes">
                <strong>{formatVotes(player.votes_count)}</strong>
                <span>votos</span>
              </div>
            </li>
          ))}
        </ol>

        <footer className="ranking-footer">
          <Trophy size={20} />
          Ranking acumulado com base em todos os votos do público.
        </footer>
      </aside>
    </main>
  );
}
