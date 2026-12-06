import { connection } from "next/server";
import { getMatchesData } from "./queries";
import { MatchesBoard } from "./MatchesBoard";

export async function MatchesSection() {
  await connection();
  const { upcomingMatch, previousMatches } = await getMatchesData();

  return (
    <MatchesBoard
      upcomingMatch={upcomingMatch}
      previousMatches={previousMatches}
    />
  );
}
