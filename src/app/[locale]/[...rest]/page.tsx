import { notFound } from "next/navigation";

/** Any other address gets the not-found page in the right language. */
export default function UnknownPage(): never {
  notFound();
}
