export type Player = {
  id: string;
  name: string;
  image_url: string;
  world_cup_id: string;
  votes_count: number;
  created_at?: string;
  world_cups?: {
    year: number;
    host_country: string;
  };
};

export type WorldCup = {
  id: string;
  year: number;
  host_country: string;
  players: Player[];
};

export type RankingPlayer = Player & {
  year: number;
};
