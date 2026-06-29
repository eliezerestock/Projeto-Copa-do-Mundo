import { NextResponse } from "next/server";
import { createServiceSupabaseClient } from "@/lib/supabase/server";

type VoteRequest = {
  playerId?: string;
  sessionId?: string;
};

export async function POST(request: Request) {
  let payload: VoteRequest;

  try {
    payload = (await request.json()) as VoteRequest;
  } catch {
    return NextResponse.json({ error: "JSON invalido." }, { status: 400 });
  }

  if (!payload.playerId || !payload.sessionId) {
    return NextResponse.json(
      { error: "playerId e sessionId sao obrigatorios." },
      { status: 400 }
    );
  }

  try {
    const supabase = createServiceSupabaseClient();
    const { data, error } = await supabase.rpc("cast_vote", {
      p_player_id: payload.playerId,
      p_session_id: payload.sessionId
    });

    if (error) {
      const alreadyVoted = error.message.toLowerCase().includes("already voted");
      return NextResponse.json(
        { error: alreadyVoted ? "Voce ja votou nesta edicao." : error.message },
        { status: alreadyVoted ? 409 : 500 }
      );
    }

    return NextResponse.json({ ok: true, player: data });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Erro inesperado.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
