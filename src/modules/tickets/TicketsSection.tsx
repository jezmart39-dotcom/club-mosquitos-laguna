import { connection } from "next/server";
import { getUpcomingTicketMatches } from "./queries";
import { TicketsBoard } from "./TicketsBoard";

export async function TicketsSection() {
  await connection();
  const upcomingMatches = await getUpcomingTicketMatches();

  return <TicketsBoard upcomingMatches={upcomingMatches} />;
}
