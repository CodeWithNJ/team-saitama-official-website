// The seven paintings the scenes sample, and the order they load in (`_`, `v`
// in `a0`). Static imports give hashed URLs from the build; see
// node_modules/next/dist/docs/app/getting-started/images.md.
import call from "@/assets/art/call.webp";
import city from "@/assets/art/city.webp";
import desk from "@/assets/art/desk.webp";
import pencil from "@/assets/art/pencil.webp";
import people from "@/assets/art/people.webp";
import room from "@/assets/art/room.webp";
import train from "@/assets/art/train.webp";

export type ArtName =
  "city" | "people" | "room" | "train" | "call" | "desk" | "pencil";

/** The part of Next's static image import the engine reads. */
type StaticArt = { src: string };

/** Next gives an object with `src`; Vitest gives the URL itself. */
export const urlOf = (image: StaticArt | string): string =>
  typeof image === "string" ? image : image.src;

export const ART: Readonly<Record<ArtName, string>> = {
  city: urlOf(city),
  people: urlOf(people),
  room: urlOf(room),
  train: urlOf(train),
  call: urlOf(call),
  desk: urlOf(desk),
  pencil: urlOf(pencil),
};

/**
 * Three load waves. The first frame waits for the first; the second starts when
 * the first is done, and the third when the second is.
 */
export const WAVES: readonly (readonly ArtName[])[] = [
  ["city", "people"],
  ["room", "train"],
  ["call", "desk", "pencil"],
];

/** A painting being loaded. */
export type ArtLoad = {
  /** Clear its `src` to cancel the download. */
  image: HTMLImageElement;
  bitmap: Promise<ImageBitmap>;
};

/** Loads and decodes one painting, without premultiplying or colour conversion. */
export function decodeArt(url: string): ArtLoad {
  const image = new Image();
  image.src = url;
  return {
    image,
    bitmap: image.decode().then(() =>
      createImageBitmap(image, {
        premultiplyAlpha: "none",
        colorSpaceConversion: "none",
      }),
    ),
  };
}
