import { getSquadData } from "./queries";
import { SquadBoard } from "./SquadBoard";

export async function SquadSection() {
  const { players, galleryPhotos } = await getSquadData();

  return <SquadBoard players={players} galleryPhotos={galleryPhotos} />;
}
