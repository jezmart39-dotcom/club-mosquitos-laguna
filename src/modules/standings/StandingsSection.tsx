import { getStandingsData } from "./queries";
import { StandingsBoard } from "./StandingsBoard";

export async function StandingsSection() {
  const { standings, ourClub } = await getStandingsData();

  return <StandingsBoard standings={standings} ourClub={ourClub} />;
}
