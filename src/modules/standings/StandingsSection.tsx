import { connection } from "next/server";
import { getStandingsData } from "./queries";
import { StandingsBoard } from "./StandingsBoard";

export async function StandingsSection() {
  await connection();
  const { standings, ourClub } = await getStandingsData();

  return <StandingsBoard standings={standings} ourClub={ourClub} />;
}
