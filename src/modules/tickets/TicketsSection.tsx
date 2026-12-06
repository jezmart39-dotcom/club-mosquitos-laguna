import { getUpcomingTicketMatches } from "./queries";
import { TicketsBoard } from "./TicketsBoard";

export async function TicketsSection() {
  const upcomingMatches = await getUpcomingTicketMatches();

  return <TicketsBoard upcomingMatches={upcomingMatches} />;
}
