import { getMatchesData } from "./queries";
import { MatchesBoard } from "./MatchesBoard";

export async function MatchesSection() {
  const { upcomingMatch, previousMatches } = await getMatchesData();

  return (
    <MatchesBoard
      upcomingMatch={upcomingMatch}
      previousMatches={previousMatches}
    />
  );
}
