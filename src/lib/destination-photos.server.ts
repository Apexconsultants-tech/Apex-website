import fs from "node:fs";
import path from "node:path";
import { destinationPhoto } from "@/lib/destinations-data";

export const destinationHeroImage = {
  widths: [400, 600, 850],
  sizes: "(min-width: 1024px) 38vw, 93vw",
  format: "webp" as const,
  quality: 66,
};

export const destinationPhotoDescriptions: Record<string, [hero: string, life: string]> = {
  "study-in-australia": ["Sydney Harbour Bridge overlooking the water", "University campus buildings around a lawn"],
  "study-in-canada": ["Toronto skyline with the CN Tower beneath storm clouds", "Historic university buildings around a green courtyard"],
  "study-in-china": ["Shanghai skyline across the Huangpu River", "Stone entrance gate at a university campus"],
  "study-in-finland": ["Helsinki waterfront on a clear day", "Students talking around a table"],
  "study-in-france": ["View looking up at the Eiffel Tower", "Sunlit campus corridor with tall arches"],
  "study-in-germany": ["Brandenburg Gate framed by trees in Berlin", "University building and lawns on a German campus"],
  "study-in-ireland": ["Historic buildings along Dublin's River Liffey", "Vaulted library lined with bookshelves"],
  "study-in-italy": ["Stone arches of the Colosseum in Rome", "Brick arcade beside a historic building"],
  "study-in-malaysia": ["Petronas Twin Towers lit up at dusk", "Covered walkway beside a campus courtyard"],
  "study-in-netherlands": ["Dutch gabled houses along the waterfront", "Cyclists passing through a Dutch city square"],
  "study-in-new-zealand": ["Auckland skyline with the Sky Tower", "Stone university clock tower against a blue sky"],
  "study-in-north-cyprus": ["Boats moored in Kyrenia harbour", "People walking through an arched stone courtyard"],
  "study-in-south-cyprus": ["Cypriot waterfront and city skyline at sunset", "Students walking through a covered campus passage"],
  "study-in-south-korea": ["N Seoul Tower above a wooded hillside", "University buildings beyond a courtyard"],
  "study-in-spain": ["Barcelona rooftops with the Sagrada Família in the distance", "Students walking together outdoors"],
  "study-in-sweden": ["Stockholm waterfront reflected in the water", "Campus building framed by trees"],
  "study-in-uae": ["Burj Khalifa rising above the Dubai skyline", "Campus buildings with domed roofs across a lawn"],
  "study-in-uk": ["Big Ben and the Houses of Parliament in London", "University dining hall with long tables and portraits"],
  "study-in-usa": ["New York City skyline seen across the water", "Graduates walking in academic gowns"],
};

// Split out from destinations-data.ts because that module is also imported
// by client components (CourseFinder) — a top-level "node:fs" import there
// would break the client bundle. This file is only ever imported by server
// components (DestinationTemplate), so it's safe to touch the filesystem.

/** A second, genuinely different country-specific photo (campus/student-life
 * themed rather than the hero's landmark shot) for the "Life as a student"
 * section, so no destination page repeats its hero image lower on the page.
 * Falls back to the landmark photo if a life-specific shot hasn't been
 * sourced for a given country yet, rather than 500ing on a missing file. */
export function destinationLifePhoto(slug: string) {
  const name = slug.replace("study-in-", "");
  const relative = `images/destinations/${name}-life.webp`;
  const exists = fs.existsSync(path.join(process.cwd(), "src", "assets", relative));
  return exists ? `/${relative}` : destinationPhoto(slug);
}
