import type { RankingPlayer, WorldCup } from "@/lib/types";

export const mockWorldCups: WorldCup[] = [
  {
    id: "wc-1930",
    year: 1930,
    host_country: "Uruguai",
    players: [
      {
        id: "preguinho-1930",
        name: "Preguinho",
        image_url: "/players/pele.png",
        world_cup_id: "wc-1930",
        votes_count: 24832
      },
      {
        id: "fausto-1930",
        name: "Fausto",
        image_url: "/players/jairzinho.png",
        world_cup_id: "wc-1930",
        votes_count: 21794
      }
    ]
  },
  {
    id: "wc-1958",
    year: 1958,
    host_country: "Suecia",
    players: [
      {
        id: "didi-1958",
        name: "Didi",
        image_url: "/players/zico.png",
        world_cup_id: "wc-1958",
        votes_count: 189742
      },
      {
        id: "vava-1958",
        name: "Vava",
        image_url: "/players/garrincha.png",
        world_cup_id: "wc-1958",
        votes_count: 132119
      }
    ]
  },
  {
    id: "wc-1962",
    year: 1962,
    host_country: "Chile",
    players: [
      {
        id: "garrincha-1962",
        name: "Garrincha",
        image_url: "/players/garrincha.png",
        world_cup_id: "wc-1962",
        votes_count: 312756
      },
      {
        id: "amarildo-1962",
        name: "Amarildo",
        image_url: "/players/zico.png",
        world_cup_id: "wc-1962",
        votes_count: 93221
      }
    ]
  },
  {
    id: "wc-1970",
    year: 1970,
    host_country: "Mexico",
    players: [
      {
        id: "pele-1970",
        name: "Pele",
        image_url: "/players/pele.png",
        world_cup_id: "wc-1970",
        votes_count: 385192
      },
      {
        id: "jairzinho-1970",
        name: "Jairzinho",
        image_url: "/players/jairzinho.png",
        world_cup_id: "wc-1970",
        votes_count: 104892
      }
    ]
  },
  {
    id: "wc-1994",
    year: 1994,
    host_country: "Estados Unidos",
    players: [
      {
        id: "romario-1994",
        name: "Romario",
        image_url: "/players/romario.png",
        world_cup_id: "wc-1994",
        votes_count: 198567
      },
      {
        id: "bebeto-1994",
        name: "Bebeto",
        image_url: "/players/cafu.png",
        world_cup_id: "wc-1994",
        votes_count: 118901
      }
    ]
  },
  {
    id: "wc-2002",
    year: 2002,
    host_country: "Coreia do Sul/Japao",
    players: [
      {
        id: "ronaldo-2002",
        name: "Ronaldo",
        image_url: "/players/ronaldo.png",
        world_cup_id: "wc-2002",
        votes_count: 176342
      },
      {
        id: "rivaldo-2002",
        name: "Rivaldo",
        image_url: "/players/cafu.png",
        world_cup_id: "wc-2002",
        votes_count: 141902
      }
    ]
  },
  {
    id: "wc-2006",
    year: 2006,
    host_country: "Alemanha",
    players: [
      {
        id: "ronaldinho-2006",
        name: "Ronaldinho",
        image_url: "/players/ronaldo.png",
        world_cup_id: "wc-2006",
        votes_count: 120303
      },
      {
        id: "kaka-2006",
        name: "Kaka",
        image_url: "/players/zico.png",
        world_cup_id: "wc-2006",
        votes_count: 113280
      }
    ]
  }
];

export function buildMockRanking(cups = mockWorldCups): RankingPlayer[] {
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

export const referenceRanking: RankingPlayer[] = [
  {
    id: "ranking-pele",
    name: "Pele",
    image_url: "/players/pele.png",
    world_cup_id: "wc-1970",
    votes_count: 385192,
    year: 1970
  },
  {
    id: "ranking-garrincha",
    name: "Garrincha",
    image_url: "/players/garrincha.png",
    world_cup_id: "wc-1962",
    votes_count: 312756,
    year: 1962
  },
  {
    id: "ranking-zico",
    name: "Zico",
    image_url: "/players/zico.png",
    world_cup_id: "wc-1970",
    votes_count: 245981,
    year: 1970
  },
  {
    id: "ranking-romario",
    name: "Romario",
    image_url: "/players/romario.png",
    world_cup_id: "wc-1994",
    votes_count: 198567,
    year: 1994
  },
  {
    id: "ranking-ronaldo",
    name: "Ronaldo",
    image_url: "/players/ronaldo.png",
    world_cup_id: "wc-2002",
    votes_count: 176342,
    year: 2002
  },
  {
    id: "ranking-cafu",
    name: "Cafu",
    image_url: "/players/cafu.png",
    world_cup_id: "wc-2002",
    votes_count: 142308,
    year: 2002
  }
];
