import { connection } from "next/server";
import { getSquadData } from "./queries";
import { SquadBoard } from "./SquadBoard";

export async function SquadSection() {
  await connection();
  const { players, galleryPhotos } = await getSquadData();

  return <SquadBoard players={players} galleryPhotos={galleryPhotos} />;
}
